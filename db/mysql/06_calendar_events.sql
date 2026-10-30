-- Forward calendar: dated events that matter to Korat (data releases, deadlines,
-- meetings, festivals, seasonal risks). Codex upserts them by event_key via
-- POST /api/ingest/events (or an `events` array inside POST /api/ingest).
--
-- Public visibility: is_demo = 0 AND review_status = 'approved'
--   AND status <> 'withdrawn' AND source_id IS NOT NULL
-- (an event without a registered source is never shown).

CREATE TABLE IF NOT EXISTS calendar_events (
  id               CHAR(36)     NOT NULL DEFAULT (UUID()),
  event_key        VARCHAR(96)  NOT NULL,
  title            VARCHAR(300) NOT NULL,
  summary          TEXT         NULL,            -- what happens
  why_it_matters   TEXT         NULL,            -- who is affected / what to prepare
  event_type       VARCHAR(24)  NOT NULL DEFAULT 'other',
    -- data_release | deadline | meeting | festival | season | policy | other
  sector_slug      VARCHAR(64)  NULL,
  district_id      CHAR(36)     NULL,            -- NULL = whole province
  start_date       DATE         NOT NULL,
  end_date         DATE         NULL,            -- NULL = single day
  time_text        VARCHAR(32)  NULL,            -- e.g. '09:00' or '09:00-12:00'
  date_certainty   VARCHAR(16)  NOT NULL DEFAULT 'confirmed',
    -- confirmed (official schedule) | tentative (announced, may move) | estimated (seasonal/expected)
  status_level     VARCHAR(16)  NOT NULL DEFAULT 'steady',  -- good | steady | watch | urgent
  status           VARCHAR(16)  NOT NULL DEFAULT 'scheduled',
    -- scheduled | postponed | cancelled | done | withdrawn
  status_note      TEXT         NULL,            -- e.g. why it was postponed
  source_id        CHAR(36)     NULL,
  source_url       TEXT         NULL,            -- deep link to the announcement, if different from the source home
  report_id        CHAR(36)     NULL,            -- related story, if any
  review_status    VARCHAR(16)  NOT NULL DEFAULT 'approved',
  is_demo          TINYINT(1)   NOT NULL DEFAULT 0,
  pipeline_run_id  CHAR(36)     NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_calendar_events_key (event_key),
  KEY ix_calendar_events_dates (start_date, end_date),
  KEY ix_calendar_events_sector (sector_slug),
  CONSTRAINT fk_cal_sector   FOREIGN KEY (sector_slug) REFERENCES sectors(slug)   ON DELETE SET NULL,
  CONSTRAINT fk_cal_district FOREIGN KEY (district_id) REFERENCES districts(id)   ON DELETE SET NULL,
  CONSTRAINT fk_cal_source   FOREIGN KEY (source_id)   REFERENCES sources(id)     ON DELETE SET NULL,
  CONSTRAINT fk_cal_report   FOREIGN KEY (report_id)   REFERENCES reports(id)     ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
