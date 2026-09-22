-- ============================================================================
-- iForesee KORAT — user feedback table (public comment box)
-- Stored only; read later via SQL. No admin UI.
-- ============================================================================
USE iforesee_korat;

CREATE TABLE IF NOT EXISTS feedback (
  id            CHAR(36)     NOT NULL DEFAULT (UUID()),
  message       MEDIUMTEXT   NOT NULL,
  page          VARCHAR(255) NULL,          -- route/path the box was submitted from
  audience_role VARCHAR(64)  NULL,          -- selected perspective at submit time (if any)
  context       JSON         NULL,          -- interests/scope snapshot, etc.
  contact       VARCHAR(255) NULL,          -- optional email/line the user leaves
  user_agent    VARCHAR(512) NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_feedback_created (created_at DESC)
) ENGINE=InnoDB;

-- Read later, e.g.:
--   SELECT created_at, page, audience_role, LEFT(message,200) AS msg
--   FROM iforesee_korat.feedback ORDER BY created_at DESC LIMIT 50;
