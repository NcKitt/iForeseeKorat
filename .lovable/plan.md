# iForesee KORAT — Phase 0 Plan (planning only, no code changes)

เห็นวันนี้ เข้าใจผลกระทบ มองล่วงหน้าก่อนตัดสินใจ

## 1. Existing-project findings (verified)

- Stack: TanStack Start v1 + React 19 + Vite + Tailwind v4 (`src/styles.css`) + shadcn components in `src/components/ui` (48 components already present, incl. sidebar/table/tabs/chart). recharts, sonner, zod, react-hook-form installed.
- Routes present: `src/routes/__root.tsx`, `src/routes/index.tsx` only. No `_authenticated`, no `/admin`, no `api/` routes.
- The blank placeholder is already gone: `index.tsx` currently renders a Thai demo dashboard, with `src/components/foresee/charts.tsx` and mock data in `src/lib/foresee-data.ts`. These are the reuse base for Phase 1, not files to duplicate.
- Design tokens in `src/styles.css` were customised to a navy/blue/gold "government modern" palette; they must be retuned to the specified palette (navy #0B1F33, teal #0F766E, amber #D97706, risk #B91C1C, bg #F8FAFC, surface #FFFFFF, text #1E293B). IBM Plex Sans Thai is currently linked; switch to Noto Sans Thai.
- No `src/integrations/supabase/*` — database is not enabled. No secrets, no edge functions, no cron.
- Git history exists and is preserved; all work continues in this project.

## 2. Route map and component map

Routes (each file created once, no duplicates):

```text
/                         src/routes/index.tsx            public landing + tiers (rewrite in place)
/login                    src/routes/login.tsx
/_authenticated           src/routes/_authenticated/route.tsx      gate (Supabase-managed in P2)
/app                      src/routes/_authenticated/app/index.tsx  daily brief home
/app/sectors/$slug        src/routes/_authenticated/app/sectors.$slug.tsx   ONE template, 14 sectors
/app/reports/$reportId    src/routes/_authenticated/app/reports.$reportId.tsx
/app/forecast             src/routes/_authenticated/app/forecast.tsx
/app/calendar             src/routes/_authenticated/app/calendar.tsx
/app/archive              src/routes/_authenticated/app/archive.tsx
/app/sources              src/routes/_authenticated/app/sources.tsx
/app/methods              src/routes/_authenticated/app/methods.tsx
/app/account              src/routes/_authenticated/app/account.tsx
/admin, /admin/*          src/routes/_admin/... isolated layout, system_admin only
```

Reusable components under `src/components/foresee/` (extend the existing folder):
`AppShell` (sidebar + header + watermark slot), `SectorTemplate` (drives all 14 sectors from the `sectors` table), `SignalCard`, `IndicatorTile`, `EvidenceBadge` (confirmed fact / calculated / early signal / estimate / AI recommendation), `ClaimPopover` (lineage + source link + as-of dates), `MethodCard`, `ModelCard`, `ForecastChart` + `ScenarioChart` (evolve `charts.tsx`), `IntervalNote`, `TierGate` (renders upsell preview for locked content), `EditionStatusBar` (fresh / ไม่พบการเปลี่ยนแปลงที่มีนัยสำคัญ / ข้อมูลบางส่วนล่าช้า), `WatermarkOverlay`, `DisclaimerBlock`.

No sector-specific route or component is ever created; sector 1–14 all render through `SectorTemplate`.

## 3. Database and migration grouping

Migration groups (idempotent, additive; each table gets GRANTs then RLS then policies):

1. Identity & access: `profiles`, `subscription_tiers`, `user_entitlements`, `user_roles` (enum `app_role`: pulse, insight, strategy, system_admin) + `has_role()` security-definer, `registered_devices`, `access_events`, `security_incidents`.
2. Taxonomy & sources: `sectors` (14 rows seeded with slug/name_th/order), `sources`, `source_snapshots`, `ingestion_runs`, `pipeline_runs`.
3. Evidence: `claims`, `claim_sources`, `corrections`.
4. Method & model: `analysis_methods`, `models`, `model_runs`, `forecast_evaluations`.
5. Publishing: `reports`, `report_versions` (immutable), `report_sections`, `recommendations`, `review_queue`.
6. Audit & delivery: `download_events`, `audit_logs`.

Lineage chain enforced by FKs: source → source_snapshots → claims (+claim_sources) → model_runs/analysis_methods → report_sections/recommendations → report_versions. `report_versions` is append-only (no UPDATE/DELETE policy); a correction inserts a new version and a `corrections` row referencing the superseded one.

## 4. RLS, entitlements, storage, admin isolation

- Roles live only in `user_roles`; never on `profiles`. All checks go through `has_role()`; tier checks go through an entitlement helper reading `user_entitlements`.
- Every content table: RLS on, read policies keyed to the row's `min_tier` vs the caller's active entitlement. Customers have no INSERT/UPDATE/DELETE anywhere; writes are `service_role` (pipeline) or `system_admin` only.
- `anon` gets SELECT only on public marketing data (`subscription_tiers`, sector names) — nothing evidence-bearing.
- Storage: private buckets `report-exports`, `infographics`, `source-snapshots`. No public URLs; short-lived signed URLs minted server-side per user, logged in `download_events`.
- Admin isolation: separate `_admin` route subtree, its own layout and nav, gated in `beforeLoad` by `system_admin`, plus server-side re-check in every admin server function. Admin UI is never reachable from customer navigation.
- Enforcement is server-side; UI gating is presentation only.

## 5. Claim lineage, sources, Method/Model Cards, AI disclosure

- Every consequential statement is a `claims` row with stable `claim_id`, wording, claim type, geography, observation/as-of/publication/retrieval dates, reliability, primary flag, transformation, `method_id`, `model_run_id`, interval, limitations, review status.
- `/app/sources` lists the source registry with owner, direct URL, document ref, health and last retrieval. `/app/methods` lists Method Cards and Model Cards.
- UI rule: any number shown carries an `EvidenceBadge` and opens `ClaimPopover`. Regional/national proxies are labelled as such and never rendered as Korat values.
- AI disclosure block on every AI-assisted section: provider, model ID, prompt/schema version, retrieved claim IDs, parameters, generation time, validation and reviewer. No confidence percentages unless produced by a validated model. No causal language without a valid design.

## 6. Pipeline, idempotency, scheduling

- Stages: run lock → source health → ingest → snapshot+hash → normalize → dedupe → validate (geography/freshness/units/contradictions) → deterministic analysis → structured OpenAI Responses generation → evidence verification → risk gate → immutable publish → status → logs.
- Idempotency key: `local_date + scheduled_slot + pipeline_version`, unique in `pipeline_runs`; retries resume the same run and never create a second report.
- Single cron job, stable name `iforesee-korat-refresh-2x`, UTC `0 9,23 * * *` = 06:00 / 16:00 Asia/Bangkok. Weekly brief, monthly foresight, and the 1080x1920 weekly infographic are separate stable jobs on the same registry — never duplicated per phase.
- No-change editions publish "ไม่พบการเปลี่ยนแปลงที่มีนัยสำคัญ"; late data publishes "ข้อมูลบางส่วนล่าช้า" and keeps the last valid edition timestamp. High-impact recommendations enter `review_queue` before publish.

## 7. Anti-sharing and personalized exports

Named accounts; max 2 `registered_devices`; 1 concurrent session; reauthentication on new device; MFA for paid tiers where supported; anomalies logged to `security_incidents` with human review and an appeal path. Repeating dynamic watermark (masked account, report ID, session, timestamp) on paid screens, charts, infographics and PDFs. Exports are generated per user, delivered via short-lived signed URLs, and logged. A limited shareable summary and institutional named seats cover legitimate sharing.

Explicit: screenshots and photographs of the screen cannot be completely prevented. These controls deter and attribute leakage; they do not block capture, and no claim to the contrary will be made in UI or marketing copy.

## 8. Phases and acceptance tests

- **Phase 1 — Static Thai UX, no backend.** Create/modify: `src/styles.css` (specified palette + Noto Sans Thai), `__root.tsx` (fonts, meta), `index.tsx` (landing + tier comparison), `login.tsx` (static), all `/app/*` routes with mock data, `_admin` shell, components in §2, `src/lib/foresee-data.ts` extended to 14 sectors. Untouched: `src/components/ui/*`, router/vite config, git history. Accept: every route renders in Thai, all 14 sectors render from one template, tier gating visible via `TierGate`, disclaimer present, no backend calls.
- **Phase 2 — Cloud foundation.** Enable Cloud; migration groups 1–2; auth, roles, RLS, private buckets, `_authenticated` gate, admin gate, 3 staging accounts from environment-provided credentials (never hard-coded). Accept: each tier and system_admin sees exactly its entitlements; direct API access as a lower tier is denied by RLS.
- **Phase 3 — Evidence & publishing.** Migration groups 3–5, admin editors, `/app/sources`, `/app/methods`, report versioning and corrections. Accept: a claim renders full lineage; a correction creates a new version without altering history.
- **Phase 4 — Pipeline & cron.** Edge functions per stage, OpenAI Responses integration, `iforesee-korat-refresh-4x`, dry runs. Accept: replaying the same slot key produces no duplicate report; no-change and delayed states render correctly.
- **Phase 5 — Anti-sharing & exports.** Device/session policy, watermarking, personalized PDF/infographic, `download_events`. Accept: two devices allowed, third blocked with reauthentication; every export carries the correct watermark and log row.
- **Phase 6 — Payments, legal, launch.** Only after separate written owner approval.

Each phase ends with a change report and a stop. The next phase never starts automatically.

## 9. Duplicate-prevention controls

Before each phase: enumerate existing routes, components, tables, functions and jobs and list exactly what will be created, modified and left untouched. Reuse in place — `index.tsx`, `charts.tsx` and `foresee-data.ts` are edited, not superseded. Banned: `V2`, `Copy`, `Final`, `NewDashboard`, parallel schemas, a second sector route, a second cron job for the same cadence. Migrations are additive and idempotent; job names are stable; no destructive schema change without explicit owner approval.

## 10. Risks, dependencies, blocking decisions

Risks: source availability and licensing for Korat-level data; Thai-language quality in generated text; watermark legibility vs readability; OpenAI cost per 4x-daily run; cron drift around DST-free Asia/Bangkok (none expected).
Dependencies: Lovable Cloud (Phase 2), OpenAI key (Phase 4), staging credentials via environment (Phase 2).

Blocking decisions needed before the stated phase:
1. Phase 3 — the approved initial source list per sector (owner, URL, licence).
2. Phase 4 — OpenAI model ID and monthly cost ceiling.
3. Phase 5 — exact masked identifier format shown in watermarks.
