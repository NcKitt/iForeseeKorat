-- Phase 3 hardening: make public read conditional on Open Pilot and forbid verified-null values.

DROP POLICY IF EXISTS open_pilot_read_districts ON public.districts;
CREATE POLICY open_pilot_read_districts
  ON public.districts FOR SELECT TO anon, authenticated
  USING (public.is_open_pilot() AND is_active = true);

DROP POLICY IF EXISTS open_pilot_read_indicators ON public.indicators;
CREATE POLICY open_pilot_read_indicators
  ON public.indicators FOR SELECT TO anon, authenticated
  USING (public.is_open_pilot() AND is_active = true);

DROP POLICY IF EXISTS open_pilot_read_verified_observations ON public.indicator_observations;
CREATE POLICY open_pilot_read_verified_observations
  ON public.indicator_observations FOR SELECT TO anon, authenticated
  USING (
    public.is_open_pilot()
    AND quality_status = 'verified'
    AND (report_id IS NULL OR public.can_read_report(report_id))
  );

ALTER TABLE public.indicator_observations
  DROP CONSTRAINT IF EXISTS indicator_observations_verified_requires_value;
ALTER TABLE public.indicator_observations
  ADD CONSTRAINT indicator_observations_verified_requires_value
  CHECK (quality_status <> 'verified' OR value IS NOT NULL);