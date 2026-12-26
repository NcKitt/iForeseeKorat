# iForesee V3 — sending data to the live site

The V3 site is at **https://iforesee4you.com/v3/**. It reads everything from
`GET /api/v3/snapshot`. Codex keeps it current by posting to:

```
POST https://iforesee4you.com/api/v3/ingest
Authorization: Bearer <INGEST_TOKEN>      (same token as /api/ingest)
Content-Type: application/json            (max 25 MB)
```

## Payload = the V3 standalone export

Send the **same JSON shape as the `payload` block of `iForesee_V3_Standalone_*.html`**.
Every top-level key is optional, so a round sends only what it produced:

| Key | What it does |
|---|---|
| `exportedAt` | ISO time of this data (Codex clock). Shown as "อัปเดตฐานล่าสุด"; the site shows **ข้อมูลล่าช้า** when it is older than 6 hours. Send it every round. |
| `guide` | Replaced whole (version, date, slot, `objectives` per round, `sourceRounds`). |
| `bulletinGuide` | Replaced whole (`roles` ×10, `topics`, `areas`). Indexes in items/series refer to these arrays, so keep the order stable. |
| `current` | Replaced whole (date, ready/due/pending/changed, byRole, byTopic, windows, incomplete…). |
| `bulletins.items[]` | **Upserted by `ref`**. Send new and changed items; items not sent are kept. |
| `bulletins.last / failed / sources / focus` | Replaced whole (sources page). |
| `series[]` | **Upserted by `data.id`**; `data.values` is the full monthly list for that series. List order = order on the page. |
| `models[]` | **Upserted by `id`** (`{id, estimate, blocked}`); `modelSnapshotAt` replaced. |
| `history[]` | **Upserted by `date` + `slot`** (one row per round actually run). |
| `highlights[]` | Optional, replaced whole: the "ประเด็นสำคัญที่ควรติดตาม" box. `[{ "ref": "<bulletin ref>", "type": "อากาศ", "note": "one short line" }]`, up to ~6. If empty or missing, the site shows the active items closest to their end date. |
| `remove` | Optional: `{ "bulletins": ["ref", …], "series": ["id", …] }` deletes those records. |

A full export can always be sent as-is (it is idempotent).

### Typical rounds

* **08:00 summary** — `exportedAt`, `guide`, `current`, `highlights`, new/changed `bulletins.items`, `bulletins` meta, the round's `history` row.
* **07:00 forecast check** — `exportedAt`, changed `series`, `models`, `modelSnapshotAt`, `history` row.
* **Other source rounds** — `exportedAt`, new/changed `bulletins.items`, `history` row.

### Rules the site relies on

* Dates `YYYY-MM-DD`; times ISO 8601 with zone (e.g. `2026-12-26T01:04:21Z`).
* Bulletin `status` ∈ `ประกาศ`, `แก้ไข`, `ยกเลิก`, `ย้อนหลัง`; `validFor` ∈ `event`, `deadline`, `period`, `record`.
* An item is "มีผล" when status is not ย้อนหลัง/ยกเลิก and `start ≤ current.date ≤ end`.
* Links must be `https://` (others are shown as plain text).
* `localized.en` / `localized.zh` enable the EN / 中文 buttons in the detail window.

## Response

```json
{ "ok": true, "bulletins": 104, "series": 48, "models": 48, "history": 108,
  "state": ["guide", "current", "..."], "removed": 0 }
```

`400 bad_payload` lists what is wrong (nothing is written); `401` = bad token;
`422 ingest_failed` = database error (nothing is written, the whole post is one transaction).

## Example

```bash
curl -X POST https://iforesee4you.com/api/v3/ingest \
  -H "Authorization: Bearer $INGEST_TOKEN" -H "Content-Type: application/json" \
  --data-binary @payload.json
```
