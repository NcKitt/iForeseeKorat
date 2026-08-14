-- =========================================================
-- iForesee KORAT — Pilot readiness (additive, idempotent)
-- =========================================================

-- 1) pipeline_runs -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pipeline_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_key text NOT NULL UNIQUE,
  run_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Bangkok')::date,
  slot text NOT NULL,
  status text NOT NULL DEFAULT 'started',
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  source_count integer NOT NULL DEFAULT 0,
  report_count integer NOT NULL DEFAULT 0,
  warning_count integer NOT NULL DEFAULT 0,
  error_message text,
  engine_provider text,
  engine_model text,
  prompt_version text,
  schema_version text,
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE public.pipeline_runs
    ADD CONSTRAINT pipeline_runs_slot_check CHECK (slot IN ('06:00','16:00'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.pipeline_runs
    ADD CONSTRAINT pipeline_runs_status_check
    CHECK (status IN ('started','validating','review','approved','published','failed','no_change'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pipeline_runs TO authenticated;
GRANT ALL ON public.pipeline_runs TO service_role;
ALTER TABLE public.pipeline_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin manage pipeline runs" ON public.pipeline_runs;
CREATE POLICY "admin manage pipeline runs" ON public.pipeline_runs
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

-- 2) analysis_methods --------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analysis_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name_th text NOT NULL,
  academic_method text NOT NULL,
  algorithm_name text,
  purpose text,
  assumptions text,
  limitations text,
  reference_url text,
  version text NOT NULL DEFAULT '1.0',
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.analysis_methods TO authenticated;
GRANT ALL ON public.analysis_methods TO service_role;
ALTER TABLE public.analysis_methods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin manage analysis methods" ON public.analysis_methods;
CREATE POLICY "admin manage analysis methods" ON public.analysis_methods
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

DROP TRIGGER IF EXISTS trg_analysis_methods_updated ON public.analysis_methods;
CREATE TRIGGER trg_analysis_methods_updated BEFORE UPDATE ON public.analysis_methods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3) audit_events ------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.audit_events TO authenticated;
GRANT ALL ON public.audit_events TO service_role;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin read audit events" ON public.audit_events;
CREATE POLICY "admin read audit events" ON public.audit_events
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'system_admin'));

DROP POLICY IF EXISTS "admin write audit events" ON public.audit_events;
CREATE POLICY "admin write audit events" ON public.audit_events
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'system_admin') AND actor_id = auth.uid());

-- 4) additive columns --------------------------------------------------
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS pipeline_run_id uuid REFERENCES public.pipeline_runs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_status text,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_note text,
  ADD COLUMN IF NOT EXISTS generated_by text;

DO $$ BEGIN
  ALTER TABLE public.reports
    ADD CONSTRAINT reports_review_status_check
    CHECK (review_status IS NULL OR review_status IN ('pending','approved','rejected','needs_revision'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.report_versions
  ADD COLUMN IF NOT EXISTS method_id uuid REFERENCES public.analysis_methods(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS engine_provider text,
  ADD COLUMN IF NOT EXISTS engine_model text,
  ADD COLUMN IF NOT EXISTS prompt_version text,
  ADD COLUMN IF NOT EXISTS schema_version text,
  ADD COLUMN IF NOT EXISTS validation_status text,
  ADD COLUMN IF NOT EXISTS confidence_note text;

ALTER TABLE public.sources
  ADD COLUMN IF NOT EXISTS source_type text,
  ADD COLUMN IF NOT EXISTS published_at timestamptz,
  ADD COLUMN IF NOT EXISTS retrieved_at timestamptz,
  ADD COLUMN IF NOT EXISTS access_note text,
  ADD COLUMN IF NOT EXISTS licence_note text,
  ADD COLUMN IF NOT EXISTS last_verified_at timestamptz;

-- analysis_methods read policy (needs report_versions.method_id to exist)
DROP POLICY IF EXISTS "methods readable when public or linked" ON public.analysis_methods;
CREATE POLICY "methods readable when public or linked" ON public.analysis_methods
  FOR SELECT TO authenticated
  USING (
    is_public
    OR public.has_role(auth.uid(), 'system_admin')
    OR EXISTS (
      SELECT 1 FROM public.report_versions v
      WHERE v.method_id = analysis_methods.id AND public.can_read_report(v.report_id)
    )
  );

-- 5) indexes -----------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_editions_date_slot ON public.editions (edition_date DESC, slot DESC);
CREATE INDEX IF NOT EXISTS idx_reports_edition ON public.reports (edition_id);
CREATE INDEX IF NOT EXISTS idx_reports_status_asof ON public.reports (status, as_of DESC);
CREATE INDEX IF NOT EXISTS idx_reports_review_status ON public.reports (review_status) WHERE review_status IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reports_pipeline_run ON public.reports (pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_date_slot ON public.pipeline_runs (run_date DESC, slot DESC);
CREATE INDEX IF NOT EXISTS idx_report_versions_report ON public.report_versions (report_id, version DESC);
CREATE INDEX IF NOT EXISTS idx_audit_events_created ON public.audit_events (created_at DESC);

-- 6) idempotent seed: 3 transparent method cards ------------------------
INSERT INTO public.analysis_methods
  (code, name_th, academic_method, algorithm_name, purpose, assumptions, limitations, reference_url, version)
VALUES
  ('MC-DESC-01',
   'การเปรียบเทียบเชิงพรรณนา (เทียบรอบก่อนหน้าและเทียบปีก่อน)',
   'Descriptive comparative statistics (period-over-period and year-over-year change)',
   'period_over_period_yoy_delta',
   'อธิบายว่าค่าตัวชี้วัดเปลี่ยนแปลงไปเท่าใดเมื่อเทียบกับรอบก่อนหน้าและช่วงเดียวกันของปีก่อน',
   'ข้อมูลต้นทางถูกวัดด้วยนิยามและหน่วยเดียวกันตลอดช่วงเวลา และช่วงเวลาที่นำมาเทียบกันมีความยาวเท่ากัน',
   'เป็นการอธิบายความเปลี่ยนแปลงเท่านั้น ไม่ใช่การพิสูจน์เหตุและผล อาจได้รับผลจากฤดูกาล การปรับปรุงข้อมูลย้อนหลัง และฐานเปรียบเทียบที่ผิดปกติ',
   'https://www.oecd.org/sdd/glossary.htm',
   '1.0'),
  ('MC-SIGNAL-01',
   'การให้คะแนนสัญญาณตามกติกาที่กำหนดไว้ล่วงหน้า',
   'Rule-based signal scoring with pre-registered thresholds',
   'threshold_rule_scoring',
   'จัดระดับสถานะ (ดีขึ้น / ทรงตัว / เฝ้าระวัง / เร่งด่วน) จากกติกาและเกณฑ์ที่ประกาศไว้ล่วงหน้า',
   'เกณฑ์ที่กำหนดสะท้อนความสำคัญเชิงนโยบายได้เหมาะสม และข้อมูลนำเข้าเป็นปัจจุบันเพียงพอ',
   'ผลลัพธ์ขึ้นกับเกณฑ์ที่เลือก ค่าที่อยู่ใกล้เส้นแบ่งอาจเปลี่ยนระดับได้ง่าย และไม่ได้บอกความรุนแรงของผลกระทบโดยตรง',
   'https://www.imf.org/en/Publications/WP',
   '1.0'),
  ('MC-SCEN-01',
   'การคาดการณ์เชิงฉากทัศน์ (ฐาน / ดีกว่าคาด / แย่กว่าคาด)',
   'Scenario-based forecasting with explicit baseline, upside and downside paths',
   'scenario_baseline_upside_downside',
   'แสดงเส้นทางที่เป็นไปได้ของตัวชี้วัดภายใต้ข้อสมมติที่ระบุชัดเจน พร้อมช่วงความไม่แน่นอน',
   'ความสัมพันธ์ในอดีตยังคงใช้ได้ในช่วงคาดการณ์ และข้อสมมติของแต่ละฉากทัศน์ถูกระบุอย่างโปร่งใส',
   'ไม่ใช่การรับประกันผลลัพธ์ เหตุการณ์ไม่คาดฝันหรือการเปลี่ยนนโยบายอาจทำให้ผลจริงอยู่นอกช่วงที่แสดง ยิ่งคาดการณ์ไกลยิ่งไม่แน่นอนมากขึ้น',
   'https://otexts.com/fpp3/',
   '1.0')
ON CONFLICT (code) DO NOTHING;
