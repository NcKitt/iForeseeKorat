// iForesee V3 (Korat Intelligence) — ingest + snapshot.
//
// POST /api/v3/ingest   (Bearer INGEST_TOKEN) — Codex sends the same JSON shape as the
//                       V3 standalone export; every top-level key is optional, so a round
//                       can send only what it changed. Records are upserted by their ids.
// GET  /api/v3/snapshot — the whole site payload in that same shape, read by /v3/.
//
// Never stamps time from this server's clock (it has drifted before): exportedAt and every
// `at` come from Codex.

const STATE_KEYS = ["guide", "bulletinGuide", "current", "bulletinsMeta", "highlights", "modelSnapshotAt", "exportedAt"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const dateOrNull = (v) => (typeof v === "string" && DATE_RE.test(v) ? v : null);
const idOk = (v) => typeof v === "string" && v.trim().length > 0 && v.length <= 160;
// mysql2 already decodes JSON columns (a stored JSON string such as exportedAt comes back as a JS string).
const parse = (v) => v;

export function registerV3(app, { express, q, writer, wrap, checkIngestAuth }) {
  app.get("/api/v3/snapshot", wrap(async (_req, res) => {
    const [state, items, series, models, runs] = await Promise.all([
      q(`SELECT k, doc FROM v3_state`),
      q(`SELECT doc FROM v3_bulletins ORDER BY stamp DESC, start_date DESC LIMIT 3000`),
      q(`SELECT doc, checked FROM v3_series ORDER BY pos, id`),
      q(`SELECT doc FROM v3_models`),
      q(`SELECT doc FROM v3_runs ORDER BY run_date DESC, at_iso DESC LIMIT 600`),
    ]);
    const st = Object.fromEntries(state.map((r) => [r.k, parse(r.doc)]));
    const meta = isObj(st.bulletinsMeta) ? st.bulletinsMeta : {};
    res.json({
      exportedAt: st.exportedAt ?? null,
      guide: st.guide ?? {},
      bulletinGuide: st.bulletinGuide ?? { roles: [], topics: [], areas: [] },
      current: st.current ?? null,
      history: runs.map((r) => parse(r.doc)),
      bulletins: { ...meta, items: items.map((r) => parse(r.doc)) },
      series: series.map((r) => ({ data: parse(r.doc), checked: r.checked })),
      models: models.map((r) => parse(r.doc)),
      modelSnapshotAt: st.modelSnapshotAt ?? null,
      highlights: Array.isArray(st.highlights) ? st.highlights : [],
    });
  }));

  app.post("/api/v3/ingest", express.json({ limit: "25mb" }), wrap(async (req, res) => {
    if (!checkIngestAuth(req, res)) return;
    const p = req.body;
    if (!isObj(p)) return res.status(400).json({ error: "bad_payload", detail: "body must be a JSON object" });

    // ---- validate everything before writing anything
    const errors = [];
    const b = p.bulletins;
    if (b !== undefined && !isObj(b)) errors.push("bulletins must be an object");
    const items = isObj(b) && b.items !== undefined ? b.items : [];
    if (!Array.isArray(items)) errors.push("bulletins.items must be an array");
    else items.forEach((x, i) => { if (!isObj(x) || !idOk(x.ref)) errors.push(`bulletins.items[${i}].ref missing or longer than 160`); });
    const series = p.series ?? [];
    if (!Array.isArray(series)) errors.push("series must be an array");
    else series.forEach((x, i) => {
      if (!isObj(x) || !isObj(x.data) || !idOk(x.data.id)) errors.push(`series[${i}].data.id missing`);
      else if (!Array.isArray(x.data.values)) errors.push(`series[${i}].data.values must be an array`);
    });
    const models = p.models ?? [];
    if (!Array.isArray(models)) errors.push("models must be an array");
    else models.forEach((x, i) => { if (!isObj(x) || !idOk(x.id)) errors.push(`models[${i}].id missing`); });
    const history = p.history ?? [];
    if (!Array.isArray(history)) errors.push("history must be an array");
    else history.forEach((x, i) => {
      if (!isObj(x) || !DATE_RE.test(x.date || "") || typeof x.slot !== "string" || !x.slot || x.slot.length > 16)
        errors.push(`history[${i}] needs date YYYY-MM-DD and slot`);
    });
    if (p.highlights !== undefined && !Array.isArray(p.highlights)) errors.push("highlights must be an array");
    const remove = isObj(p.remove) ? p.remove : {};
    if (errors.length) return res.status(400).json({ error: "bad_payload", detail: errors.slice(0, 20) });

    const state = {};
    for (const k of ["guide", "bulletinGuide", "current", "highlights", "modelSnapshotAt", "exportedAt"]) {
      if (p[k] !== undefined) state[k] = p[k];
    }
    if (isObj(b)) {
      const { items: _drop, ...meta } = b;
      if (Object.keys(meta).length) state.bulletinsMeta = meta;
    }

    const conn = await writer.getConnection();
    const out = { bulletins: 0, series: 0, models: 0, history: 0, state: Object.keys(state), removed: 0 };
    try {
      await conn.beginTransaction();
      for (const x of items) {
        await conn.query(
          `INSERT INTO v3_bulletins (ref, stamp, start_date, end_date, status, topic, area, doc)
           VALUES (?,?,?,?,?,?,?, CAST(? AS JSON))
           ON DUPLICATE KEY UPDATE stamp=VALUES(stamp), start_date=VALUES(start_date), end_date=VALUES(end_date),
             status=VALUES(status), topic=VALUES(topic), area=VALUES(area), doc=VALUES(doc)`,
          [x.ref, dateOrNull(x.stamp), dateOrNull(x.start), dateOrNull(x.end),
           typeof x.status === "string" ? x.status.slice(0, 24) : null,
           Number.isInteger(x.topic) ? x.topic : null,
           typeof x.area === "string" ? x.area.slice(0, 120) : null, JSON.stringify(x)]);
        out.bulletins++;
      }
      for (const [i, x] of series.entries()) {
        await conn.query(
          `INSERT INTO v3_series (id, pos, checked, doc) VALUES (?,?,?, CAST(? AS JSON))
           ON DUPLICATE KEY UPDATE pos=VALUES(pos), checked=VALUES(checked), doc=VALUES(doc)`,
          [x.data.id, i, typeof x.checked === "string" ? x.checked.slice(0, 40) : null, JSON.stringify(x.data)]);
        out.series++;
      }
      for (const x of models) {
        await conn.query(
          `INSERT INTO v3_models (id, doc) VALUES (?, CAST(? AS JSON)) ON DUPLICATE KEY UPDATE doc=VALUES(doc)`,
          [x.id, JSON.stringify(x)]);
        out.models++;
      }
      for (const x of history) {
        await conn.query(
          `INSERT INTO v3_runs (run_date, slot, at_iso, doc) VALUES (?,?,?, CAST(? AS JSON))
           ON DUPLICATE KEY UPDATE at_iso=VALUES(at_iso), doc=VALUES(doc)`,
          [x.date, x.slot, typeof x.at === "string" ? x.at.slice(0, 40) : null, JSON.stringify(x)]);
        out.history++;
      }
      for (const [k, v] of Object.entries(state)) {
        if (!STATE_KEYS.includes(k)) continue;
        await conn.query(
          `INSERT INTO v3_state (k, doc) VALUES (?, CAST(? AS JSON)) ON DUPLICATE KEY UPDATE doc=VALUES(doc)`,
          [k, JSON.stringify(v)]);
      }
      const drop = async (table, col, ids) => {
        if (!Array.isArray(ids)) return;
        const list = ids.filter(idOk);
        if (!list.length) return;
        const [r] = await conn.query(`DELETE FROM ${table} WHERE ${col} IN (?)`, [list]);
        out.removed += r.affectedRows;
      };
      await drop("v3_bulletins", "ref", remove.bulletins);
      await drop("v3_series", "id", remove.series);
      await drop("v3_models", "id", remove.series);
      await conn.commit();
      res.json({ ok: true, ...out });
    } catch (e) {
      await conn.rollback();
      console.error("v3 ingest failed:", e);
      res.status(422).json({ error: "ingest_failed", detail: e && e.sqlMessage ? e.sqlMessage : String(e && e.message ? e.message : e) });
    } finally {
      conn.release();
    }
  }));
}
