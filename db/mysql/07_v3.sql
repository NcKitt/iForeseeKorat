-- iForesee V3 (Korat Intelligence): bulletins, monthly series, model checks, run history.
-- Codex sends each round to POST /api/v3/ingest (see db/CODEX_V3_INGEST.md).
-- The site at /v3/ reads it all back from GET /api/v3/snapshot.
--
-- Each row keeps the full record as JSON in `doc`, so new fields from Codex pass
-- through without a schema change; a few columns are copied out for ordering/filtering.
-- Times inside `doc` come from Codex (its clock), never from this server.

CREATE TABLE IF NOT EXISTS v3_bulletins (
  ref         VARCHAR(160) NOT NULL,           -- Codex's stable id, e.g. korat-cdd-waste-bank-456972
  stamp       DATE         NULL,               -- date announced / referenced
  start_date  DATE         NULL,
  end_date    DATE         NULL,
  status      VARCHAR(24)  NULL,               -- ประกาศ | แก้ไข | ยกเลิก | ย้อนหลัง
  topic       INT          NULL,               -- index into bulletinGuide.topics
  area        VARCHAR(120) NULL,
  doc         JSON         NOT NULL,           -- the whole bulletin item
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (ref),
  KEY ix_v3_bulletins_stamp (stamp),
  KEY ix_v3_bulletins_end (end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS v3_series (
  id          VARCHAR(160) NOT NULL,           -- series data.id
  pos         INT          NOT NULL DEFAULT 0, -- order in the latest payload that listed it
  checked     VARCHAR(40)  NULL,               -- when Codex last checked the source (ISO)
  doc         JSON         NOT NULL,           -- series `data` (name, unit, area, roles, url, asOf, values)
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS v3_models (
  id          VARCHAR(160) NOT NULL,           -- same id as the series
  doc         JSON         NOT NULL,           -- { id, estimate, blocked }
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS v3_runs (
  run_date    DATE         NOT NULL,
  slot        VARCHAR(16)  NOT NULL,           -- 00:30 … 22:00, or 'bootstrap'
  at_iso      VARCHAR(40)  NULL,               -- when the round actually ran (Codex clock, ISO)
  doc         JSON         NOT NULL,           -- { date, slot, at, links, failed, roles, ready, target, partial }
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (run_date, slot)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Whole-site documents replaced as a unit: guide, bulletinGuide, current,
-- bulletinsMeta (last/failed/sources/focus), highlights, modelSnapshotAt, exportedAt.
CREATE TABLE IF NOT EXISTS v3_state (
  k           VARCHAR(40)  NOT NULL,
  doc         JSON         NOT NULL,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (k)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
