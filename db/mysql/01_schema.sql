-- ============================================================================
-- iForesee KORAT — MySQL 8 schema (self-hosted, replaces Supabase/PostgreSQL)
-- Target: MySQL 8.0.16+  (JSON, CHECK constraints, expression DEFAULT required)
-- Converted from the Postgres live audit (iforesee_korat_live_schema.sql).
--
-- Conversion notes:
--   uuid              -> CHAR(36)  DEFAULT (UUID())      (app/Codex may also supply)
--   jsonb / text[]    -> JSON
--   timestamptz       -> DATETIME  (store UTC)
--   now()             -> CURRENT_TIMESTAMP
--   updated_at trigger-> DATETIME ... ON UPDATE CURRENT_TIMESTAMP
--   x = ANY(ARRAY[..])-> x IN (..)   (kept as CHECK constraints)
--   partial index     -> plain index
--   RLS / SECURITY DEFINER functions -> NOT in DB; enforced by the read API layer
--   auth.users / GoTrue / storage    -> dropped (public Open Pilot, no auth here)
--
-- Charset: utf8mb4 (full Thai + emoji).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS iforesee_korat
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE iforesee_korat;

SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------------ reference
CREATE TABLE IF NOT EXISTS sectors (
  slug        VARCHAR(64)  NOT NULL,
  name        TEXT         NOT NULL,
  short_name  TEXT         NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (slug)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS subscription_tiers (
  id          VARCHAR(32) NOT NULL,
  name        TEXT        NOT NULL,
  `rank`      INT         NOT NULL,
  description TEXT        NULL,
  created_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS app_settings (
  `key`      VARCHAR(64) NOT NULL,
  value      JSON        NOT NULL,
  updated_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ pipeline
CREATE TABLE IF NOT EXISTS pipeline_runs (
  id              CHAR(36) NOT NULL DEFAULT (UUID()),
  run_key         VARCHAR(128) NOT NULL,
  run_date        DATE     NOT NULL DEFAULT (CURRENT_DATE),
  slot            VARCHAR(8) NOT NULL,
  status          VARCHAR(16) NOT NULL DEFAULT 'started',
  started_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at     DATETIME NULL,
  source_count    INT NOT NULL DEFAULT 0,
  report_count    INT NOT NULL DEFAULT 0,
  warning_count   INT NOT NULL DEFAULT 0,
  error_message   TEXT NULL,
  engine_provider TEXT NULL,
  engine_model    TEXT NULL,
  prompt_version  TEXT NULL,
  schema_version  TEXT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pipeline_run_key (run_key),
  KEY idx_pipeline_runs_date_slot (run_date DESC, slot DESC),
  CONSTRAINT chk_pipeline_slot   CHECK (slot IN ('06:00','16:00')),
  CONSTRAINT chk_pipeline_status CHECK (status IN
    ('started','validating','review','approved','published','failed','no_change'))
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ editions
CREATE TABLE IF NOT EXISTS editions (
  id            CHAR(36) NOT NULL DEFAULT (UUID()),
  edition_date  DATE     NOT NULL,
  slot          VARCHAR(8) NOT NULL,
  name          TEXT     NOT NULL,
  status        VARCHAR(16) NOT NULL DEFAULT 'published',
  published_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_demo       TINYINT(1) NOT NULL DEFAULT 1,   -- NOTE: default true; set 0 for real rows
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_edition_date_slot (edition_date, slot),
  KEY idx_editions_date_slot (edition_date DESC, slot DESC),
  CONSTRAINT chk_edition_slot CHECK (slot IN ('06:00','16:00'))
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ sources
CREATE TABLE IF NOT EXISTS sources (
  id               CHAR(36) NOT NULL DEFAULT (UUID()),
  code             VARCHAR(128) NOT NULL,
  name             TEXT     NOT NULL,
  owner            TEXT     NULL,
  url              TEXT     NULL,
  reliability      TEXT     NULL,
  is_primary       TINYINT(1) NOT NULL DEFAULT 0,
  is_demo          TINYINT(1) NOT NULL DEFAULT 1,  -- set 0 for real rows
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  source_type      TEXT     NULL,
  published_at     DATETIME NULL,
  retrieved_at     DATETIME NULL,
  access_note      TEXT     NULL,
  licence_note     TEXT     NULL,
  last_verified_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sources_code (code)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ analysis methods
CREATE TABLE IF NOT EXISTS analysis_methods (
  id              CHAR(36) NOT NULL DEFAULT (UUID()),
  code            VARCHAR(128) NOT NULL,
  name_th         TEXT     NOT NULL,
  academic_method TEXT     NOT NULL,
  algorithm_name  TEXT     NULL,
  purpose         TEXT     NULL,
  assumptions     TEXT     NULL,
  limitations     TEXT     NULL,
  reference_url   TEXT     NULL,
  version         VARCHAR(32) NOT NULL DEFAULT '1.0',
  is_public       TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_methods_code (code)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ reports
CREATE TABLE IF NOT EXISTS reports (
  id               CHAR(36) NOT NULL DEFAULT (UUID()),
  edition_id       CHAR(36) NOT NULL,
  sector_slug      VARCHAR(64) NOT NULL,
  kind             VARCHAR(16) NOT NULL DEFAULT 'story',
  headline         TEXT     NOT NULL,
  dek              TEXT     NOT NULL,
  status_level     VARCHAR(16) NOT NULL DEFAULT 'steady',
  key_figure       TEXT     NULL,
  key_figure_label TEXT     NULL,
  trend            TEXT     NULL,
  impact_teaser    TEXT     NULL,
  min_tier         VARCHAR(32) NOT NULL DEFAULT 'pulse',
  status           VARCHAR(16) NOT NULL DEFAULT 'published',
  as_of            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sort_order       INT      NOT NULL DEFAULT 0,
  is_demo          TINYINT(1) NOT NULL DEFAULT 1,   -- set 0 for real rows
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  pipeline_run_id  CHAR(36) NULL,
  review_status    VARCHAR(16) NULL,               -- set 'approved' to show publicly
  reviewed_at      DATETIME NULL,
  review_note      TEXT     NULL,
  generated_by     TEXT     NULL,
  PRIMARY KEY (id),
  KEY idx_reports_edition (edition_id),
  KEY idx_reports_pipeline_run (pipeline_run_id),
  KEY idx_reports_status_asof (status, as_of DESC),
  KEY idx_reports_review_status (review_status),
  CONSTRAINT fk_reports_edition FOREIGN KEY (edition_id)
    REFERENCES editions(id) ON DELETE CASCADE,
  CONSTRAINT fk_reports_sector FOREIGN KEY (sector_slug)
    REFERENCES sectors(slug),
  CONSTRAINT fk_reports_min_tier FOREIGN KEY (min_tier)
    REFERENCES subscription_tiers(id),
  CONSTRAINT fk_reports_pipeline_run FOREIGN KEY (pipeline_run_id)
    REFERENCES pipeline_runs(id) ON DELETE SET NULL,
  CONSTRAINT chk_reports_kind CHECK (kind IN ('lead','story','digest')),
  CONSTRAINT chk_reports_status_level CHECK (status_level IN ('good','steady','watch','urgent')),
  CONSTRAINT chk_reports_review_status CHECK (
    review_status IS NULL OR review_status IN ('pending','approved','rejected','needs_revision'))
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ report_versions
CREATE TABLE IF NOT EXISTS report_versions (
  id                CHAR(36) NOT NULL DEFAULT (UUID()),
  report_id         CHAR(36) NOT NULL,
  version           INT      NOT NULL DEFAULT 1,
  claim_type        VARCHAR(16) NOT NULL DEFAULT 'fact',
  body_what_changed TEXT     NOT NULL,
  body_evidence     TEXT     NOT NULL,
  body_affected     TEXT     NOT NULL,
  body_next         TEXT     NOT NULL,
  uncertainty       TEXT     NULL,
  method_note       TEXT     NULL,
  word_count        INT      NOT NULL DEFAULT 0,
  read_minutes      INT      NOT NULL DEFAULT 1,
  version_status    VARCHAR(16) NOT NULL DEFAULT 'current',
  correction_note   TEXT     NULL,
  is_current        TINYINT(1) NOT NULL DEFAULT 1,
  published_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  retrieved_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  method_id         CHAR(36) NULL,
  engine_provider   TEXT     NULL,
  engine_model      TEXT     NULL,
  prompt_version    TEXT     NULL,
  schema_version    TEXT     NULL,
  validation_status TEXT     NULL,
  confidence_note   TEXT     NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_report_version (report_id, version),
  KEY idx_report_versions_report (report_id, version DESC),
  CONSTRAINT fk_versions_report FOREIGN KEY (report_id)
    REFERENCES reports(id) ON DELETE CASCADE,
  CONSTRAINT fk_versions_method FOREIGN KEY (method_id)
    REFERENCES analysis_methods(id) ON DELETE SET NULL,
  CONSTRAINT chk_versions_claim_type CHECK (
    claim_type IN ('fact','estimate','inference','recommendation')),
  CONSTRAINT chk_versions_status CHECK (
    version_status IN ('current','superseded','corrected'))
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ report_sources (M:N)
CREATE TABLE IF NOT EXISTS report_sources (
  report_version_id CHAR(36) NOT NULL,
  source_id         CHAR(36) NOT NULL,
  note              TEXT     NULL,
  PRIMARY KEY (report_version_id, source_id),
  CONSTRAINT fk_rs_version FOREIGN KEY (report_version_id)
    REFERENCES report_versions(id) ON DELETE CASCADE,
  CONSTRAINT fk_rs_source FOREIGN KEY (source_id)
    REFERENCES sources(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ report_assets
CREATE TABLE IF NOT EXISTS report_assets (
  id          CHAR(36) NOT NULL DEFAULT (UUID()),
  report_id   CHAR(36) NOT NULL,
  bucket_id   VARCHAR(64) NOT NULL DEFAULT 'report-assets',
  object_path TEXT     NOT NULL,
  caption     TEXT     NULL,
  min_tier    VARCHAR(32) NOT NULL DEFAULT 'insight',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_report_assets_report (report_id),
  CONSTRAINT fk_assets_report FOREIGN KEY (report_id)
    REFERENCES reports(id) ON DELETE CASCADE,
  CONSTRAINT fk_assets_min_tier FOREIGN KEY (min_tier)
    REFERENCES subscription_tiers(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ corrections
CREATE TABLE IF NOT EXISTS corrections (
  id           CHAR(36) NOT NULL DEFAULT (UUID()),
  report_id    CHAR(36) NOT NULL,
  from_version INT      NOT NULL,
  to_version   INT      NOT NULL,
  reason       TEXT     NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_corrections_report (report_id),
  CONSTRAINT fk_corrections_report FOREIGN KEY (report_id)
    REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ districts
CREATE TABLE IF NOT EXISTS districts (
  id                    CHAR(36) NOT NULL DEFAULT (UUID()),
  slug                  VARCHAR(96) NOT NULL,
  official_code         VARCHAR(32) NULL,
  name_th               TEXT     NOT NULL,
  name_en               TEXT     NULL,
  sort_order            INT      NOT NULL DEFAULT 0,
  province_code         VARCHAR(8) NOT NULL DEFAULT '30',
  boundary_geojson      JSON     NULL,
  centroid_geojson      JSON     NULL,
  boundary_status       VARCHAR(16) NOT NULL DEFAULT 'pending',
  boundary_source_url   TEXT     NULL,
  boundary_source_owner TEXT     NULL,
  boundary_verified_at  DATETIME NULL,
  is_active             TINYINT(1) NOT NULL DEFAULT 1,
  created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_districts_slug (slug),
  UNIQUE KEY uq_districts_official_code (official_code),
  KEY districts_active_sort_idx (is_active, sort_order),
  CONSTRAINT chk_districts_boundary_status CHECK (
    boundary_status IN ('pending','verified','retired'))
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ indicators
CREATE TABLE IF NOT EXISTS indicators (
  id                  CHAR(36) NOT NULL DEFAULT (UUID()),
  code                VARCHAR(128) NOT NULL,
  name_th             TEXT     NOT NULL,
  short_name_th       TEXT     NULL,
  description_th      TEXT     NULL,
  sector_slug         VARCHAR(64) NULL,
  unit                TEXT     NOT NULL,
  value_type          VARCHAR(16) NOT NULL DEFAULT 'absolute',
  aggregation_method  VARCHAR(32) NOT NULL DEFAULT 'sum',
  polarity            VARCHAR(24) NOT NULL DEFAULT 'neutral',
  normalization_basis TEXT     NULL,
  preferred_visual    VARCHAR(16) NOT NULL DEFAULT 'kpi',
  threshold_spec      JSON     NOT NULL,
  source_owner        TEXT     NULL,
  source_url          TEXT     NULL,
  is_active           TINYINT(1) NOT NULL DEFAULT 1,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_indicators_code (code),
  KEY indicators_sector_idx (sector_slug, is_active),
  CONSTRAINT fk_indicators_sector FOREIGN KEY (sector_slug)
    REFERENCES sectors(slug) ON DELETE SET NULL,
  CONSTRAINT chk_indicators_value_type CHECK (
    value_type IN ('absolute','rate','index','percent','ratio','count')),
  CONSTRAINT chk_indicators_polarity CHECK (
    polarity IN ('higher_is_better','lower_is_better','neutral')),
  CONSTRAINT chk_indicators_visual CHECK (
    preferred_visual IN ('kpi','bullet','line','bar','map'))
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ indicator_observations
CREATE TABLE IF NOT EXISTS indicator_observations (
  id               CHAR(36) NOT NULL DEFAULT (UUID()),
  observation_key  VARCHAR(191) NOT NULL,
  indicator_id     CHAR(36) NOT NULL,
  district_id      CHAR(36) NULL,
  period_start     DATE     NOT NULL,
  period_end       DATE     NOT NULL,
  as_of            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  value            DECIMAL(20,6) NULL,
  comparison_value DECIMAL(20,6) NULL,
  target_value     DECIMAL(20,6) NULL,
  lower_bound      DECIMAL(20,6) NULL,
  upper_bound      DECIMAL(20,6) NULL,
  claim_type       VARCHAR(24) NOT NULL DEFAULT 'fact',
  status_level     VARCHAR(16) NOT NULL DEFAULT 'steady',
  source_id        CHAR(36) NULL,
  report_id        CHAR(36) NULL,
  quality_status   VARCHAR(16) NOT NULL DEFAULT 'staging',  -- set 'verified' to show publicly
  quality_note     TEXT     NULL,
  retrieved_at     DATETIME NULL,
  provenance       JSON     NOT NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_observation_key (observation_key),
  KEY observations_district_idx (district_id),
  KEY observations_indicator_period_idx (indicator_id, period_start DESC),
  KEY observations_quality_idx (quality_status),
  KEY observations_report_idx (report_id),
  CONSTRAINT fk_obs_indicator FOREIGN KEY (indicator_id)
    REFERENCES indicators(id) ON DELETE CASCADE,
  CONSTRAINT fk_obs_district FOREIGN KEY (district_id)
    REFERENCES districts(id) ON DELETE SET NULL,
  CONSTRAINT fk_obs_source FOREIGN KEY (source_id)
    REFERENCES sources(id) ON DELETE SET NULL,
  CONSTRAINT fk_obs_report FOREIGN KEY (report_id)
    REFERENCES reports(id) ON DELETE SET NULL,
  CONSTRAINT chk_obs_period CHECK (period_end >= period_start),
  CONSTRAINT chk_obs_bounds CHECK (
    lower_bound IS NULL OR upper_bound IS NULL OR upper_bound >= lower_bound),
  CONSTRAINT chk_obs_claim_type CHECK (
    claim_type IN ('fact','calculated','early_signal','estimate','ai_recommendation')),
  CONSTRAINT chk_obs_status_level CHECK (
    status_level IN ('good','steady','watch','urgent','unknown')),
  CONSTRAINT chk_obs_quality CHECK (
    quality_status IN ('staging','verified','rejected')),
  CONSTRAINT chk_obs_verified_value CHECK (
    quality_status <> 'verified' OR value IS NOT NULL)
) ENGINE=InnoDB;

-- ------------------------------------------------------------------ audit_events (admin/ops)
CREATE TABLE IF NOT EXISTS audit_events (
  id          CHAR(36) NOT NULL DEFAULT (UUID()),
  actor_id    CHAR(36) NULL,
  action      TEXT     NOT NULL,
  entity_type TEXT     NOT NULL,
  entity_id   TEXT     NULL,
  metadata    JSON     NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_events_created (created_at DESC)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- NOTE: user/auth tables (profiles, user_roles, user_entitlements, user_preferences)
-- are intentionally omitted — Open Pilot is public read-only and needs no auth here.
-- Add them later if per-user login/admin is reintroduced.
