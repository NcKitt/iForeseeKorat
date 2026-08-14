CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  audience_role text CHECK (audience_role IN ('provincial_executive','analyst','business','education_skills','public_media')),
  preferred_sectors text[] NOT NULL DEFAULT '{}'::text[],
  preferred_district text,
  reading_mode text CHECK (reading_mode IN ('quick','analysis','strategy')),
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_preferences_sectors_max3 CHECK (coalesce(array_length(preferred_sectors, 1), 0) <= 3)
);

GRANT SELECT, INSERT, UPDATE ON public.user_preferences TO authenticated;
GRANT ALL ON public.user_preferences TO service_role;

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own preferences read" ON public.user_preferences;
CREATE POLICY "own preferences read" ON public.user_preferences
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'system_admin'::app_role));

DROP POLICY IF EXISTS "own preferences insert" ON public.user_preferences;
CREATE POLICY "own preferences insert" ON public.user_preferences
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "own preferences update" ON public.user_preferences;
CREATE POLICY "own preferences update" ON public.user_preferences
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP TRIGGER IF EXISTS trg_user_preferences_updated ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();