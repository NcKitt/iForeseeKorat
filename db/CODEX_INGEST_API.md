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
      "report_key": "bot-ne-econ-index", // RECOMMENDED: stable id of this story within the edition (see "Re-posting")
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
        "checklist_title": "เข้าเกณฑ์ไหม?",      // optional, see "Structured sections" below
        "checklist": ["…", "…"],                // optional array of short strings
        "next_steps": ["…", "…"],               // optional array of short strings, in order
        "uncertainty": "…",
        "method_note": "…",
        "method_code": "MC-PCTL-01",            // optional: links a Method Card (code or method_id uuid)
        "correction_note": "…",                 // optional: why the content changed on a re-post (shown to readers)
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

## Structured sections (optional, recommended)

The article page renders these as lists instead of one long paragraph. Keep sending the
`body_*` prose as well — it is the fallback for older readers and for stories without lists.

- **`checklist`** — array of 2–8 short items (one condition, criterion, or key fact per item,
  ≤ 1 sentence each, no numbering — the site numbers them). Use it when the story has a set of
  eligibility criteria, conditions, or discrete facts the reader would tick off.
- **`checklist_title`** — the question the checklist answers, phrased for the reader, e.g.
  `"เข้าเกณฑ์ไหม?"`, `"เงื่อนไขที่ต้องมี"`, `"ตัวเลขสำคัญ"`. Ignored when `checklist` is empty.
  If omitted the site shows `"ประเด็นสำคัญ"`.
- **`next_steps`** — array of 1–5 concrete actions in the order the reader should do them,
  each starting with a verb (e.g. `"ตรวจว่าบ้านอยู่ในเขตประกาศภัย"`). Shown in the highlighted
  "ทำอะไรต่อ" box. If there is no reader action (pure monitoring), omit it and keep `body_next`.

Rules: plain strings only (no markdown/HTML), max 12 items, ≤ 400 characters each; anything else
is dropped with a warning. Do not invent items that are not in the sources.

Example (flood relief story):
```json
"checklist_title": "เข้าเกณฑ์ไหม?",
"checklist": [
  "น้ำท่วมที่อยู่อาศัยไม่เกิน 7 วัน และมีทรัพย์สินเสียหาย",
  "น้ำท่วมที่อยู่อาศัยเกิน 7 วัน",
  "น้ำล้อมรอบจนใช้ชีวิตตามปกติไม่ได้เกิน 7 วัน",
  "อยู่อาคารสูงที่น้ำไม่ถึงชั้นพักอาศัย แต่ใช้ชีวิตตามปกติไม่ได้เกิน 7 วัน"
],
"next_steps": [
  "ตรวจว่าที่อยู่อาศัยอยู่ในเขตประกาศภัย และเข้าเกณฑ์ข้อใดข้อหนึ่ง",
  "ลงทะเบียนผ่านแอปทางรัฐ หรือยื่นเอกสารที่ อปท. ในพื้นที่",
  "ติดตามสถานะและคำแนะนำจากหน่วยงานท้องถิ่น"
]
```

## Choosing `status_level` (editorial rule)

The site shows a status badge only for `watch` and `urgent`, so overusing them makes every story
look alarming and the badge stops meaning anything. Aim for **most stories `steady`**.
- `urgent` — readers in Korat need to act or protect themselves within ~48 hours (active flood
  warning, deadline closing, service outage now).
- `watch` — a developing risk with a specific trigger to monitor (dam above threshold, heavy rain
  forecast for named districts). Say the trigger in `body_next`.
- `steady` — informational: new programmes, statistics, dashboards, scheduled events.
- `good` — a measurable improvement (water receding to normal, indicator better than last period).

## What the server does (you don't have to)

- Upserts the pipeline run, the **edition** (per date+slot), and **sources** (by `code`).
- **Forces visibility flags**: reports get `is_demo=0, status='published', review_status='approved'`;
  the edition gets `is_demo=0, status='published'`; observations get `quality_status='verified'`.
  (You do not set these — the server does.)
- **Idempotent, with version history** — see "Re-posting" below. Safe to retry.
- Links the Method Card from `method_code` / `method_id` (unknown codes → warning, not linked).
  Valid codes are listed at `GET /api/methods`.

## Re-posting an edition (corrections & version history)

Each report is matched within its edition by **`report_key`** (lowercase `a-z 0-9 - _ : .`,
≤ 96 chars, unique within the payload — e.g. a slug of the topic: `"flood-relief-registration"`).
If you omit it, the server derives one from `sector_slug` + `headline`, so changing the headline
of a key-less story counts as a *different* story. **Send a stable `report_key` for every report.**

On a re-POST of the same `date`+`slot`:
- **Same key, same content** → nothing new is written; the story keeps its id and version.
- **Same key, changed content** (any `body_*`, checklist, next_steps, uncertainty, method_note or
  method) → the story keeps its **id and URL**; the old version is kept as `superseded`
  (or `corrected` when you send `correction_note`) and a new version N+1 becomes current. A
  correction record is written and readers see "แก้ไขแล้ว — <correction_note>" on the article.
  Send `correction_note` (Thai, one sentence, e.g. "แก้จำนวนครัวเรือนตามประกาศฉบับใหม่")
  whenever you change facts.
- **Story missing from the new payload** → it is **withdrawn** (hidden from the site, kept for
  history). Re-sending the same key later publishes it again.
- Headline / dek / key figure / status changes update the story in place (no new version).

## Response

```json
{ "ok": true, "editionId": "…", "editionDate": "2026-09-06", "slot": "06:00",
  "sources": 5, "reports": 8, "skippedReports": 0,
  "created": 8, "updated": 0, "newVersions": 0, "withdrawn": 0,
  "observations": 0, "skippedObs": 0, "visibleReports": 8, "warnings": [] }
```
- `created` / `updated` = new stories vs. stories matched by `report_key`; `newVersions` = matched
  stories whose content changed; `withdrawn` = stories of this edition not in the payload.
- `visibleReports` = how many the website will actually show. If it is 0, the payload had no valid report.
- `warnings[]` = non-fatal issues the server auto-corrected or skipped (see below). Log these; they
  do not fail the run but tell you what to fix in the payload.
- `skippedReports` / `skippedObs` = rows dropped (e.g. unknown `sector_slug`, missing `headline`,
  an `indicator_id` that doesn't exist).

For a no-change run: `{ "ok": true, "no_change": true }`.

## Calendar events (forward calendar)

The website page **ปฏิทินล่วงหน้า** (`/app/calendar`) and the home-page box "เร็ว ๆ นี้" show
dated events that matter to Korat in the next 7/30/90 days. Send them either:

- inside a normal run: add an `events: [...]` array to the `/api/ingest` body, or
- on their own (no edition is created): `POST /api/ingest/events` with
  `{ "sources": [...optional...], "events": [...] }` — same `Authorization: Bearer` token.

```json
{
  "event_key": "bot-ne-econ-2026-10",           // required, stable: a-z 0-9 - _ : . (≤96). Re-sending updates it.
  "title": "ธปท. แถลงภาวะเศรษฐกิจภาคอีสาน เดือน ต.ค.",// required
  "start_date": "2026-11-17",                    // required, YYYY-MM-DD (Thai date of the event)
  "end_date": null,                              // optional, for multi-day events (festivals, seasons)
  "time_text": "09:30",                          // optional free text, e.g. "09:00-12:00"
  "event_type": "data_release",                  // data_release | deadline | meeting | festival | season | policy | other
  "date_certainty": "confirmed",                 // confirmed (official schedule) | tentative (may move) | estimated (seasonal/expected)
  "sector_slug": "macro-economy",                // one of the 14 slugs (optional)
  "district_slug": "amphoe-3015",                // optional; omit = whole province
  "status_level": "steady",                      // good | steady | watch | urgent
  "summary": "สิ่งที่จะเกิดขึ้น 1–2 ประโยค",
  "why_it_matters": "ใครได้รับผล / ควรเตรียมอะไร 1–2 ประโยค",
  "source_code": "BOT-NE-CALENDAR-2026",         // REQUIRED: in sources[] of this POST or already registered
  "source_url": "https://…/announcement",        // optional deep link to the announcement itself
  "report_key": "macro-ne-econ-preview"             // optional: link to a story (or "report_id")
}
```

Rules:
- **Only real, sourced events.** An event without a resolvable `source_code` is skipped
  (warning). Do not invent dates; if the date is only expected (e.g. flood season), use
  `date_certainty: "estimated"`; if announced but may change, `"tentative"`.
- Events are **not** tied to a run: an event stays until its date passes. Do not resend all
  events every run — send new ones and changes.
- To **postpone / cancel / withdraw** an event already sent, send just the key and status:
  `{ "event_key": "…", "status": "postponed", "status_note": "เลื่อนเป็น 3 ธ.ค." }`
  (`status`: `scheduled` | `postponed` | `cancelled` | `done` | `withdrawn`). `withdrawn` hides it.
  To move it to a new date, resend the full event with the same `event_key` and new `start_date`.
- Response adds `events`, `skippedEvents`, `eventsCreated`, `eventsUpdated` (+ `warnings`).
- Read back: `GET https://iforesee4you.com/api/calendar?days=90` (optional `sectors=a,b`).

Good event sources for Korat: release calendars of สศช./สนง.สถิติ/ธปท. (e.g. dates of the
regional economic report, CPI, MPC meetings), จังหวัด/อบจ. announcements (festivals, closing
dates for grants/registration), กรมอุตุฯ/กรมชลประทาน (seasonal warnings), and announced
government policy effective dates.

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
