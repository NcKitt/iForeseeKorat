-- Stable per-edition key for each report so a re-POST of the same edition
-- updates reports in place (same id = shared links keep working) and keeps a
-- real version history instead of delete-and-recreate.
--
-- report_key: sent by Codex (recommended) or derived by the API as
--   'auto:<sector_slug>:<first 12 hex of SHA1(trimmed headline)>'.
-- Existing rows are backfilled with that same derived key so a re-POST of an
-- edition ingested before this migration still matches its reports.

ALTER TABLE reports
  ADD COLUMN report_key VARCHAR(96) NULL AFTER edition_id,
  ADD UNIQUE KEY uq_reports_edition_key (edition_id, report_key);

UPDATE reports
   SET report_key = CONCAT('auto:', sector_slug, ':', LEFT(SHA1(TRIM(headline)), 12))
 WHERE report_key IS NULL AND generated_by = 'codex';
