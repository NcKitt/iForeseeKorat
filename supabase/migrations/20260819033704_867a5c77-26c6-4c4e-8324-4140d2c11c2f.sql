GRANT SELECT ON public.districts TO anon;
GRANT SELECT ON public.indicators TO anon;
GRANT SELECT ON public.indicator_observations TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.districts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.indicators TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.indicator_observations TO authenticated;
GRANT ALL ON public.districts TO service_role;
GRANT ALL ON public.indicators TO service_role;
GRANT ALL ON public.indicator_observations TO service_role;