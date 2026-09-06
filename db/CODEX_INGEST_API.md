# iForesee KORAT — Ingestion via HTTPS Write-API (for Codex)

**This supersedes the direct-MySQL approach.** Your sandbox blocks raw external database
connections (MySQL :3306), but it allows outbound **HTTPS** (that is how you wrote to Supabase
before, and why `GET /api/health` worked). So do not open a MySQL connection. Instead, **POST
each run's data as JSON to our HTTPS write-API.** The server writes MySQL for you and enforces
all publication flags, insertion order, and idempotency.

```
Codex ──HTTPS POST /api/ingest──> our server ──> MySQL   (site reads MySQL via /api/*)
```

## Endpoint

```
POST https://iforesee4you.com/api/ingest
Authorization: Bearer <INGEST_TOKEN>      # provided in the prompt; store as a secret
Content-Type: application/json
```

- Auth: send the bearer token. Missing/invalid → `401`.
- Body limit: 6 MB per run.
- **Do NOT** connect to MySQL directly. **Do NOT** write to Supabase. **Do NOT** touch the
  website/frontend/read-API.

## Request body (one run)

```json
{
  "slot": "06:00",                      // "06:00" or "16:00"  (required)
  "date": "2026-09-06",                 // YYYY-MM-DD, Asia/Bangkok run date (required)
  "engine_model": "gpt-...",            // optional metadata
  "prompt_version": "v1",               // optional
  "schema_version": "v1",               // optional
  "edition_name": "iForesee KORAT — รอบเช้า 6 ก.ย. 2569",   // optional (auto-generated if omitted)
  "no_change": false,                   // true = record a no-change run and write nothing else

  "sources": [
    { "code": "BOT-NE-2026-05", "name": "ธปท. ภาคอีสาน พ.ค. 2569",
      "owner": "ธนาคารแห่งประเทศไทย", "url": "https://...", "reliability": "high",
      "is_primary": true, "source_type": "official", "published_at": "2026-06-30T00:00:00Z" }
  ],

  "reports": [
    {
      "sector_slug": "macro-economy",   // must be one of the 14 seeded slugs (see below)
      "kind": "lead",                   // lead | story | digest
      "headline": "…",
      "dek": "…",
      "status_level": "watch",          // good | steady | watch | urgent
      "key_figure": "-2.3%",
      "key_figure_label": "ดัชนีเศรษฐกิจอีสาน",
      "trend": "หดตัวต่อเนื่อง",
      "impact_teaser": "…",
      "min_tier": "pulse",              // pulse | insight | strategy (open pilot shows all)
      "sort_order": 1,
      "version": {
        "claim_type": "fact",           // fact | estimate | inference | recommendation
        "body_what_changed": "…",
        "body_evidence": "…",
        "body_affected": "…",
        "body_next": "…",
        "uncertainty": "…",
        "method_note": "…",
        "word_count": 320,
        "read_minutes": 2,
        "validation_status": "passed",
        "confidence_note": "…"
      },
      "source_codes": ["BOT-NE-2026-05"] // links this report to sources by their code
    }
  ],

  "observations": [                      // optional; needs indicator_id/district_id to already exist
    { "observation_key": "unique-key", "indicator_id": "<uuid>", "district_id": null,
      "period_start": "2026-05-01", "period_end": "2026-05-31", "value": 123.4,
      "claim_type": "fact", "status_level": "steady", "source_id": null, "report_id": null,
      "provenance": {} }
  ]
}
```

### The 14 sector slugs
`macro-economy`, `agriculture`, `industry`, `trade-sme`, `tourism`, `logistics`, `property`,
`employment`, `education`, `health-society`, `environment`, `public-budget`, `sentiment`,
`national-transmission`.

## What the server does (you don't have to)

- Upserts the pipeline run, the **edition** (per date+slot), and **sources** (by `code`).
- **Forces visibility flags**: reports get `is_demo=0, status='published', review_status='approved'`;
  the edition gets `is_demo=0, status='published'`; observations get `quality_status='verified'`.
  (You do not set these — the server does.)
- **Idempotent**: re-POSTing the same `date`+`slot` deletes that edition's previous
  `generated_by='codex'` reports and re-inserts — safe to retry.
- Creates report bodies as version 1 (`is_current=1`) and links sources.

## Response

```json
{ "ok": true, "editionId": "…", "editionDate": "2026-09-06", "slot": "06:00",
  "sources": 5, "reports": 8, "skippedReports": 0, "observations": 0, "skippedObs": 0,
  "visibleReports": 8, "warnings": [] }
```
- `visibleReports` = how many the website will actually show. If it is 0, the payload had no valid report.
- `warnings[]` = non-fatal issues the server auto-corrected or skipped (see below). Log these; they
  do not fail the run but tell you what to fix in the payload.
- `skippedReports` / `skippedObs` = rows dropped (e.g. unknown `sector_slug`, missing `headline`,
  an `indicator_id` that doesn't exist).

For a no-change run: `{ "ok": true, "no_change": true }`.

## Large & imperfect payloads are OK

The endpoint is tolerant (up to **25 MB** per POST), so send full, rich content — you do **not**
need to trim to a minimal schema:
- Unknown enum values are **coerced to a safe default** with a warning, not rejected:
  `kind`→`story`, `status_level`→`steady`, `min_tier`→`pulse`, `claim_type`→`fact`.
- A report with an **unknown `sector_slug`** or missing `headline` is **skipped** (with a warning);
  the rest of the run still succeeds. Use only the 14 slugs above to avoid skips.
- An **observation** whose `indicator_id` doesn't exist is skipped (with a warning), not fatal.
- Body fields (`body_*`) accept long text (MEDIUMTEXT) — full article summaries are fine.

Errors: `401` (bad token), `400` (`bad_slot` / `bad_date` / malformed JSON), `422`
(`ingest_failed` with a `detail` message — the transaction was rolled back, nothing committed;
safe to retry). A `422` now returns *what* failed, so log `detail`.

## Do this now

1. Store `INGEST_TOKEN` as a secret; read it from env (do not hardcode/commit).
2. Replace the direct-MySQL writer with an HTTPS POST to `/api/ingest` (keep your news
   fetch/summarize logic unchanged). You can drop `mysql2` / the DB connection entirely.
3. Run **one manual test**: POST a real run for the current slot.
4. Verify: open `https://iforesee4you.com/api/front-page` → must be a **non-empty** JSON array,
   and the POST response `visibleReports` > 0.
5. If OK → re-enable the twice-daily schedule (06:00 / 16:00 Asia/Bangkok), each run doing one POST.
6. Report back the POST response and the `/api/front-page` result.

## Example (fetch)

```js
const res = await fetch("https://iforesee4you.com/api/ingest", {
  method: "POST",
  headers: { "content-type": "application/json", authorization: `Bearer ${process.env.INGEST_TOKEN}` },
  body: JSON.stringify(payload),
});
const out = await res.json();     // { ok, editionId, reports, visibleReports, ... }
if (!res.ok || !out.ok) throw new Error("ingest failed: " + JSON.stringify(out));
```
