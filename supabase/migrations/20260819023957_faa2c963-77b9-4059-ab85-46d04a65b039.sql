-- ============================================================================
-- iForesee KORAT — Open Pilot public read access
-- Records, in source control, the database state already active in production.
-- Idempotent and additive: no existing member/admin policy or table is dropped.
--
-- ROLLBACK (no schema change, no data loss):
--   1) UPDATE public.app_settings SET value = 'false'::jsonb, updated_at = now()
--        WHERE key = 'open_pilot';
--   2) Set OPEN_PILOT = false in src/lib/open-pilot.ts (frontend).
--   Every "open pilot ..." policy below is predicated on is_open_pilot(), so it
--   stops granting access immediately. Accounts, profiles, entitlements, roles
--   and published content remain intact; tier-based member policies are
--   untouched and resume being the only read path.
-- ============================================================================

-- 1. Application settings key/value store -----------------------------------
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Data API grants: anonymous readers never touch this table directly; the flag
-- is read through the SECURITY DEFINER function below.
GRANT ALL ON public.app_settings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_settings TO authenticated;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin manage app settings" ON public.app_settings;
CREATE POLICY "admin manage app settings"
  ON public.app_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

-- 2. Open Pilot flag ---------------------------------------------------------
INSERT INTO public.app_settings (key, value)
VALUES ('open_pilot', 'true'::jsonb)
ON CONFLICT (key) DO UPDATE
  SET value = EXCLUDED.value, updated_at = now();

-- 3. Flag reader (SECURITY DEFINER so RLS on app_settings is bypassed) -------
CREATE OR REPLACE FUNCTION public.is_open_pilot()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT (value #>> '{}')::boolean FROM public.app_settings WHERE key = 'open_pilot'),
    false
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_open_pilot() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_open_pilot() TO anon, authenticated;

-- 4. Report readability gate -------------------------------------------------
-- Readable only when published, approved and non-demo, and the caller is in the
-- Open Pilot, holds a sufficient tier, or is a system admin.
CREATE OR REPLACE FUNCTION public.can_read_report(_report_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.reports r
    JOIN public.subscription_tiers t ON t.id = r.min_tier
    WHERE r.id = _report_id
      AND r.status = 'published'
      AND r.review_status = 'approved'
      AND r.is_demo = false
      AND (
        public.is_open_pilot()
        OR public.current_tier_rank() >= t.rank
        OR public.has_role(auth.uid(), 'system_admin')
      )
  )
$$;

REVOKE EXECUTE ON FUNCTION public.can_read_report(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_report(uuid) TO anon, authenticated;

-- 5. Open Pilot read-only policies (no anonymous write policies) -------------
DROP POLICY IF EXISTS "open pilot editions read" ON public.editions;
CREATE POLICY "open pilot editions read"
  ON public.editions FOR SELECT
  TO public
  USING (public.is_open_pilot() AND status = 'published' AND is_demo = false);

DROP POLICY IF EXISTS "open pilot reports read" ON public.reports;
CREATE POLICY "open pilot reports read"
  ON public.reports FOR SELECT
  TO public
  USING (
    public.is_open_pilot()
    AND status = 'published'
    AND review_status = 'approved'
    AND is_demo = false
  );

DROP POLICY IF EXISTS "open pilot report versions read" ON public.report_versions;
CREATE POLICY "open pilot report versions read"
  ON public.report_versions FOR SELECT
  TO public
  USING (public.is_open_pilot() AND public.can_read_report(report_id));

DROP POLICY IF EXISTS "open pilot report sources read" ON public.report_sources;
CREATE POLICY "open pilot report sources read"
  ON public.report_sources FOR SELECT
  TO public
  USING (
    public.is_open_pilot()
    AND EXISTS (
      SELECT 1 FROM public.report_versions v
      WHERE v.id = report_sources.report_version_id
        AND public.can_read_report(v.report_id)
    )
  );

DROP POLICY IF EXISTS "open pilot sources read" ON public.sources;
CREATE POLICY "open pilot sources read"
  ON public.sources FOR SELECT
  TO public
  USING (public.is_open_pilot() AND is_demo = false);

DROP POLICY IF EXISTS "open pilot methods read" ON public.analysis_methods;
CREATE POLICY "open pilot methods read"
  ON public.analysis_methods FOR SELECT
  TO public
  USING (
    public.is_open_pilot()
    AND (
      is_public
      OR EXISTS (
        SELECT 1 FROM public.report_versions v
        WHERE v.method_id = analysis_methods.id
          AND public.can_read_report(v.report_id)
      )
    )
  );

DROP POLICY IF EXISTS "open pilot corrections read" ON public.corrections;
CREATE POLICY "open pilot corrections read"
  ON public.corrections FOR SELECT
  TO public
  USING (public.is_open_pilot() AND public.can_read_report(report_id));

DROP POLICY IF EXISTS "open pilot report assets read" ON public.report_assets;
CREATE POLICY "open pilot report assets read"
  ON public.report_assets FOR SELECT
  TO public
  USING (public.is_open_pilot() AND public.can_read_report(report_id));
