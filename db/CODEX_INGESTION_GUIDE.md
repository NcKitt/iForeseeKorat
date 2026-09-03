# iForesee KORAT — Codex Ingestion Guide (Supabase → self-hosted MySQL)

**Audience:** the scheduled OpenAI Codex job that ingests & summarizes news twice a day (06:00 / 16:00 Asia/Bangkok) and writes results into the database.

**What changes:** stop writing to Supabase (Lovable-metered). Write directly to our **own MySQL 8** database on our server instead. Everything else about your summarization logic stays the same — only the *destination* changes.

```
BEFORE:  Codex ──(supabase-js / service_role)──> Supabase Postgres   (bills Lovable tokens)
AFTER:   Codex ──(mysql2 / direct SQL)──────────> MySQL @ our server  (no Lovable metering)
```

---

## 1. Connection

MySQL 8.0 on our server. Use any standard MySQL client/driver (e.g. Node `mysql2`, Python `PyMySQL`, or the `mysql` CLI).

| Field | Value |
|-------|-------|
| Host | `119.59.99.49` |
| Port | `3306` |
| Database | `iforesee_korat` |
| User | `iforesee_writer`  *(to be provisioned)* |
| Password | `__WILL_BE_PROVIDED__` |
| Charset | `utf8mb4` |
| TLS | required if connecting over the public internet (see §8) |

Node example:
```js
import mysql from "mysql2/promise";
const db = await mysql.createConnection({
  host: "119.59.99.49", port: 3306,
  user: "iforesee_writer", password: process.env.IFORESEE_DB_PASSWORD,
  database: "iforesee_korat", charset: "utf8mb4",
  // ssl: { /* see §8 */ },
});
```

> The `iforesee_writer` user has INSERT/UPDATE/SELECT on the `iforesee_korat` tables only. It cannot touch other projects' databases on the server.

---

## 2. GOLDEN RULES — or the website shows nothing

The public website only displays rows that pass **all** of these. Defaults are conservative (`is_demo = 1`), so you **must set them explicitly** on every real row.

**A report becomes visible only when ALL are true:**
- `reports.is_demo = 0`
- `reports.status = 'published'`
- `reports.review_status = 'approved'`
- its `editions.is_demo = 0`
- its `editions.status = 'published'`

**An indicator observation (chart data) is visible only when:**
- `indicator_observations.quality_status = 'verified'`
- `value IS NOT NULL` (a CHECK enforces this for `verified`)

**A source shows in citations only when:** `sources.is_demo = 0`

> ⚠️ If you forget any flag, the row is silently hidden (treated as demo/unapproved). This is by design.

---

## 3. What the website shows (so you know what to insert)

- **Front page** = the **single latest edition** (`editions` with `status='published'`, `is_demo=0`, ordered by `edition_date DESC, slot DESC`) and its approved reports.
- **Archive** = all published, non-demo editions (history is kept — old data does **not** disappear).
- **Sector pages** = approved reports for that sector across editions.

**Therefore: each run must create a NEW edition row** (one per `edition_date` + `slot`). That new edition automatically becomes "current" on the front page; the previous one moves into the archive.

---

## 4. Per-run insertion sequence

Do this once per run (06:00 or 16:00), ideally inside a single transaction. IDs are `CHAR(36)`; either supply your own UUIDs or omit `id` and let MySQL fill `DEFAULT (UUID())` — but if you omit it you must read it back (`SELECT LAST_INSERT_ID()` does **not** work for CHAR ids, so prefer generating UUIDs in code).

**Recommended: generate UUIDs in your code** so you can wire foreign keys without extra round-trips.

```sql
-- 0) open a pipeline run (idempotent on run_key)
INSERT INTO pipeline_runs (id, run_key, run_date, slot, status,
                           engine_provider, engine_model, prompt_version, schema_version)
VALUES (:run_id, :run_key, :run_date, :slot, 'started',
        'openai', :model, :prompt_ver, :schema_ver)
ON DUPLICATE KEY UPDATE status='started', started_at=CURRENT_TIMESTAMP;
-- run_key convention: CONCAT(run_date,'_',slot)  e.g. '2026-09-04_06:00'

-- 1) the edition for this run (idempotent on (edition_date, slot))
INSERT INTO editions (id, edition_date, slot, name, status, is_demo, published_at)
VALUES (:edition_id, :run_date, :slot, :edition_name, 'published', 0, CURRENT_TIMESTAMP)
ON DUPLICATE KEY UPDATE name=VALUES(name), status='published', is_demo=0,
                        published_at=CURRENT_TIMESTAMP, id=id;
-- if the edition already existed, re-SELECT its id:
--   SELECT id INTO :edition_id FROM editions WHERE edition_date=:run_date AND slot=:slot;

-- 2) sources (idempotent on code). Set is_demo=0 for real sources.
INSERT INTO sources (id, code, name, owner, url, reliability, is_primary, is_demo,
                     source_type, published_at, retrieved_at)
VALUES (:src_id, :code, :name, :owner, :url, :reliability, :is_primary, 0,
        :src_type, :src_published_at, NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name), url=VALUES(url), owner=VALUES(owner),
                        reliability=VALUES(reliability), is_demo=0,
                        retrieved_at=NOW(), id=id;
-- then re-SELECT id by code if it pre-existed.

-- 3) one report per story (must set the 3 visibility flags!)
INSERT INTO reports (id, edition_id, sector_slug, kind, headline, dek, status_level,
                     key_figure, key_figure_label, trend, impact_teaser, min_tier,
                     status, review_status, reviewed_at, as_of, sort_order, is_demo,
                     pipeline_run_id, generated_by)
VALUES (:report_id, :edition_id, :sector_slug, :kind, :headline, :dek, :status_level,
        :key_figure, :key_figure_label, :trend, :impact_teaser, :min_tier,
        'published', 'approved', NOW(), NOW(), :sort_order, 0,
        :run_id, 'codex');

-- 4) the report body (version 1, current)
INSERT INTO report_versions (id, report_id, version, claim_type,
                             body_what_changed, body_evidence, body_affected, body_next,
                             uncertainty, method_note, word_count, read_minutes,
                             version_status, is_current, published_at, retrieved_at,
                             engine_provider, engine_model, prompt_version, schema_version,
                             validation_status, confidence_note, method_id)
VALUES (:version_id, :report_id, 1, :claim_type,
        :what_changed, :evidence, :affected, :next,
        :uncertainty, :method_note, :word_count, :read_minutes,
        'current', 1, CURRENT_TIMESTAMP, NOW(),
        'openai', :model, :prompt_ver, :schema_ver,
        :validation_status, :confidence_note, :method_id);

-- 5) link the body to its sources
INSERT INTO report_sources (report_version_id, source_id, note)
VALUES (:version_id, :src_id, :note)
ON DUPLICATE KEY UPDATE note=VALUES(note);

-- 6) (optional) chart data
INSERT INTO indicator_observations (id, observation_key, indicator_id, district_id,
        period_start, period_end, as_of, value, comparison_value, target_value,
        lower_bound, upper_bound, claim_type, status_level, source_id, report_id,
        quality_status, provenance)
VALUES (:obs_id, :obs_key, :indicator_id, :district_id,
        :p_start, :p_end, NOW(), :value, :cmp, :target,
        :lb, :ub, :claim_type, :status_level, :src_id, :report_id,
        'verified', CAST(:provenance_json AS JSON))
ON DUPLICATE KEY UPDATE value=VALUES(value), as_of=NOW(), quality_status='verified';

-- 7) close the pipeline run
UPDATE pipeline_runs
   SET status='published', finished_at=CURRENT_TIMESTAMP,
       source_count=:n_sources, report_count=:n_reports, warning_count=:n_warnings
 WHERE id=:run_id;
```

If a run produced no changes, set `pipeline_runs.status='no_change'` and skip steps 1–6.

---

## 5. Idempotency (safe re-runs)

Re-running the same slot must not create duplicates. Use these natural keys:

| Table | Unique key | Strategy |
|-------|-----------|----------|
| `pipeline_runs` | `run_key` = `YYYY-MM-DD_HH:MM` | `ON DUPLICATE KEY UPDATE` |
| `editions` | `(edition_date, slot)` | upsert, reuse id |
| `sources` | `code` | upsert, reuse id |
| `indicators` | `code` | upsert |
| `indicator_observations` | `observation_key` | upsert |
| `reports` | *(no natural key)* | delete this edition's reports first, then re-insert (see below) |

To safely re-run reports for an edition:
```sql
DELETE FROM reports WHERE edition_id = :edition_id AND generated_by = 'codex';
-- report_versions / report_sources cascade-delete automatically
```

---

## 6. Allowed values (CHECK constraints will reject others)

- `reports.kind`: `lead` | `story` | `digest`
- `reports.status_level`: `good` | `steady` | `watch` | `urgent`
- `reports.min_tier`: `pulse` | `insight` | `strategy`  (open pilot shows all)
- `reports.status`: use `published`
- `reports.review_status`: use `approved`  (allowed set also has `pending`,`rejected`,`needs_revision`)
- `report_versions.claim_type`: `fact` | `estimate` | `inference` | `recommendation`
- `report_versions.version_status`: `current` | `superseded` | `corrected`
- `editions.slot` / `pipeline_runs.slot`: `06:00` | `16:00`
- `pipeline_runs.status`: `started` | `validating` | `review` | `approved` | `published` | `failed` | `no_change`
- `indicator_observations.claim_type`: `fact` | `calculated` | `early_signal` | `estimate` | `ai_recommendation`
- `indicator_observations.quality_status`: `staging` | `verified` | `rejected`  (use `verified` to publish)
- `reports.sector_slug` must be one of the 14 seeded sectors: `macro-economy`, `agriculture`, `industry`, `trade-sme`, `tourism`, `logistics`, `property`, `employment`, `education`, `health-society`, `environment`, `public-budget`, `sentiment`, `national-transmission`.

JSON columns (`indicator_observations.provenance`, `indicators.threshold_spec`, `districts.*_geojson`, `app_settings.value`) take a JSON value — pass a JSON string and `CAST(... AS JSON)` or let the driver send a JSON type.

---

## 7. STOP writing to Supabase

- Remove/disable the `@supabase/supabase-js` writes and the `SUPABASE_*` / `service_role` credentials from the Codex job.
- Point the job's DB config at the MySQL connection in §1.
- Keep the same twice-daily schedule (06:00 / 16:00 Asia/Bangkok).
- The website reads from the same MySQL via our read-API, so once you insert with the correct flags (§2) the new edition appears on the site within seconds (no cache to bust on origin).

---

## 8. Security notes

- Connecting from outside the server exposes MySQL on `3306`. Prefer one of:
  1. **SSH tunnel** from the Codex host: `ssh -L 3306:127.0.0.1:3306 root@119.59.99.49` then connect to `127.0.0.1:3306`, **or**
  2. **TLS + firewall allowlist** — we open `3306` only to the Codex host's IP and require `ssl`.
- The `iforesee_writer` user is least-privileged (no DROP/GRANT, scoped to `iforesee_korat`).
- Never commit the DB password; read it from an env var (`IFORESEE_DB_PASSWORD`).

---

## 9. Verify a run worked

```sql
-- newest edition the site will show as "current"
SELECT id, edition_date, slot, name
FROM editions WHERE status='published' AND is_demo=0
ORDER BY edition_date DESC, slot DESC LIMIT 1;

-- how many reports that edition will actually display
SELECT COUNT(*) AS visible_reports
FROM reports
WHERE edition_id = :edition_id
  AND is_demo=0 AND status='published' AND review_status='approved';
```
If `visible_reports = 0`, re-check the five golden flags in §2.
