create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  official_code text unique,
  name_th text not null,
  name_en text,
  sort_order integer not null default 0,
  province_code text not null default '30',
  boundary_geojson jsonb,
  centroid_geojson jsonb,
  boundary_status text not null default 'pending',
  boundary_source_url text,
  boundary_source_owner text,
  boundary_verified_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint districts_boundary_status_check
    check (boundary_status in ('pending', 'verified', 'retired'))
);

create index if not exists districts_active_sort_idx on public.districts (is_active, sort_order);

create table if not exists public.indicators (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_th text not null,
  short_name_th text,
  description_th text,
  sector_slug text references public.sectors (slug) on delete set null,
  unit text not null,
  value_type text not null default 'absolute',
  aggregation_method text not null default 'sum',
  polarity text not null default 'neutral',
  normalization_basis text,
  preferred_visual text not null default 'kpi',
  threshold_spec jsonb not null default '{}'::jsonb,
  source_owner text,
  source_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint indicators_value_type_check
    check (value_type in ('absolute', 'rate', 'index', 'percent', 'ratio', 'count')),
  constraint indicators_polarity_check
    check (polarity in ('higher_is_better', 'lower_is_better', 'neutral')),
  constraint indicators_preferred_visual_check
    check (preferred_visual in ('kpi', 'bullet', 'line', 'bar', 'map'))
);

create index if not exists indicators_sector_idx on public.indicators (sector_slug, is_active);

create table if not exists public.indicator_observations (
  id uuid primary key default gen_random_uuid(),
  observation_key text not null unique,
  indicator_id uuid not null references public.indicators (id) on delete cascade,
  district_id uuid references public.districts (id) on delete set null,
  period_start date not null,
  period_end date not null,
  as_of timestamptz not null default now(),
  value numeric,
  comparison_value numeric,
  target_value numeric,
  lower_bound numeric,
  upper_bound numeric,
  claim_type text not null default 'fact',
  status_level text not null default 'steady',
  source_id uuid references public.sources (id) on delete set null,
  report_id uuid references public.reports (id) on delete set null,
  quality_status text not null default 'staging',
  quality_note text,
  retrieved_at timestamptz,
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint observations_period_check check (period_end >= period_start),
  constraint observations_bounds_check
    check (lower_bound is null or upper_bound is null or upper_bound >= lower_bound),
  constraint observations_claim_type_check
    check (claim_type in ('fact', 'calculated', 'early_signal', 'estimate', 'ai_recommendation')),
  constraint observations_status_level_check
    check (status_level in ('good', 'steady', 'watch', 'urgent', 'unknown')),
  constraint observations_quality_status_check
    check (quality_status in ('staging', 'verified', 'rejected'))
);

create index if not exists observations_indicator_period_idx
  on public.indicator_observations (indicator_id, period_start desc);
create index if not exists observations_district_idx
  on public.indicator_observations (district_id);
create index if not exists observations_quality_idx
  on public.indicator_observations (quality_status);
create index if not exists observations_report_idx
  on public.indicator_observations (report_id);

drop trigger if exists districts_set_updated_at on public.districts;
create trigger districts_set_updated_at before update on public.districts
  for each row execute function public.update_updated_at_column();

drop trigger if exists indicators_set_updated_at on public.indicators;
create trigger indicators_set_updated_at before update on public.indicators
  for each row execute function public.update_updated_at_column();

drop trigger if exists indicator_observations_set_updated_at on public.indicator_observations;
create trigger indicator_observations_set_updated_at before update on public.indicator_observations
  for each row execute function public.update_updated_at_column();

grant select on public.districts to anon, authenticated;
grant select on public.indicators to anon, authenticated;
grant select on public.indicator_observations to anon, authenticated;
grant insert, update, delete on public.districts to authenticated;
grant insert, update, delete on public.indicators to authenticated;
grant insert, update, delete on public.indicator_observations to authenticated;
grant all on public.districts to service_role;
grant all on public.indicators to service_role;
grant all on public.indicator_observations to service_role;

alter table public.districts enable row level security;
alter table public.indicators enable row level security;
alter table public.indicator_observations enable row level security;

drop policy if exists "open_pilot_read_districts" on public.districts;
create policy "open_pilot_read_districts" on public.districts
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists "open_pilot_read_indicators" on public.indicators;
create policy "open_pilot_read_indicators" on public.indicators
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists "open_pilot_read_verified_observations" on public.indicator_observations;
create policy "open_pilot_read_verified_observations" on public.indicator_observations
  for select to anon, authenticated
  using (
    quality_status = 'verified'
    and (report_id is null or public.can_read_report(report_id))
  );

drop policy if exists "admin_manage_districts" on public.districts;
create policy "admin_manage_districts" on public.districts
  for all to authenticated
  using (public.has_role(auth.uid(), 'system_admin'))
  with check (public.has_role(auth.uid(), 'system_admin'));

drop policy if exists "admin_manage_indicators" on public.indicators;
create policy "admin_manage_indicators" on public.indicators
  for all to authenticated
  using (public.has_role(auth.uid(), 'system_admin'))
  with check (public.has_role(auth.uid(), 'system_admin'));

drop policy if exists "admin_manage_observations" on public.indicator_observations;
create policy "admin_manage_observations" on public.indicator_observations
  for all to authenticated
  using (public.has_role(auth.uid(), 'system_admin'))
  with check (public.has_role(auth.uid(), 'system_admin'));