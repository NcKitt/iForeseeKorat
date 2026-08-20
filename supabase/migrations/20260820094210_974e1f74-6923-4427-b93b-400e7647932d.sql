CREATE OR REPLACE FUNCTION public.get_public_latest_pipeline_status()
RETURNS TABLE (
  run_date date,
  slot text,
  status text,
  finished_at timestamptz,
  warning_count integer,
  report_count integer,
  source_count integer,
  engine_provider text,
  engine_model text,
  prompt_version text,
  schema_version text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pr.run_date, pr.slot, pr.status, pr.finished_at, pr.warning_count,
         pr.report_count, pr.source_count, pr.engine_provider, pr.engine_model,
         pr.prompt_version, pr.schema_version
  FROM public.pipeline_runs pr
  ORDER BY COALESCE(pr.finished_at, pr.started_at) DESC
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION public.get_public_latest_pipeline_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_latest_pipeline_status() TO anon, authenticated, service_role;