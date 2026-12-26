// iForesee KORAT — Read-only JSON API over MySQL.
// Returns the same domain shapes the webapp data layer (src/lib/stories.ts,
// src/lib/verified-viz.ts) expects, so the frontend switch is a thin fetch swap.
// Public visibility rules (Open Pilot) are enforced here in SQL.
import express from "express";
import mysql from "mysql2/promise";
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { registerV3 } from "./v3.js";

// Minimal .env loader (no dependency). Secrets live in server-only .env, never in git.
try {
  const txt = readFileSync(new URL("./.env", import.meta.url), "utf8");
  for (const line of txt.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch { /* no .env file — rely on process env */ }

const PORT = process.env.PORT || 3101;
const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "iforesee_reader",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "iforesee_korat",
  charset: "utf8mb4",
  dateStrings: true, // DATE/DATETIME -> strings (no implicit TZ shifting)
  waitForConnections: true,
  connectionLimit: 5,
  namedPlaceholders: false,
});

const q = async (sql, params = []) => (await pool.query(sql, params))[0];

// Separate pool with WRITE privileges, used only by the authenticated /api/ingest endpoint.
const writer = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_WRITER_USER || "iforesee_writer",
  password: process.env.DB_WRITER_PASSWORD || "",
  database: process.env.DB_NAME || "iforesee_korat",
  charset: "utf8mb4",
  dateStrings: true,
  waitForConnections: true,
  connectionLimit: 3,
});

// ---- public filter fragments -------------------------------------------------
const PUB_REPORT = `r.is_demo = 0 AND r.status = 'published' AND r.review_status = 'approved'`;
const PUB_EDITION = `e.status = 'published' AND e.is_demo = 0`;
const REPORT_COLS = `r.id, r.sector_slug, r.kind, r.headline, r.dek, r.status_level,
  r.key_figure, r.key_figure_label, r.trend, r.impact_teaser, r.min_tier, r.as_of,
  r.is_demo, r.review_status, r.sort_order, e.slot, e.edition_date`;

// ---- mappers (mirror the frontend) ------------------------------------------
const num = (v) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const str = (v) => (typeof v === "string" ? v : v == null ? null : String(v));

function toCard(r) {
  return {
    id: r.id,
    slot: r.slot ?? "",
    editionDate: r.edition_date ?? "",
    sectorSlug: r.sector_slug,
    kind: r.kind,
    headline: r.headline,
    dek: r.dek,
    statusLevel: r.status_level,
    keyFigure: r.key_figure,
    keyFigureLabel: r.key_figure_label,
    trend: r.trend,
    impactTeaser: r.impact_teaser,
    minTier: r.min_tier ?? "pulse",
    asOf: r.as_of,
    isDemo: r.is_demo !== 0 && r.is_demo !== false,
    reviewStatus: r.review_status,
    sortOrder: r.sort_order ?? 0,
  };
}
function toSource(r) {
  return {
    id: r.id, code: r.code, name: r.name, owner: r.owner, url: r.url,
    reliability: r.reliability, isPrimary: Boolean(r.is_primary), isDemo: r.is_demo !== 0,
    sourceType: r.source_type, publishedAt: r.published_at, retrievedAt: r.retrieved_at,
    lastVerifiedAt: r.last_verified_at, accessNote: r.access_note ?? null, licenceNote: r.licence_note ?? null,
  };
}
function toMethod(r) {
  return {
    id: r.id, code: r.code, nameTh: r.name_th, academicMethod: r.academic_method,
    algorithmName: r.algorithm_name, purpose: r.purpose, assumptions: r.assumptions,
    limitations: r.limitations, referenceUrl: r.reference_url, version: r.version ?? "1.0",
  };
}
function toDistrict(r) {
  return {
    id: String(r.id), slug: String(r.slug), officialCode: str(r.official_code),
    nameTh: String(r.name_th), nameEn: str(r.name_en), sortOrder: Number(r.sort_order ?? 0),
    boundaryStatus: str(r.boundary_status) ?? "pending",
    boundaryGeojson: r.boundary_geojson ?? null, centroidGeojson: r.centroid_geojson ?? null,
    boundarySourceOwner: str(r.boundary_source_owner), boundarySourceUrl: str(r.boundary_source_url),
    boundaryVerifiedAt: str(r.boundary_verified_at),
  };
}
function toIndicator(r) {
  return {
    id: String(r.id), code: String(r.code), nameTh: String(r.name_th),
    shortNameTh: str(r.short_name_th), descriptionTh: str(r.description_th), sectorSlug: str(r.sector_slug),
    unit: String(r.unit ?? ""), valueType: String(r.value_type ?? "absolute"),
    polarity: str(r.polarity) ?? "neutral", normalizationBasis: str(r.normalization_basis),
    preferredVisual: str(r.preferred_visual) ?? "kpi", sourceOwner: str(r.source_owner), sourceUrl: str(r.source_url),
  };
}
function toObservation(r) {
  return {
    id: String(r.id), observationKey: String(r.observation_key), indicatorId: String(r.indicator_id),
    districtId: str(r.district_id), periodStart: String(r.period_start), periodEnd: String(r.period_end),
    asOf: String(r.as_of), value: num(r.value), comparisonValue: num(r.comparison_value),
    targetValue: num(r.target_value), lowerBound: num(r.lower_bound), upperBound: num(r.upper_bound),
    claimType: String(r.claim_type ?? "fact"), statusLevel: String(r.status_level ?? "steady"),
    sourceId: str(r.source_id), reportId: str(r.report_id), qualityNote: str(r.quality_note),
    retrievedAt: str(r.retrieved_at),
  };
}

// next expected run (Asia/Bangkok), ported from stories.ts
function nextExpectedRun(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = Number(get("hour"));
  const today = `${get("year")}-${get("month")}-${get("day")}`;
  if (hour < 6) return { slot: "06:00", date: today };
  if (hour < 16) return { slot: "16:00", date: today };
  const d = new Date(`${today}T00:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + 1);
  const nextDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return { slot: "06:00", date: nextDate };
}
function horizonOf(text) {
  const t = text ?? "";
  if (/(90\s*วัน|ไตรมาส|3\s*เดือน)/.test(t)) return "mid";
  if (/(6\s*เดือน|หลายเดือน|ครึ่งปี|ปีหน้า|12\s*เดือน)/.test(t)) return "long";
  return "near";
}

// ---- shared queries ----------------------------------------------------------
async function latestEdition() {
  const rows = await q(
    `SELECT id, name, slot, edition_date, published_at, is_demo FROM editions
     WHERE status='published' AND is_demo=0
     ORDER BY edition_date DESC, slot DESC LIMIT 1`,
  );
  return rows[0] ?? null;
}

// ============================================================ app
const app = express();
app.set("etag", false);
app.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

const ok = (res, data) => res.json(data);
const wrap = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (e) { console.error(e); res.status(500).json({ error: "internal_error" }); }
};

app.get("/api/health", wrap(async (_req, res) => {
  await q("SELECT 1");
  ok(res, { ok: true, ts: new Date().toISOString() });
}));

app.get("/api/front-page", wrap(async (_req, res) => {
  // แสดงข่าวเด่นล่าสุดข้ามฉบับ: ฉบับล่าสุดขึ้นก่อน แล้วต่อด้วยเรื่องล่าสุดของฉบับก่อน ๆ
  // (เดิมจำกัดเฉพาะฉบับล่าสุดฉบับเดียว ทำให้หน้าหนึ่งว่างเมื่อฉบับนั้นมีเรื่องเดียว)
  const rows = await q(
    `SELECT ${REPORT_COLS} FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE ${PUB_REPORT} AND ${PUB_EDITION}
     ORDER BY e.edition_date DESC, e.slot DESC, r.sort_order ASC LIMIT 12`);
  const cards = rows.map(toCard);
  // คงเรื่องเด่น (lead) ไว้เพียงเรื่องเดียว = เรื่องล่าสุดสุด เพื่อให้เลย์เอาต์ hero ไม่ซ้ำ
  let leadSeen = false;
  for (const c of cards) {
    if (c.kind === "lead") {
      if (leadSeen) c.kind = "story";
      else leadSeen = true;
    }
  }
  if (!leadSeen && cards.length) cards[0].kind = "lead";
  ok(res, cards);
}));

app.get("/api/archive", wrap(async (_req, res) => {
  const eds = await q(
    `SELECT id, name, slot, edition_date, published_at FROM editions
     WHERE status='published' AND is_demo=0
     ORDER BY edition_date DESC, slot DESC LIMIT 60`);
  if (eds.length === 0) return ok(res, []);
  const ids = eds.map((e) => e.id);
  const reps = await q(
    `SELECT ${REPORT_COLS}, r.edition_id FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.edition_id IN (${ids.map(() => "?").join(",")}) AND ${PUB_REPORT} AND ${PUB_EDITION}
     ORDER BY r.sort_order ASC`, ids);
  const out = eds.map((e) => ({
    id: e.id, name: e.name, slot: e.slot, editionDate: e.edition_date, publishedAt: e.published_at,
    stories: reps.filter((r) => r.edition_id === e.id).map(toCard),
  })).filter((e) => e.stories.length > 0);
  ok(res, out);
}));

app.get("/api/sectors", wrap(async (_req, res) => {
  const rows = await q(`SELECT slug, name, short_name, sort_order FROM sectors ORDER BY sort_order`);
  ok(res, rows.map((s) => ({ slug: s.slug, name: s.name, shortName: s.short_name, sortOrder: s.sort_order })));
}));

app.get("/api/sectors/:slug/stories", wrap(async (req, res) => {
  const rows = await q(
    `SELECT ${REPORT_COLS} FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.sector_slug=? AND ${PUB_REPORT} AND ${PUB_EDITION}
     ORDER BY r.as_of DESC LIMIT 50`, [req.params.slug]);
  ok(res, rows.map(toCard));
}));

app.get("/api/stories-by-sectors", wrap(async (req, res) => {
  const slugs = String(req.query.slugs || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (slugs.length === 0) return ok(res, []);
  const rows = await q(
    `SELECT ${REPORT_COLS} FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.sector_slug IN (${slugs.map(() => "?").join(",")}) AND ${PUB_REPORT} AND ${PUB_EDITION}
     ORDER BY r.as_of DESC LIMIT 30`, slugs);
  ok(res, rows.map(toCard).filter((c) => c.editionDate));
}));

app.get("/api/stories/:id", wrap(async (req, res) => {
  const rows = await q(
    `SELECT ${REPORT_COLS} FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.id=? AND ${PUB_REPORT} AND ${PUB_EDITION} LIMIT 1`, [req.params.id]);
  if (rows.length === 0) return ok(res, null);
  const card = toCard(rows[0]);
  const vrows = await q(
    `SELECT id, version, claim_type, body_what_changed, body_evidence, body_affected, body_next,
       checklist_title, checklist, next_steps,
       uncertainty, method_note, word_count, read_minutes, published_at, retrieved_at, engine_provider,
       engine_model, prompt_version, schema_version, validation_status, confidence_note, method_id
     FROM report_versions WHERE report_id=? ORDER BY version DESC LIMIT 1`, [req.params.id]);
  const v = vrows[0] ?? null;
  let sources = [];
  if (v?.id) {
    const srows = await q(
      `SELECT s.id, s.code, s.name, s.owner, s.url, s.reliability, s.is_primary, s.is_demo,
         s.source_type, s.published_at, s.retrieved_at, s.last_verified_at
       FROM report_sources rs JOIN sources s ON s.id=rs.source_id
       WHERE rs.report_version_id=? AND s.is_demo=0`, [v.id]);
    sources = srows.map(toSource);
  }
  const corrections = (await q(
    `SELECT from_version, to_version, reason, created_at FROM corrections WHERE report_id=? ORDER BY to_version DESC`,
    [req.params.id])).map((c) => ({
    fromVersion: c.from_version, toVersion: c.to_version, reason: c.reason, createdAt: c.created_at,
  }));
  let method = null;
  if (v?.method_id) {
    const mrows = await q(
      `SELECT id, code, name_th, academic_method, algorithm_name, purpose, assumptions,
         limitations, reference_url, version FROM analysis_methods WHERE id=? LIMIT 1`, [v.method_id]);
    if (mrows[0]) method = toMethod(mrows[0]);
  }
  ok(res, {
    ...card,
    version: v?.version ?? null, claimType: v?.claim_type ?? null, whatChanged: v?.body_what_changed ?? null,
    evidence: v?.body_evidence ?? null, affected: v?.body_affected ?? null, next: v?.body_next ?? null,
    checklistTitle: v?.checklist_title ?? null, checklist: strList(v?.checklist), nextSteps: strList(v?.next_steps),
    uncertainty: v?.uncertainty ?? null, methodNote: v?.method_note ?? null, wordCount: v?.word_count ?? null,
    readMinutes: v?.read_minutes ?? null, publishedAt: v?.published_at ?? null, retrievedAt: v?.retrieved_at ?? null,
    engineProvider: v?.engine_provider ?? null, engineModel: v?.engine_model ?? null,
    promptVersion: v?.prompt_version ?? null, schemaVersion: v?.schema_version ?? null,
    validationStatus: v?.validation_status ?? null, confidenceNote: v?.confidence_note ?? null, method, sources,
    corrections,
  });
}));

app.get("/api/sources", wrap(async (_req, res) => {
  const rows = await q(
    `SELECT id, code, name, owner, url, reliability, is_primary, is_demo, source_type,
       published_at, retrieved_at, last_verified_at, access_note, licence_note
     FROM sources WHERE is_demo=0 ORDER BY code`);
  ok(res, rows.map(toSource));
}));

app.get("/api/methods", wrap(async (_req, res) => {
  const rows = await q(
    `SELECT id, code, name_th, academic_method, algorithm_name, purpose, assumptions,
       limitations, reference_url, version FROM analysis_methods WHERE is_public=1 ORDER BY code`);
  ok(res, rows.map(toMethod));
}));

app.get("/api/method-usage", wrap(async (_req, res) => {
  const methods = (await q(
    `SELECT id, code, name_th FROM analysis_methods WHERE is_public=1 ORDER BY code`));
  if (methods.length === 0) return ok(res, []);
  const counts = await q(
    `SELECT method_id, COUNT(*) c FROM report_versions
     WHERE is_current=1 AND method_id IS NOT NULL GROUP BY method_id`);
  const cmap = new Map(counts.map((r) => [r.method_id, Number(r.c)]));
  ok(res, methods
    .map((m) => ({ code: m.code, nameTh: m.name_th, count: cmap.get(m.id) ?? 0 }))
    .filter((m) => m.count > 0).sort((a, b) => b.count - a.count));
}));

app.get("/api/method-completeness", wrap(async (_req, res) => {
  const methods = (await q(
    `SELECT purpose, assumptions, limitations, reference_url FROM analysis_methods WHERE is_public=1`));
  const asOfRow = await q(
    `SELECT updated_at FROM analysis_methods WHERE is_public=1 ORDER BY updated_at DESC LIMIT 1`);
  ok(res, {
    total: methods.length,
    withPurpose: methods.filter((m) => Boolean(m.purpose)).length,
    withAssumptions: methods.filter((m) => Boolean(m.assumptions)).length,
    withLimitations: methods.filter((m) => Boolean(m.limitations)).length,
    withReference: methods.filter((m) => Boolean(m.reference_url)).length,
    asOf: asOfRow[0]?.updated_at ?? null,
  });
}));

app.get("/api/pipeline-status", wrap(async (_req, res) => {
  const rows = await q(
    `SELECT run_date, slot, status, finished_at, warning_count, report_count, source_count,
       engine_provider, engine_model, prompt_version, schema_version
     FROM pipeline_runs ORDER BY COALESCE(finished_at, started_at) DESC LIMIT 1`);
  const r = rows[0];
  if (!r) return ok(res, null);
  ok(res, {
    runDate: String(r.run_date ?? ""), slot: String(r.slot ?? ""), status: String(r.status ?? ""),
    finishedAt: r.finished_at ?? null, warningCount: Number(r.warning_count ?? 0),
    reportCount: Number(r.report_count ?? 0), sourceCount: Number(r.source_count ?? 0),
    engineProvider: r.engine_provider ?? null, engineModel: r.engine_model ?? null,
    promptVersion: r.prompt_version ?? null, schemaVersion: r.schema_version ?? null,
  });
}));

app.get("/api/data-status", wrap(async (_req, res) => {
  const ed = await latestEdition();
  const scRows = await q(`SELECT COUNT(*) c FROM sources WHERE is_demo=0`);
  const sourceCount = Number(scRows[0]?.c ?? 0);
  let reportCount = 0;
  if (ed) {
    const rc = await q(
      `SELECT COUNT(*) c FROM reports r JOIN editions e ON e.id=r.edition_id
       WHERE r.edition_id=? AND ${PUB_REPORT} AND ${PUB_EDITION}`, [ed.id]);
    reportCount = Number(rc[0]?.c ?? 0);
  }
  const next = nextExpectedRun();
  ok(res, {
    editionPublishedAt: ed?.published_at ?? null, lastUpdated: ed?.published_at ?? null,
    editionName: ed?.name ?? null, slot: ed?.slot ?? null, editionDate: ed?.edition_date ?? null,
    reportCount, sourceCount, nextSlot: next.slot, nextRunDate: next.date, isDemo: false,
  });
}));

app.get("/api/ai-disclosure", wrap(async (_req, res) => {
  const ed = await latestEdition();
  if (!ed) return ok(res, null);
  const reps = await q(
    `SELECT r.id, r.review_note, r.reviewed_at FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.edition_id=? AND ${PUB_REPORT} AND ${PUB_EDITION}`, [ed.id]);
  if (reps.length === 0) return ok(res, null);
  const ids = reps.map((r) => r.id);
  const vrows = await q(
    `SELECT engine_provider, engine_model, prompt_version, schema_version, validation_status, published_at, retrieved_at
     FROM report_versions WHERE report_id IN (${ids.map(() => "?").join(",")}) AND is_current=1
     ORDER BY published_at DESC LIMIT 1`, ids);
  const v = vrows[0];
  ok(res, {
    editionName: ed.name, editionDate: ed.edition_date, slot: ed.slot,
    engineProvider: v?.engine_provider ?? null, engineModel: v?.engine_model ?? null,
    promptVersion: v?.prompt_version ?? null, schemaVersion: v?.schema_version ?? null,
    validationStatus: v?.validation_status ?? null, publishedAt: ed.published_at ?? null,
    versionPublishedAt: v?.published_at ?? null, retrievedAt: v?.retrieved_at ?? null,
    reviewNote: reps.find((r) => r.review_note)?.review_note ?? null,
    reviewedAt: reps.find((r) => r.reviewed_at)?.reviewed_at ?? null, storyCount: reps.length,
  });
}));

app.get("/api/dashboard", wrap(async (_req, res) => {
  const ed = await latestEdition();
  const empty = { edition: null, statusCounts: [], sectorCounts: [], actions: [],
    kpi: { reportCount: 0, domainCount: 0, linkedSourceCount: 0, primaryShare: null, accessibleBodyCount: 0 } };
  if (!ed) return ok(res, empty);
  const reports = await q(
    `SELECT r.id, r.sector_slug, r.headline, r.status_level, r.sort_order
     FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.edition_id=? AND ${PUB_REPORT} AND ${PUB_EDITION} ORDER BY r.sort_order ASC`, [ed.id]);
  const sectorRows = await q(`SELECT slug, name FROM sectors`);
  const sectorName = new Map(sectorRows.map((s) => [s.slug, s.name]));
  const LBL = { good: "ดี", steady: "ทรงตัว", watch: "ต้องเฝ้าระวัง", urgent: "เร่งด่วน" };
  const statusCounts = ["urgent", "watch", "steady", "good"]
    .map((key) => ({ key, label: LBL[key], count: reports.filter((r) => r.status_level === key).length }))
    .filter((s) => s.count > 0);
  const bySector = new Map();
  for (const r of reports) if (r.sector_slug) bySector.set(r.sector_slug, (bySector.get(r.sector_slug) ?? 0) + 1);
  const sectorCounts = [...bySector.entries()]
    .map(([slug, count]) => ({ slug, name: sectorName.get(slug) ?? slug, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "th"));
  const ids = reports.map((r) => r.id);
  let actions = [], linkedSourceCount = 0, primaryShare = null, accessibleBodyCount = 0;
  if (ids.length > 0) {
    const vs = await q(
      `SELECT id, report_id, body_next FROM report_versions
       WHERE report_id IN (${ids.map(() => "?").join(",")}) AND is_current=1`, ids);
    accessibleBodyCount = vs.length;
    const repById = new Map(reports.map((r) => [r.id, r]));
    actions = vs.filter((v) => (v.body_next || "").trim()).map((v) => {
      const r = repById.get(v.report_id); const text = (v.body_next ?? "").trim();
      return { reportId: v.report_id, headline: r?.headline ?? "",
        sectorName: r?.sector_slug ? (sectorName.get(r.sector_slug) ?? r.sector_slug) : null,
        text, horizon: horizonOf(text) };
    });
    if (vs.length > 0) {
      const vids = vs.map((v) => v.id);
      const linked = await q(
        `SELECT rs.source_id, s.is_primary, s.is_demo FROM report_sources rs JOIN sources s ON s.id=rs.source_id
         WHERE rs.report_version_id IN (${vids.map(() => "?").join(",")}) AND s.is_demo=0`, vids);
      const uniq = new Map();
      for (const row of linked) if (row.is_demo === 0) uniq.set(row.source_id, Boolean(row.is_primary));
      linkedSourceCount = uniq.size;
      if (uniq.size > 0) primaryShare = Math.round(([...uniq.values()].filter(Boolean).length / uniq.size) * 100);
    }
  }
  ok(res, {
    edition: { id: ed.id, name: ed.name, slot: ed.slot, editionDate: ed.edition_date, isDemo: ed.is_demo !== 0 },
    statusCounts, sectorCounts, actions,
    kpi: { reportCount: reports.length, domainCount: bySector.size, linkedSourceCount, primaryShare, accessibleBodyCount },
  });
}));

app.get("/api/publication-activity", wrap(async (_req, res) => {
  const eds = await q(
    `SELECT e.id, e.edition_date FROM editions e
     WHERE e.status='published' AND e.is_demo=0 ORDER BY e.edition_date DESC, e.slot DESC LIMIT 60`);
  if (eds.length === 0) return ok(res, []);
  const ids = eds.map((e) => e.id);
  const reps = await q(
    `SELECT r.edition_id FROM reports r JOIN editions e ON e.id=r.edition_id
     WHERE r.edition_id IN (${ids.map(() => "?").join(",")}) AND ${PUB_REPORT} AND ${PUB_EDITION}`, ids);
  const repByEd = new Map();
  for (const r of reps) repByEd.set(r.edition_id, (repByEd.get(r.edition_id) ?? 0) + 1);
  const byDate = new Map();
  for (const e of eds) {
    const cnt = repByEd.get(e.id) ?? 0;
    if (cnt === 0) continue;
    const cur = byDate.get(e.edition_date) ?? { editions: 0, reports: 0 };
    cur.editions += 1; cur.reports += cnt; byDate.set(e.edition_date, cur);
  }
  ok(res, [...byDate.entries()].map(([date, v]) => ({ date, ...v }))
    .sort((a, b) => a.date.localeCompare(b.date)).slice(-14));
}));

// ---- verified visuals --------------------------------------------------------
app.get("/api/districts", wrap(async (_req, res) => {
  const rows = await q(
    `SELECT id, slug, official_code, name_th, name_en, sort_order, boundary_status,
       boundary_geojson, centroid_geojson, boundary_source_owner, boundary_source_url, boundary_verified_at
     FROM districts WHERE is_active=1 ORDER BY sort_order`);
  ok(res, rows.map(toDistrict));
}));

app.get("/api/indicators", wrap(async (req, res) => {
  const sector = req.query.sector ? String(req.query.sector) : null;
  const rows = await q(
    `SELECT id, code, name_th, short_name_th, description_th, sector_slug, unit, value_type,
       polarity, normalization_basis, preferred_visual, source_owner, source_url
     FROM indicators WHERE is_active=1 ${sector ? "AND sector_slug=?" : ""} ORDER BY code`,
    sector ? [sector] : []);
  ok(res, rows.map(toIndicator));
}));

app.get("/api/observations", wrap(async (req, res) => {
  const reportId = req.query.reportId ? String(req.query.reportId) : null;
  const sector = req.query.sector ? String(req.query.sector) : null;
  const indicatorIds = String(req.query.indicatorIds || "").split(",").map((s) => s.trim()).filter(Boolean);
  const from = req.query.from ? String(req.query.from) : null;
  const limit = Math.min(Number(req.query.limit) || 2000, 5000);
  let sql = `SELECT o.id, o.observation_key, o.indicator_id, o.district_id, o.period_start, o.period_end,
       o.as_of, o.value, o.comparison_value, o.target_value, o.lower_bound, o.upper_bound, o.claim_type,
       o.status_level, o.source_id, o.report_id, o.quality_note, o.retrieved_at
     FROM indicator_observations o`;
  const where = ["o.quality_status='verified'"]; const params = [];
  if (sector) { sql += ` JOIN indicators i ON i.id=o.indicator_id`; where.push("i.sector_slug=?"); params.push(sector); }
  if (reportId) { where.push("o.report_id=?"); params.push(reportId); }
  if (indicatorIds.length) { where.push(`o.indicator_id IN (${indicatorIds.map(() => "?").join(",")})`); params.push(...indicatorIds); }
  if (from) { where.push("o.period_start >= ?"); params.push(from); }
  sql += ` WHERE ${where.join(" AND ")} ORDER BY o.period_start ASC LIMIT ${limit}`;
  const rows = await q(sql, params);
  ok(res, rows.map(toObservation));
}));

app.get("/api/observation-sources", wrap(async (req, res) => {
  const ids = String(req.query.ids || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (ids.length === 0) return ok(res, []);
  const rows = await q(
    `SELECT id, name, owner, url FROM sources WHERE id IN (${ids.map(() => "?").join(",")})`, ids);
  ok(res, rows.map((r) => ({ id: r.id, name: r.name, owner: r.owner ?? null, url: r.url ?? null })));
}));

// ---- calendar (forward events) ----------------------------------------------
function bangkokToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
const PUB_EVENT = `ce.is_demo = 0 AND ce.review_status = 'approved' AND ce.status <> 'withdrawn' AND ce.source_id IS NOT NULL`;

app.get("/api/calendar", wrap(async (req, res) => {
  const today = bangkokToday();
  const from = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from ?? "")) ? String(req.query.from) : today;
  const days = Math.min(Math.max(intOr(req.query.days, 90), 1), 400);
  const limit = Math.min(Math.max(intOr(req.query.limit, 300), 1), 500);
  const sectorList = String(req.query.sectors ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20);
  const params = [from, from, days];
  let sectorSql = "";
  if (sectorList.length > 0) {
    sectorSql = ` AND ce.sector_slug IN (${sectorList.map(() => "?").join(",")})`;
    params.push(...sectorList);
  }
  params.push(limit);
  const rows = await q(
    `SELECT ce.id, ce.event_key, ce.title, ce.summary, ce.why_it_matters, ce.event_type, ce.sector_slug,
       ce.start_date, ce.end_date, ce.time_text, ce.date_certainty, ce.status_level, ce.status, ce.status_note,
       ce.source_url, ce.updated_at,
       d.slug AS district_slug, d.name_th AS district_name,
       s.code AS source_code, s.name AS source_name, s.owner AS source_owner, s.url AS source_home,
       pr.id AS report_id, pr.headline AS report_headline
     FROM calendar_events ce
     JOIN sources s ON s.id = ce.source_id
     LEFT JOIN districts d ON d.id = ce.district_id
     LEFT JOIN (SELECT r.id, r.headline FROM reports r JOIN editions e ON e.id = r.edition_id
                WHERE ${PUB_REPORT} AND ${PUB_EDITION}) pr ON pr.id = ce.report_id
     WHERE ${PUB_EVENT}
       AND COALESCE(ce.end_date, ce.start_date) >= ?
       AND ce.start_date < DATE_ADD(?, INTERVAL ? DAY)${sectorSql}
     ORDER BY ce.start_date ASC, ce.time_text IS NULL, ce.time_text ASC, ce.title ASC
     LIMIT ?`, params);
  ok(res, {
    from, days, today,
    events: rows.map((r) => ({
      id: r.id, key: r.event_key, title: r.title, summary: str(r.summary), whyItMatters: str(r.why_it_matters),
      eventType: r.event_type, sectorSlug: str(r.sector_slug),
      startDate: r.start_date, endDate: str(r.end_date), timeText: str(r.time_text),
      dateCertainty: r.date_certainty, statusLevel: r.status_level, status: r.status, statusNote: str(r.status_note),
      district: r.district_slug ? { slug: r.district_slug, name: r.district_name } : null,
      source: { code: r.source_code, name: r.source_name, owner: str(r.source_owner), url: str(r.source_url) ?? str(r.source_home) },
      report: r.report_id ? { id: r.report_id, headline: r.report_headline } : null,
      updatedAt: r.updated_at,
    })),
  });
}));

// ============================================================ WRITE (ingest)
// Codex POSTs one run's data here over HTTPS (its sandbox blocks raw MySQL).
// The server enforces insertion order, publication flags, and idempotency.
// It is tolerant of large/rich payloads: unknown enum values are coerced to a
// safe default (with a warning) and invalid rows are skipped rather than 500ing.
const OK_KIND = new Set(["lead", "story", "digest"]);
const OK_STATUS = new Set(["good", "steady", "watch", "urgent"]);
const OK_CLAIM = new Set(["fact", "estimate", "inference", "recommendation"]);
const OK_OBS_CLAIM = new Set(["fact", "calculated", "early_signal", "estimate", "ai_recommendation"]);
const OK_OBS_STATUS = new Set(["good", "steady", "watch", "urgent", "unknown"]);
const coerce = (v, set, fallback) => (typeof v === "string" && set.has(v) ? v : fallback);
const numOrNull = (v) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const intOr = (v, d) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
// รายการข้อความสั้น (checklist / next_steps): รับ array ของ string หรือ JSON string,
// ตัดช่องว่าง ทิ้งค่าว่าง จำกัด 12 ข้อ ข้อละไม่เกิน 400 ตัวอักษร; ไม่มีข้อเลย = null
const strList = (v) => {
  let arr = v;
  if (typeof arr === "string") { try { arr = JSON.parse(arr); } catch { return null; } }
  if (!Array.isArray(arr)) return null;
  const out = arr.filter((s) => typeof s === "string").map((s) => s.trim().slice(0, 400)).filter(Boolean).slice(0, 12);
  return out.length > 0 ? out : null;
};
// คีย์ประจำข่าวภายในฉบับ: ใช้ report_key จาก Codex ถ้าถูกรูปแบบ ไม่งั้นสร้างจากด้าน + พาดหัว
// (สูตรเดียวกับ db/mysql/05_report_keys.sql เพื่อให้ข่าวที่ ingest ก่อน migration จับคู่ได้)
const REPORT_KEY_RE = /^[a-z0-9][a-z0-9\-_:.]{0,95}$/;
function reportKeyOf(r) {
  const given = r.report_key == null ? "" : String(r.report_key).trim().toLowerCase();
  if (REPORT_KEY_RE.test(given) && !given.startsWith("auto:")) return given;
  const headline = String(r.headline).replace(/^ +| +$/g, "");
  return `auto:${r.sector_slug}:${createHash("sha1").update(headline, "utf8").digest("hex").slice(0, 12)}`;
}
// ลายเซ็นเนื้อหาของเวอร์ชัน ใช้ตัดสินว่าการส่งซ้ำ “เปลี่ยนเนื้อหา” หรือไม่
function versionSignature(x) {
  return JSON.stringify([
    x.claim_type, x.body_what_changed ?? "", x.body_evidence ?? "", x.body_affected ?? "", x.body_next ?? "",
    x.checklist_title ?? null, strList(x.checklist), strList(x.next_steps),
    x.uncertainty ?? null, x.method_note ?? null, x.method_id ?? null,
  ]);
}
const jsonText = (v) => {
  if (v == null) return "{}";
  if (typeof v === "string") { try { JSON.parse(v); return v; } catch { return "{}"; } }
  try { return JSON.stringify(v); } catch { return "{}"; }
};

// แหล่งข้อมูลในชุดที่ส่งมา: upsert ตาม code แล้วคืน Map code -> id
async function upsertSources(conn, list) {
  const srcMap = new Map();
  for (const s of (Array.isArray(list) ? list : [])) {
    if (!s || !s.code) continue;
    await conn.query(
      `INSERT INTO sources (id, code, name, owner, url, reliability, is_primary, is_demo, source_type, published_at, retrieved_at)
       VALUES (?,?,?,?,?,?,?,0,?,?,NOW())
       ON DUPLICATE KEY UPDATE name=VALUES(name), owner=VALUES(owner), url=VALUES(url),
         reliability=VALUES(reliability), is_primary=VALUES(is_primary), is_demo=0, retrieved_at=NOW()`,
      [randomUUID(), s.code, s.name ?? s.code, s.owner ?? null, s.url ?? null, s.reliability ?? null, s.is_primary ? 1 : 0, s.source_type ?? null, s.published_at ?? null]);
    const [sr] = await conn.query(`SELECT id FROM sources WHERE code=?`, [s.code]);
    srcMap.set(s.code, sr[0].id);
  }
  return srcMap;
}

// ---- calendar events ---------------------------------------------------------
const OK_EVENT_TYPE = new Set(["data_release", "deadline", "meeting", "festival", "season", "policy", "other"]);
const OK_CERTAINTY = new Set(["confirmed", "tentative", "estimated"]);
const OK_EVENT_STATUS = new Set(["scheduled", "postponed", "cancelled", "done", "withdrawn"]);
const isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)
  && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
const httpUrl = (v) => (typeof v === "string" && /^https?:\/\/\S+$/i.test(v.trim()) ? v.trim().slice(0, 2000) : null);
const clip = (v, n) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

/**
 * upsert เหตุการณ์ในปฏิทินตาม event_key (ทุกเหตุการณ์ต้องมีแหล่งข้อมูล ไม่งั้นข้าม)
 * ส่งแค่ { event_key, status, status_note } ได้ เพื่อเลื่อน/ยกเลิก/ถอนเหตุการณ์ที่เคยส่งแล้ว
 */
async function ingestEvents(conn, events, { srcMap, pipelineRunId, warnings }) {
  const out = { events: 0, skippedEvents: 0, eventsCreated: 0, eventsUpdated: 0 };
  const list = Array.isArray(events) ? events : [];
  if (list.length === 0) return out;
  const [secRows] = await conn.query(`SELECT slug FROM sectors`);
  const validSectors = new Set(secRows.map((r) => r.slug));
  const [dRows] = await conn.query(`SELECT id, slug FROM districts`);
  const districtBySlug = new Map(dRows.map((d) => [d.slug, d.id]));
  const districtIds = new Set(dRows.map((d) => d.id));
  const skip = (i, why) => { out.skippedEvents++; warnings.push(`event[${i}] skipped: ${why}`); };
  const seen = new Set();

  for (let i = 0; i < list.length; i++) {
    const ev = list[i] || {};
    const key = ev.event_key != null ? String(ev.event_key).trim().toLowerCase() : "";
    if (!REPORT_KEY_RE.test(key)) { skip(i, "event_key missing/invalid (a-z 0-9 - _ : . up to 96)"); continue; }
    if (seen.has(key)) { skip(i, `duplicate event_key "${key}" in this payload`); continue; }
    seen.add(key);
    const [ex] = await conn.query(`SELECT id FROM calendar_events WHERE event_key=?`, [key]);
    const existing = ex[0] ?? null;
    const status = coerce(ev.status, OK_EVENT_STATUS, "scheduled");
    if (ev.status && status !== ev.status) warnings.push(`event[${i}] status "${ev.status}" -> "scheduled"`);

    // status-only update: เลื่อน / ยกเลิก / ถอน เหตุการณ์ที่เคยส่งมาแล้ว
    if (!ev.title) {
      if (!existing) { skip(i, `missing title (and no earlier event "${key}" to update)`); continue; }
      await conn.query(`UPDATE calendar_events SET status=?, status_note=COALESCE(?, status_note) WHERE id=?`,
        [status, clip(ev.status_note, 1000), existing.id]);
      out.events++; out.eventsUpdated++;
      continue;
    }

    const title = clip(ev.title, 300);
    if (!title) { skip(i, "missing title"); continue; }
    if (!isDate(ev.start_date)) { skip(i, "start_date must be YYYY-MM-DD"); continue; }
    let endDate = ev.end_date == null || ev.end_date === "" ? null : ev.end_date;
    if (endDate !== null && (!isDate(endDate) || endDate < ev.start_date)) {
      warnings.push(`event[${i}] end_date "${ev.end_date}" invalid or before start_date — ignored`);
      endDate = null;
    }
    if (endDate === ev.start_date) endDate = null;

    // แหล่งข้อมูลบังคับ: ต้องอยู่ใน sources[] ของชุดนี้ หรือมีในระบบแล้ว
    let sourceId = ev.source_code ? srcMap.get(ev.source_code) ?? null : null;
    if (!sourceId && ev.source_code) {
      const [sr] = await conn.query(`SELECT id FROM sources WHERE code=? AND is_demo=0`, [ev.source_code]);
      sourceId = sr[0]?.id ?? null;
    }
    if (!sourceId) { skip(i, `source_code "${ev.source_code ?? ""}" not found — every event needs a registered source`); continue; }

    let sector = ev.sector_slug ?? null;
    if (sector !== null && !validSectors.has(sector)) {
      warnings.push(`event[${i}] unknown sector_slug "${sector}" — stored without sector`);
      sector = null;
    }
    let districtId = null;
    const dRef = ev.district_slug ?? ev.district_id ?? null;
    if (dRef != null) {
      districtId = districtBySlug.get(dRef) ?? (districtIds.has(dRef) ? dRef : null);
      if (!districtId) warnings.push(`event[${i}] district "${dRef}" not found — stored as whole province`);
    }
    let reportId = null;
    if (ev.report_id || ev.report_key) {
      const [rr] = ev.report_id
        ? await conn.query(`SELECT id FROM reports WHERE id=?`, [ev.report_id])
        : await conn.query(
          `SELECT r.id FROM reports r JOIN editions e ON e.id=r.edition_id
           WHERE r.report_key=? ORDER BY e.edition_date DESC, e.slot DESC LIMIT 1`, [String(ev.report_key).toLowerCase()]);
      reportId = rr[0]?.id ?? null;
      if (!reportId) warnings.push(`event[${i}] related report "${ev.report_id ?? ev.report_key}" not found — not linked`);
    }
    const eventType = coerce(ev.event_type, OK_EVENT_TYPE, "other");
    if (ev.event_type && eventType !== ev.event_type) warnings.push(`event[${i}] event_type "${ev.event_type}" -> "other"`);
    const certainty = coerce(ev.date_certainty, OK_CERTAINTY, "confirmed");
    if (ev.date_certainty && certainty !== ev.date_certainty) warnings.push(`event[${i}] date_certainty "${ev.date_certainty}" -> "confirmed"`);
    const level = coerce(ev.status_level, OK_STATUS, "steady");
    if (ev.status_level && level !== ev.status_level) warnings.push(`event[${i}] status_level "${ev.status_level}" -> "steady"`);

    const cols = [title, clip(ev.summary, 4000), clip(ev.why_it_matters, 4000), eventType, sector, districtId,
      ev.start_date, endDate, clip(ev.time_text, 32), certainty, level, status, clip(ev.status_note, 1000),
      sourceId, httpUrl(ev.source_url), reportId, pipelineRunId];
    if (existing) {
      await conn.query(
        `UPDATE calendar_events SET title=?, summary=?, why_it_matters=?, event_type=?, sector_slug=?, district_id=?,
           start_date=?, end_date=?, time_text=?, date_certainty=?, status_level=?, status=?, status_note=?,
           source_id=?, source_url=?, report_id=?, pipeline_run_id=COALESCE(?, pipeline_run_id),
           review_status='approved', is_demo=0
         WHERE id=?`, [...cols, existing.id]);
      out.eventsUpdated++;
    } else {
      await conn.query(
        `INSERT INTO calendar_events (id, event_key, title, summary, why_it_matters, event_type, sector_slug, district_id,
           start_date, end_date, time_text, date_certainty, status_level, status, status_note,
           source_id, source_url, report_id, pipeline_run_id, review_status, is_demo)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'approved', 0)`, [randomUUID(), key, ...cols]);
      out.eventsCreated++;
    }
    out.events++;
  }
  return out;
}

function checkIngestAuth(req, res) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7).trim() : "";
  // INGEST_TOKEN may hold a comma-separated list to allow zero-downtime rotation.
  const valid = String(process.env.INGEST_TOKEN || "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  if (!token || !valid.includes(token)) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  return true;
}

app.post("/api/ingest", express.json({ limit: "25mb" }), wrap(async (req, res) => {
  if (!checkIngestAuth(req, res)) return;
  const p = req.body || {};
  const slot = p.slot ?? p.run?.slot;
  const date = p.date ?? p.run?.date; // 'YYYY-MM-DD'
  if (!["06:00", "16:00"].includes(slot)) return res.status(400).json({ error: "bad_slot", detail: "slot must be 06:00 or 16:00" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return res.status(400).json({ error: "bad_date", detail: "date must be YYYY-MM-DD" });
  const engineModel = p.engine_model ?? p.run?.engine_model ?? null;
  const promptVersion = p.prompt_version ?? p.run?.prompt_version ?? null;
  const schemaVersion = p.schema_version ?? p.run?.schema_version ?? null;
  const runKey = `${date}_${slot}`;

  const conn = await writer.getConnection();
  try {
    await conn.beginTransaction();

    // 0) pipeline run (idempotent on run_key)
    await conn.query(
      `INSERT INTO pipeline_runs (id, run_key, run_date, slot, status, engine_provider, engine_model, prompt_version, schema_version)
       VALUES (?,?,?,?, 'started', 'openai', ?, ?, ?)
       ON DUPLICATE KEY UPDATE status='started', started_at=CURRENT_TIMESTAMP,
         engine_model=VALUES(engine_model), prompt_version=VALUES(prompt_version), schema_version=VALUES(schema_version)`,
      [randomUUID(), runKey, date, slot, engineModel, promptVersion, schemaVersion]);
    const [prRows] = await conn.query(`SELECT id FROM pipeline_runs WHERE run_key=?`, [runKey]);
    const pipelineRunId = prRows[0].id;

    if (p.no_change === true) {
      await conn.query(`UPDATE pipeline_runs SET status='no_change', finished_at=CURRENT_TIMESTAMP WHERE id=?`, [pipelineRunId]);
      await conn.commit();
      return ok(res, { ok: true, no_change: true });
    }

    // 1) edition (idempotent on edition_date+slot); flags forced visible
    const editionName = p.edition_name ?? p.edition?.name ?? `iForesee KORAT — ${date} ${slot}`;
    await conn.query(
      `INSERT INTO editions (id, edition_date, slot, name, status, is_demo, published_at)
       VALUES (?,?,?,?, 'published', 0, CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE name=VALUES(name), status='published', is_demo=0, published_at=CURRENT_TIMESTAMP`,
      [randomUUID(), date, slot, editionName]);
    const [edRows] = await conn.query(`SELECT id FROM editions WHERE edition_date=? AND slot=?`, [date, slot]);
    const editionId = edRows[0].id;

    // valid reference values (to coerce/skip bad payload fields instead of 500ing)
    const [secRows] = await conn.query(`SELECT slug FROM sectors`);
    const validSectors = new Set(secRows.map((r) => r.slug));
    const [tierRows] = await conn.query(`SELECT id FROM subscription_tiers`);
    const validTiers = new Set(tierRows.map((r) => r.id));
    const warnings = [];

    // 2) sources upsert by code -> id map
    const srcMap = await upsertSources(conn, p.sources);

    // Method Cards: accept method_id (uuid) or method_code (e.g. "MC-PCTL-01")
    const [mRows] = await conn.query(`SELECT id, code FROM analysis_methods`);
    const methodById = new Set(mRows.map((m) => m.id));
    const methodByCode = new Map(mRows.map((m) => [m.code, m.id]));

    // 3) reports keyed by (edition, report_key): a re-POST updates in place (same id,
    //    so shared links keep working) and adds a new version only when the content
    //    changed. Codex reports of this edition missing from the payload are withdrawn
    //    (hidden, kept for history) instead of deleted.
    const [existingRows] = await conn.query(
      `SELECT id, report_key, status FROM reports WHERE edition_id=? AND generated_by='codex'`, [editionId]);
    const existingByKey = new Map(existingRows.filter((x) => x.report_key).map((x) => [x.report_key, x]));
    const seenKeys = new Set();

    // 4) reports + versions + source links (flags forced: published/approved/not-demo)
    let reportCount = 0, skippedReports = 0, created = 0, updated = 0, newVersions = 0;
    const reps = Array.isArray(p.reports) ? p.reports : [];
    for (let i = 0; i < reps.length; i++) {
      const r = reps[i];
      if (!r || !r.headline) { skippedReports++; warnings.push(`report[${i}] skipped: missing headline`); continue; }
      if (!validSectors.has(r.sector_slug)) {
        skippedReports++;
        warnings.push(`report[${i}] skipped: unknown sector_slug "${r.sector_slug}"`);
        continue;
      }
      const reportKey = reportKeyOf(r);
      if (r.report_key != null && reportKey.startsWith("auto:")) {
        warnings.push(`report[${i}] report_key "${r.report_key}" invalid (a-z 0-9 - _ : . up to 96) -> "${reportKey}"`);
      }
      if (seenKeys.has(reportKey)) {
        skippedReports++;
        warnings.push(`report[${i}] skipped: duplicate report_key "${reportKey}" in this payload`);
        continue;
      }
      seenKeys.add(reportKey);
      const kind = coerce(r.kind, OK_KIND, "story");
      if (r.kind && kind !== r.kind) warnings.push(`report[${i}] kind "${r.kind}" -> "story"`);
      const statusLevel = coerce(r.status_level, OK_STATUS, "steady");
      if (r.status_level && statusLevel !== r.status_level) warnings.push(`report[${i}] status_level "${r.status_level}" -> "steady"`);
      const minTier = validTiers.has(r.min_tier) ? r.min_tier : "pulse";
      if (r.min_tier && minTier !== r.min_tier) warnings.push(`report[${i}] min_tier "${r.min_tier}" -> "pulse"`);

      const v = r.version || r.body || {};
      const claimType = coerce(v.claim_type, OK_CLAIM, "fact");
      if (v.claim_type && claimType !== v.claim_type) warnings.push(`report[${i}].version claim_type "${v.claim_type}" -> "fact"`);
      const checklist = strList(v.checklist);
      const nextSteps = strList(v.next_steps);
      if (v.checklist != null && !checklist) warnings.push(`report[${i}].version checklist ignored: expected array of strings`);
      if (v.next_steps != null && !nextSteps) warnings.push(`report[${i}].version next_steps ignored: expected array of strings`);
      const methodRef = v.method_id ?? r.method_id ?? v.method_code ?? r.method_code ?? null;
      let methodId = null;
      if (methodRef != null) {
        methodId = methodById.has(methodRef) ? methodRef : methodByCode.get(methodRef) ?? null;
        if (!methodId) warnings.push(`report[${i}] method "${methodRef}" not found in analysis_methods — not linked`);
      }
      const body = {
        claim_type: claimType,
        body_what_changed: v.body_what_changed ?? v.what_changed ?? "",
        body_evidence: v.body_evidence ?? v.evidence ?? "",
        body_affected: v.body_affected ?? v.affected ?? "",
        body_next: v.body_next ?? v.next ?? "",
        checklist_title: checklist
          ? (typeof v.checklist_title === "string" && v.checklist_title.trim() ? v.checklist_title.trim().slice(0, 160) : null)
          : null,
        checklist,
        next_steps: nextSteps,
        uncertainty: v.uncertainty ?? null,
        method_note: v.method_note ?? null,
        method_id: methodId,
      };
      const reportCols = [r.sector_slug, kind, String(r.headline), r.dek ?? "", statusLevel,
        r.key_figure ?? null, r.key_figure_label ?? null, r.trend ?? null, r.impact_teaser ?? null,
        minTier, intOr(r.sort_order, i), pipelineRunId];

      const prev = existingByKey.get(reportKey);
      let reportId, versionNo = 1, prevVersion = null;
      if (prev) {
        reportId = prev.id;
        await conn.query(
          `UPDATE reports SET sector_slug=?, kind=?, headline=?, dek=?, status_level=?, key_figure=?,
             key_figure_label=?, trend=?, impact_teaser=?, min_tier=?, sort_order=?, pipeline_run_id=?,
             status='published', review_status='approved', is_demo=0
           WHERE id=?`, [...reportCols, reportId]);
        const [cur] = await conn.query(
          `SELECT id, version, claim_type, body_what_changed, body_evidence, body_affected, body_next,
             checklist_title, checklist, next_steps, uncertainty, method_note, method_id
           FROM report_versions WHERE report_id=? ORDER BY version DESC LIMIT 1`, [reportId]);
        prevVersion = cur[0] ?? null;
        updated++;
      } else {
        reportId = randomUUID();
        await conn.query(
          `INSERT INTO reports (id, edition_id, report_key, sector_slug, kind, headline, dek, status_level, key_figure,
             key_figure_label, trend, impact_teaser, min_tier, sort_order, pipeline_run_id, status, review_status,
             reviewed_at, as_of, is_demo, generated_by)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'published', 'approved', NOW(), NOW(), 0, 'codex')`,
          [reportId, editionId, reportKey, ...reportCols]);
        created++;
      }

      // ข่าวเดิมที่เนื้อหาไม่เปลี่ยน ใช้เวอร์ชันเดิม (ไม่สร้างเวอร์ชันซ้ำ) แค่เติมลิงก์แหล่งที่มาที่เพิ่มมา
      let versionId;
      if (prevVersion && versionSignature(prevVersion) === versionSignature(body)) {
        versionId = prevVersion.id;
      } else {
        if (prevVersion) {
          versionNo = prevVersion.version + 1;
          await conn.query(
            `UPDATE report_versions SET is_current=0, version_status=? WHERE report_id=? AND is_current=1`,
            [v.correction_note ? "corrected" : "superseded", reportId]);
          await conn.query(
            `INSERT INTO corrections (id, report_id, from_version, to_version, reason) VALUES (?,?,?,?,?)`,
            [randomUUID(), reportId, prevVersion.version, versionNo,
             String(v.correction_note ?? r.correction_note ?? "ปรับปรุงเนื้อหาจากการส่งข้อมูลรอบเดิมอีกครั้ง").slice(0, 1000)]);
          newVersions++;
        }
        versionId = randomUUID();
        await conn.query(
          `INSERT INTO report_versions (id, report_id, version, claim_type, body_what_changed, body_evidence,
             body_affected, body_next, checklist_title, checklist, next_steps,
             uncertainty, method_note, method_id, word_count, read_minutes, version_status, correction_note,
             is_current, published_at, retrieved_at, engine_provider, engine_model, prompt_version, schema_version,
             validation_status, confidence_note)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'current', ?, 1, CURRENT_TIMESTAMP, NOW(), 'openai', ?, ?, ?, ?, ?)`,
          [versionId, reportId, versionNo, body.claim_type,
           body.body_what_changed, body.body_evidence, body.body_affected, body.body_next,
           body.checklist_title,
           body.checklist ? JSON.stringify(body.checklist) : null,
           body.next_steps ? JSON.stringify(body.next_steps) : null,
           body.uncertainty, body.method_note, body.method_id,
           intOr(v.word_count, 0), intOr(v.read_minutes, 1),
           prevVersion ? (v.correction_note ?? r.correction_note ?? null) : null,
           engineModel, promptVersion, schemaVersion, v.validation_status ?? null, v.confidence_note ?? null]);
      }

      for (const code of (r.source_codes || [])) {
        const sid = srcMap.get(code);
        if (sid) await conn.query(`INSERT IGNORE INTO report_sources (report_version_id, source_id, note) VALUES (?,?,NULL)`, [versionId, sid]);
        else warnings.push(`report[${i}] source_code "${code}" not in sources[] — link skipped`);
      }
      reportCount++;
    }

    // codex reports of this edition not in the payload: legacy rows without a key
    // (pre-05 migration) are replaced as before; keyed rows are withdrawn, not deleted
    await conn.query(
      `DELETE FROM reports WHERE edition_id=? AND generated_by='codex' AND report_key IS NULL`, [editionId]);
    const toWithdraw = existingRows.filter((x) => x.report_key && !seenKeys.has(x.report_key) && x.status !== "withdrawn");
    for (const x of toWithdraw) {
      await conn.query(`UPDATE reports SET status='withdrawn' WHERE id=?`, [x.id]);
    }
    const withdrawn = toWithdraw.length;

    // 5) optional observations (verified). Each row is isolated: a bad one (e.g. an
    //    indicator_id that does not exist) is skipped with a warning, not a 500.
    let obsCount = 0, skippedObs = 0;
    const obsList = Array.isArray(p.observations) ? p.observations : [];
    for (let j = 0; j < obsList.length; j++) {
      const o = obsList[j];
      if (!o || !o.observation_key || !o.indicator_id || !o.period_start || !o.period_end) {
        skippedObs++; warnings.push(`observation[${j}] skipped: missing key/indicator_id/period`); continue;
      }
      const sp = await conn.query(`SAVEPOINT obs${j}`).then(() => true).catch(() => false);
      try {
        await conn.query(
          `INSERT INTO indicator_observations (id, observation_key, indicator_id, district_id, period_start, period_end,
             as_of, value, comparison_value, target_value, lower_bound, upper_bound, claim_type, status_level,
             source_id, report_id, quality_status, provenance)
           VALUES (?,?,?,?,?,?, NOW(), ?,?,?,?,?,?,?,?,?, 'verified', CAST(? AS JSON))
           ON DUPLICATE KEY UPDATE value=VALUES(value), as_of=NOW(), quality_status='verified'`,
          [randomUUID(), String(o.observation_key), String(o.indicator_id), o.district_id ?? null, o.period_start, o.period_end,
           numOrNull(o.value), numOrNull(o.comparison_value), numOrNull(o.target_value), numOrNull(o.lower_bound), numOrNull(o.upper_bound),
           coerce(o.claim_type, OK_OBS_CLAIM, "fact"), coerce(o.status_level, OK_OBS_STATUS, "steady"),
           o.source_id ?? null, o.report_id ?? null, jsonText(o.provenance)]);
        obsCount++;
      } catch (oe) {
        skippedObs++;
        warnings.push(`observation[${j}] skipped: ${oe.code || oe.message}`);
        if (sp) await conn.query(`ROLLBACK TO SAVEPOINT obs${j}`).catch(() => {});
      }
    }

    // 5b) optional calendar events (same rules as POST /api/ingest/events)
    const ev = await ingestEvents(conn, p.events, { srcMap, pipelineRunId, warnings });

    // 6) close run + count what the site will actually show
    const [vc] = await conn.query(
      `SELECT COUNT(*) c FROM reports r JOIN editions e ON e.id=r.edition_id
       WHERE r.edition_id=? AND r.is_demo=0 AND r.status='published' AND r.review_status='approved'
         AND e.is_demo=0 AND e.status='published'`, [editionId]);
    await conn.query(
      `UPDATE pipeline_runs SET status='published', finished_at=CURRENT_TIMESTAMP, source_count=?, report_count=?, warning_count=? WHERE id=?`,
      [srcMap.size, reportCount, warnings.length, pipelineRunId]);

    await conn.commit();
    ok(res, {
      ok: true, editionId, editionDate: date, slot,
      sources: srcMap.size, reports: reportCount, skippedReports, created, updated, newVersions, withdrawn,
      observations: obsCount, skippedObs, ...ev,
      visibleReports: Number(vc[0].c), warnings,
    });
  } catch (e) {
    await conn.rollback();
    console.error("ingest failed:", e);
    return res.status(422).json({
      error: "ingest_failed",
      detail: e && e.sqlMessage ? e.sqlMessage : String(e && e.message ? e.message : e),
      code: e && e.code ? e.code : undefined,
    });
  } finally {
    conn.release();
  }
}));

// ปฏิทินไม่ผูกกับรอบ 06:00/16:00 จึงส่งแยกได้ (ไม่สร้างฉบับข่าว)
app.post("/api/ingest/events", express.json({ limit: "5mb" }), wrap(async (req, res) => {
  if (!checkIngestAuth(req, res)) return;
  const p = req.body || {};
  if (!Array.isArray(p.events)) return res.status(400).json({ error: "bad_events", detail: "events must be an array" });
  const conn = await writer.getConnection();
  try {
    await conn.beginTransaction();
    const warnings = [];
    const srcMap = await upsertSources(conn, p.sources);
    const ev = await ingestEvents(conn, p.events, { srcMap, pipelineRunId: null, warnings });
    await conn.commit();
    ok(res, { ok: true, sources: srcMap.size, ...ev, warnings });
  } catch (e) {
    await conn.rollback();
    console.error("event ingest failed:", e);
    return res.status(422).json({
      error: "ingest_failed",
      detail: e && e.sqlMessage ? e.sqlMessage : String(e && e.message ? e.message : e),
      code: e && e.code ? e.code : undefined,
    });
  } finally {
    conn.release();
  }
}));

// ---- public feedback (comment box) — stored only, read later via SQL ----
app.post("/api/feedback", express.json({ limit: "64kb" }), wrap(async (req, res) => {
  const b = req.body || {};
  const message = typeof b.message === "string" ? b.message.trim() : "";
  if (message.length < 2) return res.status(400).json({ error: "empty_message" });
  if (message.length > 8000) return res.status(400).json({ error: "too_long" });
  const page = typeof b.page === "string" ? b.page.slice(0, 255) : null;
  const role = typeof b.audience_role === "string" ? b.audience_role.slice(0, 64) : null;
  const contact = typeof b.contact === "string" && b.contact.trim() ? b.contact.trim().slice(0, 255) : null;
  const context = b.context && typeof b.context === "object" ? JSON.stringify(b.context) : null;
  const ua = String(req.headers["user-agent"] || "").slice(0, 512);
  await writer.query(
    `INSERT INTO feedback (id, message, page, audience_role, contact, context, user_agent)
     VALUES (?,?,?,?,?, CAST(? AS JSON), ?)`,
    [randomUUID(), message, page, role, contact, context, ua]);
  ok(res, { ok: true });
}));

// ---- iForesee V3 (/v3/ site): bulletins, monthly series, run history
registerV3(app, { express, q, writer, wrap, checkIngestAuth });

app.use((_req, res) => res.status(404).json({ error: "not_found" }));

app.listen(PORT, "127.0.0.1", () => console.log(`iforesee read-api on 127.0.0.1:${PORT}`));
