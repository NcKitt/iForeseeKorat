-- ===== enums =====
do $$ begin
  create type public.app_role as enum ('system_admin');
exception when duplicate_object then null; end $$;

-- ===== shared trigger fn =====
create or replace function public.update_updated_at_column()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

-- ===== reference =====
create table if not exists public.subscription_tiers (
  id text primary key,
  name text not null,
  rank integer not null,
  description text,
  created_at timestamptz not null default now()
);
grant select on public.subscription_tiers to anon, authenticated;
grant all on public.subscription_tiers to service_role;
alter table public.subscription_tiers enable row level security;
drop policy if exists "tiers readable by everyone" on public.subscription_tiers;
create policy "tiers readable by everyone" on public.subscription_tiers for select using (true);

create table if not exists public.sectors (
  slug text primary key,
  name text not null,
  short_name text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.sectors to anon, authenticated;
grant all on public.sectors to service_role;
alter table public.sectors enable row level security;
drop policy if exists "sectors readable by everyone" on public.sectors;
create policy "sectors readable by everyone" on public.sectors for select using (true);

-- ===== users =====
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  is_staging boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table if not exists public.user_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  tier_id text not null default 'pulse' references public.subscription_tiers(id),
  status text not null default 'active',
  is_staging boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.user_entitlements to authenticated;
grant all on public.user_entitlements to service_role;
alter table public.user_entitlements enable row level security;

-- ===== security definer helpers =====
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.current_tier_rank()
returns integer language sql stable security definer set search_path = public as $$
  select coalesce((
    select t.rank from public.user_entitlements e
    join public.subscription_tiers t on t.id = e.tier_id
    where e.user_id = auth.uid() and e.status = 'active'
      and (e.ends_at is null or e.ends_at > now())
    limit 1
  ), 0)
$$;

-- policies for user tables
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'system_admin'));
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "own roles read" on public.user_roles;
create policy "own roles read" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'system_admin'));

drop policy if exists "own entitlement read" on public.user_entitlements;
create policy "own entitlement read" on public.user_entitlements for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'system_admin'));

-- new user bootstrap
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  insert into public.user_entitlements (user_id, tier_id)
  values (new.id, 'pulse')
  on conflict (user_id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ===== content =====
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  owner text,
  url text,
  reliability text,
  is_primary boolean not null default false,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.sources to authenticated;
grant all on public.sources to service_role;
alter table public.sources enable row level security;

create table if not exists public.editions (
  id uuid primary key default gen_random_uuid(),
  edition_date date not null,
  slot text not null check (slot in ('06:00','16:00')),
  name text not null,
  status text not null default 'published',
  published_at timestamptz not null default now(),
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (edition_date, slot)
);
grant select on public.editions to authenticated;
grant all on public.editions to service_role;
alter table public.editions enable row level security;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  sector_slug text not null references public.sectors(slug),
  kind text not null default 'story' check (kind in ('lead','story','digest')),
  headline text not null,
  dek text not null,
  status_level text not null default 'steady' check (status_level in ('good','steady','watch','urgent')),
  key_figure text,
  key_figure_label text,
  trend text,
  impact_teaser text,
  min_tier text not null default 'pulse' references public.subscription_tiers(id),
  status text not null default 'published',
  as_of timestamptz not null default now(),
  sort_order integer not null default 0,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.reports to authenticated;
grant all on public.reports to service_role;
alter table public.reports enable row level security;

create table if not exists public.report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  version integer not null default 1,
  claim_type text not null default 'fact' check (claim_type in ('fact','estimate','inference','recommendation')),
  body_what_changed text not null,
  body_evidence text not null,
  body_affected text not null,
  body_next text not null,
  uncertainty text,
  method_note text,
  word_count integer not null default 0,
  read_minutes integer not null default 1,
  version_status text not null default 'current' check (version_status in ('current','superseded','corrected')),
  correction_note text,
  is_current boolean not null default true,
  published_at timestamptz not null default now(),
  retrieved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (report_id, version)
);
grant select on public.report_versions to authenticated;
grant all on public.report_versions to service_role;
alter table public.report_versions enable row level security;

create table if not exists public.report_sources (
  report_version_id uuid not null references public.report_versions(id) on delete cascade,
  source_id uuid not null references public.sources(id) on delete cascade,
  note text,
  primary key (report_version_id, source_id)
);
grant select on public.report_sources to authenticated;
grant all on public.report_sources to service_role;
alter table public.report_sources enable row level security;

create table if not exists public.corrections (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  from_version integer not null,
  to_version integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);
grant select on public.corrections to authenticated;
grant all on public.corrections to service_role;
alter table public.corrections enable row level security;

create table if not exists public.report_assets (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  bucket_id text not null default 'report-assets',
  object_path text not null,
  caption text,
  min_tier text not null default 'insight' references public.subscription_tiers(id),
  created_at timestamptz not null default now()
);
grant select on public.report_assets to authenticated;
grant all on public.report_assets to service_role;
alter table public.report_assets enable row level security;

-- content read policies
create or replace function public.can_read_report(_report_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.reports r
    join public.subscription_tiers t on t.id = r.min_tier
    where r.id = _report_id
      and r.status = 'published'
      and (public.current_tier_rank() >= t.rank or public.has_role(auth.uid(), 'system_admin'))
  )
$$;

drop policy if exists "sources readable" on public.sources;
create policy "sources readable" on public.sources for select to authenticated using (true);
drop policy if exists "editions readable" on public.editions;
create policy "editions readable" on public.editions for select to authenticated using (status = 'published' or public.has_role(auth.uid(), 'system_admin'));
drop policy if exists "report teasers readable" on public.reports;
create policy "report teasers readable" on public.reports for select to authenticated using (status = 'published' or public.has_role(auth.uid(), 'system_admin'));
drop policy if exists "report bodies gated by tier" on public.report_versions;
create policy "report bodies gated by tier" on public.report_versions for select to authenticated using (public.can_read_report(report_id));
drop policy if exists "report sources gated" on public.report_sources;
create policy "report sources gated" on public.report_sources for select to authenticated using (
  exists (select 1 from public.report_versions v where v.id = report_version_id and public.can_read_report(v.report_id))
);
drop policy if exists "corrections gated" on public.corrections;
create policy "corrections gated" on public.corrections for select to authenticated using (public.can_read_report(report_id));
drop policy if exists "assets gated" on public.report_assets;
create policy "assets gated" on public.report_assets for select to authenticated using (public.can_read_report(report_id));

-- admin write policies
drop policy if exists "admin manage sources" on public.sources;
create policy "admin manage sources" on public.sources for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage editions" on public.editions;
create policy "admin manage editions" on public.editions for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage reports" on public.reports;
create policy "admin manage reports" on public.reports for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage versions" on public.report_versions;
create policy "admin manage versions" on public.report_versions for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage report sources" on public.report_sources;
create policy "admin manage report sources" on public.report_sources for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage corrections" on public.corrections;
create policy "admin manage corrections" on public.corrections for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage assets" on public.report_assets;
create policy "admin manage assets" on public.report_assets for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));
drop policy if exists "admin manage entitlements" on public.user_entitlements;
create policy "admin manage entitlements" on public.user_entitlements for all to authenticated using (public.has_role(auth.uid(),'system_admin')) with check (public.has_role(auth.uid(),'system_admin'));

-- updated_at triggers
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.update_updated_at_column();
drop trigger if exists trg_entitlements_updated on public.user_entitlements;
create trigger trg_entitlements_updated before update on public.user_entitlements for each row execute function public.update_updated_at_column();
drop trigger if exists trg_reports_updated on public.reports;
create trigger trg_reports_updated before update on public.reports for each row execute function public.update_updated_at_column();

-- ===== seed (DEMO only) =====
insert into public.subscription_tiers (id, name, rank, description) values
  ('pulse','Pulse',1,'สมาชิกฟรี: สัญญาณสำคัญ 3 อันดับและตัวชี้วัดที่คัดเลือก'),
  ('insight','Insight',2,'ครบทุกสาขา การเปรียบเทียบ ผลกระทบ และการเฝ้าระวัง 7–30 วัน'),
  ('strategy','Strategy',3,'ทุกสิทธิ์ของ Insight พร้อมแนวโน้ม 7/30/90 วัน ฉากทัศน์ และข้อเสนอเชิงกลยุทธ์')
on conflict (id) do update set name = excluded.name, rank = excluded.rank, description = excluded.description;

insert into public.sectors (slug, name, sort_order) values
  ('macro-economy','เศรษฐกิจมหภาคและกำลังซื้อ',1),
  ('agriculture','เกษตร ปศุสัตว์ และแปรรูปเกษตร',2),
  ('industry','อุตสาหกรรมและการผลิต',3),
  ('trade-sme','ค้าส่ง ค้าปลีก SMEs และวิสาหกิจชุมชน',4),
  ('tourism','ท่องเที่ยว กีฬา และอีเวนต์',5),
  ('logistics','คมนาคม โลจิสติกส์ และโครงสร้างพื้นฐาน',6),
  ('property','อสังหาริมทรัพย์และก่อสร้าง',7),
  ('employment','การจ้างงาน รายได้ และทักษะ',8),
  ('education','การศึกษา Learning City และทุนมนุษย์',9),
  ('health-society','สุขภาพ สังคม และคุณภาพชีวิต',10),
  ('environment','สิ่งแวดล้อม น้ำ ภัยพิบัติ และเศรษฐกิจหมุนเวียน',11),
  ('public-budget','งบประมาณภาครัฐ การลงทุน และโครงการ',12),
  ('sentiment','ความเชื่อมั่นภาคธุรกิจและประชาชน',13),
  ('national-transmission','การส่งผ่านระดับประเทศและภูมิภาคสู่โคราช',14)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

insert into public.sources (code, name, owner, url, reliability, is_primary, is_demo) values
  ('DEMO-SRC-001','ชุดข้อมูลสาธิต: ทะเบียนตัวชี้วัดจังหวัด (DEMO)','แหล่งข้อมูลจำลองเพื่อสาธิต', null,'สาธิต', true, true),
  ('DEMO-SRC-002','ชุดข้อมูลสาธิต: สถิติการท่องเที่ยว (DEMO)','แหล่งข้อมูลจำลองเพื่อสาธิต', null,'สาธิต', true, true),
  ('DEMO-SRC-003','ชุดข้อมูลสาธิต: ข้อมูลน้ำและภูมิอากาศ (DEMO)','แหล่งข้อมูลจำลองเพื่อสาธิต', null,'สาธิต', true, true),
  ('DEMO-SRC-004','ชุดข้อมูลสาธิต: การจ้างงานและค่าจ้าง (DEMO)','แหล่งข้อมูลจำลองเพื่อสาธิต', null,'สาธิต', false, true),
  ('DEMO-SRC-005','ชุดข้อมูลสาธิต: การลงทุนและงบประมาณ (DEMO)','แหล่งข้อมูลจำลองเพื่อสาธิต', null,'สาธิต', false, true)
on conflict (code) do nothing;

insert into public.editions (edition_date, slot, name, published_at) values
  (current_date, '06:00', 'สรุปผู้บริหารภาคเช้า (DEMO)', (current_date::timestamptz + interval '6 hour')),
  (current_date, '16:00', 'สถานการณ์และการเฝ้าระวังภาคบ่าย (DEMO)', (current_date::timestamptz + interval '16 hour'))
on conflict (edition_date, slot) do nothing;