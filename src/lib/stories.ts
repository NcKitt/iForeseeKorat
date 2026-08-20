import { supabase } from "@/integrations/supabase/client";
import type { TierId } from "./foresee-data";

export type StoryCard = {
  id: string;
  slot: string;
  editionDate: string;
  sectorSlug: string | null;
  kind: string;
  headline: string;
  dek: string | null;
  statusLevel: string;
  keyFigure: string | null;
  keyFigureLabel: string | null;
  trend: string | null;
  impactTeaser: string | null;
  minTier: TierId;
  asOf: string;
  isDemo: boolean;
  reviewStatus: string | null;
  sortOrder?: number;

};

export type StoryDetail = StoryCard & {
  version: number | null;
  claimType: string | null;
  whatChanged: string | null;
  evidence: string | null;
  affected: string | null;
  next: string | null;
  uncertainty: string | null;
  methodNote: string | null;
  wordCount: number | null;
  readMinutes: number | null;
  publishedAt: string | null;
  retrievedAt: string | null;
  engineProvider: string | null;
  engineModel: string | null;
  promptVersion: string | null;
  schemaVersion: string | null;
  validationStatus: string | null;
  confidenceNote: string | null;
  method: MethodRecord | null;
  sources: SourceRecordRow[];
};

export type SourceRecordRow = {
  id?: string;
  code?: string | null;
  name: string;
  owner: string | null;
  url: string | null;
  reliability?: string | null;
  isPrimary?: boolean;
  isDemo?: boolean;
  sourceType?: string | null;
  publishedAt?: string | null;
  retrievedAt?: string | null;
  lastVerifiedAt?: string | null;
  accessNote?: string | null;
  licenceNote?: string | null;
};

export type MethodRecord = {
  id: string;
  code: string;
  nameTh: string;
  academicMethod: string;
  algorithmName: string | null;
  purpose: string | null;
  assumptions: string | null;
  limitations: string | null;
  referenceUrl: string | null;
  version: string;
};

export type DataStatus = {
  /** เวลาที่ “ฉบับ” ถูกเผยแพร่ (ไม่ใช่เวลาที่ระบบตรวจล่าสุด) */
  editionPublishedAt: string | null;
  lastUpdated: string | null;
  editionName: string | null;
  slot: string | null;
  editionDate: string | null;
  reportCount: number;
  sourceCount: number;
  nextSlot: "06:00" | "16:00";
  nextRunDate: string;
  isDemo: boolean;
};

type SourceDbRow = {
  id: string;
  code: string | null;
  name: string;
  owner: string | null;
  url: string | null;
  reliability: string | null;
  is_primary: boolean | null;
  is_demo: boolean | null;
  source_type: string | null;
  published_at: string | null;
  retrieved_at: string | null;
  last_verified_at: string | null;
  access_note?: string | null;
  licence_note?: string | null;
};

type MethodDbRow = {
  id: string;
  code: string;
  name_th: string;
  academic_method: string;
  algorithm_name: string | null;
  purpose: string | null;
  assumptions: string | null;
  limitations: string | null;
  reference_url: string | null;
  version: string | null;
};

type VersionDbRow = {
  id: string;
  version: number | null;
  claim_type: string | null;
  body_what_changed: string | null;
  body_evidence: string | null;
  body_affected: string | null;
  body_next: string | null;
  uncertainty: string | null;
  method_note: string | null;
  word_count: number | null;
  read_minutes: number | null;
  published_at: string | null;
  retrieved_at: string | null;
  engine_provider: string | null;
  engine_model: string | null;
  prompt_version: string | null;
  schema_version: string | null;
  validation_status: string | null;
  confidence_note: string | null;
  method_id: string | null;
};

type ReportRow = {
  id: string;
  sector_slug: string | null;
  kind: string;
  headline: string;
  dek: string | null;
  status_level: string;
  key_figure: string | null;
  key_figure_label: string | null;
  trend: string | null;
  impact_teaser: string | null;
  min_tier: string;
  as_of: string;
  is_demo: boolean | null;
  review_status: string | null;
  sort_order: number | null;
  editions: {
    slot: string;
    edition_date: string;
    name: string;
    status: string;
    is_demo: boolean | null;
  } | null;
};

const REPORT_FIELDS =
  "id, sector_slug, kind, headline, dek, status_level, key_figure, key_figure_label, trend, impact_teaser, min_tier, as_of, is_demo, review_status, sort_order, editions(slot, edition_date, name, status, is_demo)";

function toCard(row: ReportRow): StoryCard {
  return {
    id: row.id,
    slot: row.editions?.slot ?? "",
    editionDate: row.editions?.edition_date ?? "",
    sectorSlug: row.sector_slug,
    kind: row.kind,
    headline: row.headline,
    dek: row.dek,
    statusLevel: row.status_level,
    keyFigure: row.key_figure,
    keyFigureLabel: row.key_figure_label,
    trend: row.trend,
    impactTeaser: row.impact_teaser,
    minTier: (row.min_tier as TierId) ?? "pulse",
    asOf: row.as_of,
    isDemo: row.is_demo !== false,
    reviewStatus: row.review_status,
    sortOrder: row.sort_order ?? 0,
  };
}

/**
 * ตัวกรองเดียวสำหรับทุกหน้าที่ผู้ใช้ทั่วไปเห็น:
 * เรื่องต้องเผยแพร่แล้ว ผ่านการตรวจทาน และไม่ใช่ข้อมูลสาธิต
 */
function applyPublicReportFilters<T extends { eq(column: string, value: never): T }>(q: T): T {
  return q
    .eq("status", "published" as never)
    .eq("review_status", "approved" as never)
    .eq("is_demo", false as never);
}

/** เรื่องต้องอยู่ในฉบับที่เผยแพร่จริงและไม่ใช่ฉบับสาธิตด้วย */
function isPublicRow(row: ReportRow) {
  return (
    row.is_demo === false &&
    row.review_status === "approved" &&
    row.editions?.status === "published" &&
    row.editions?.is_demo === false
  );
}

function toCards(rows: unknown): StoryCard[] {
  return ((rows ?? []) as unknown as ReportRow[]).filter(isPublicRow).map(toCard);
}


/** ฉบับ published ที่เป็นข้อมูลจริงล่าสุด (edition_date แล้วจึง slot) */
export async function fetchLatestEdition() {
  const { data, error } = await supabase
    .from("editions")
    .select("id, name, slot, edition_date, published_at, status, is_demo")
    .eq("status", "published")
    .eq("is_demo", false)
    .order("edition_date", { ascending: false })
    .order("slot", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data ?? null) as
    | {
        id: string;
        name: string;
        slot: string;
        edition_date: string;
        published_at: string | null;
        is_demo: boolean | null;
      }
    | null;
}

export async function fetchFrontPage(): Promise<StoryCard[]> {
  const edition = await fetchLatestEdition();
  if (!edition) return [];

  const { data, error } = await applyPublicReportFilters(
    supabase.from("reports").select(REPORT_FIELDS),
  )
    .eq("edition_id", edition.id)
    .order("sort_order", { ascending: true })
    .limit(40);
  if (error) throw error;

  return toCards(data);
}

/** ฉบับจริงที่เผยแพร่แล้วทั้งหมด พร้อมเรื่องที่ผ่านการตรวจทาน (คลังรายงาน) */
export type ArchiveEdition = {
  id: string;
  name: string;
  slot: string;
  editionDate: string;
  publishedAt: string | null;
  stories: StoryCard[];
};

export async function fetchArchive(): Promise<ArchiveEdition[]> {
  const { data: editionRows, error } = await supabase
    .from("editions")
    .select("id, name, slot, edition_date, published_at")
    .eq("status", "published")
    .eq("is_demo", false)
    .order("edition_date", { ascending: false })
    .order("slot", { ascending: false })
    .limit(60);
  if (error) throw error;

  const editions = (editionRows ?? []) as {
    id: string;
    name: string;
    slot: string;
    edition_date: string;
    published_at: string | null;
  }[];
  if (editions.length === 0) return [];

  const { data: reportRows, error: repErr } = await applyPublicReportFilters(
    supabase.from("reports").select(`${REPORT_FIELDS}, edition_id`),
  )
    .in(
      "edition_id",
      editions.map((e) => e.id),
    )
    .order("sort_order", { ascending: true });
  if (repErr) throw repErr;

  const rows = ((reportRows ?? []) as unknown as (ReportRow & { edition_id: string })[]).filter(
    isPublicRow,
  );

  return editions
    .map((e) => ({
      id: e.id,
      name: e.name,
      slot: e.slot,
      editionDate: e.edition_date,
      publishedAt: e.published_at,
      stories: rows.filter((r) => r.edition_id === e.id).map(toCard),
    }))
    .filter((e) => e.stories.length > 0);
}

/** ทะเบียนสาขาจากฐานข้อมูล */
export type SectorRecord = { slug: string; name: string; shortName: string | null; sortOrder: number };

export async function fetchSectors(): Promise<SectorRecord[]> {
  const { data, error } = await supabase
    .from("sectors")
    .select("slug, name, short_name, sort_order")
    .order("sort_order");
  if (error) throw error;
  return ((data ?? []) as { slug: string; name: string; short_name: string | null; sort_order: number }[]).map(
    (s) => ({ slug: s.slug, name: s.name, shortName: s.short_name, sortOrder: s.sort_order }),
  );
}

/** เรื่องจริงทั้งหมดของสาขาหนึ่ง */
export async function fetchSectorStories(slug: string): Promise<StoryCard[]> {
  const { data, error } = await applyPublicReportFilters(
    supabase.from("reports").select(REPORT_FIELDS),
  )
    .eq("sector_slug", slug)
    .order("as_of", { ascending: false })
    .limit(50);
  if (error) throw error;
  return toCards(data);
}


export function nextExpectedSlot(now = new Date()): "06:00" | "16:00" {
  const bkkHour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Bangkok",
      hour: "2-digit",
      hour12: false,
    }).format(now),
  );
  return bkkHour >= 6 && bkkHour < 16 ? "16:00" : "06:00";
}

/**
 * รอบถัดไปพร้อมวันที่ (เวลาไทย)
 * ก่อน 06:00 = 06:00 วันเดียวกัน · 06:00–15:59 = 16:00 วันเดียวกัน · ตั้งแต่ 16:00 = 06:00 วันถัดไป
 */
export function nextExpectedRun(now = new Date()): { slot: "06:00" | "16:00"; date: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = Number(get("hour"));
  const today = `${get("year")}-${get("month")}-${get("day")}`;
  if (hour < 6) return { slot: "06:00", date: today };
  if (hour < 16) return { slot: "16:00", date: today };
  const d = new Date(`${today}T00:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + 1);
  const nextDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  return { slot: "06:00", date: nextDate };
}

/** สถานะรอบตรวจล่าสุด (อ่านผ่าน RPC สาธารณะที่เปิดเผยเฉพาะฟิลด์ที่ปลอดภัย) */
export type PipelineStatus = {
  runDate: string;
  slot: string;
  status: string;
  finishedAt: string | null;
  warningCount: number;
  reportCount: number;
  sourceCount: number;
  engineProvider: string | null;
  engineModel: string | null;
  promptVersion: string | null;
  schemaVersion: string | null;
};

export async function fetchPipelineStatus(): Promise<PipelineStatus | null> {
  const { data, error } = await supabase.rpc("get_public_latest_pipeline_status");
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    runDate: String(row["run_date"] ?? ""),
    slot: String(row["slot"] ?? ""),
    status: String(row["status"] ?? ""),
    finishedAt: (row["finished_at"] as string | null) ?? null,
    warningCount: Number(row["warning_count"] ?? 0),
    reportCount: Number(row["report_count"] ?? 0),
    sourceCount: Number(row["source_count"] ?? 0),
    engineProvider: (row["engine_provider"] as string | null) ?? null,
    engineModel: (row["engine_model"] as string | null) ?? null,
    promptVersion: (row["prompt_version"] as string | null) ?? null,
    schemaVersion: (row["schema_version"] as string | null) ?? null,
  };
}

/** การเปิดเผยการใช้ AI จากข้อมูลจริงของฉบับเผยแพร่ล่าสุด */
export type AiDisclosureLive = {
  editionName: string | null;
  editionDate: string | null;
  slot: string | null;
  engineProvider: string | null;
  engineModel: string | null;
  promptVersion: string | null;
  schemaVersion: string | null;
  validationStatus: string | null;
  publishedAt: string | null;
  versionPublishedAt: string | null;
  retrievedAt: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  storyCount: number;
};

export async function fetchAiDisclosure(): Promise<AiDisclosureLive | null> {
  const edition = await fetchLatestEdition();
  if (!edition) return null;

  const { data: reportRows, error } = await applyPublicReportFilters(
    supabase.from("reports").select("id, review_note, reviewed_at"),
  ).eq("edition_id", edition.id);
  if (error) throw error;

  const reports = (reportRows ?? []) as { id: string; review_note: string | null; reviewed_at: string | null }[];
  if (reports.length === 0) return null;

  const { data: versionRows, error: vErr } = await supabase
    .from("report_versions")
    .select(
      "engine_provider, engine_model, prompt_version, schema_version, validation_status, published_at, retrieved_at",
    )
    .in(
      "report_id",
      reports.map((r) => r.id),
    )
    .eq("is_current", true)
    .order("published_at", { ascending: false })
    .limit(1);
  if (vErr) throw vErr;

  const v = (versionRows ?? [])[0] as
    | {
        engine_provider: string | null;
        engine_model: string | null;
        prompt_version: string | null;
        schema_version: string | null;
        validation_status: string | null;
        published_at: string | null;
        retrieved_at: string | null;
      }
    | undefined;

  return {
    editionName: edition.name,
    editionDate: edition.edition_date,
    slot: edition.slot,
    engineProvider: v?.engine_provider ?? null,
    engineModel: v?.engine_model ?? null,
    promptVersion: v?.prompt_version ?? null,
    schemaVersion: v?.schema_version ?? null,
    validationStatus: v?.validation_status ?? null,
    publishedAt: edition.published_at ?? null,
    versionPublishedAt: v?.published_at ?? null,
    retrievedAt: v?.retrieved_at ?? null,
    reviewNote: reports.find((r) => r.review_note)?.review_note ?? null,
    reviewedAt: reports.find((r) => r.reviewed_at)?.reviewed_at ?? null,
    storyCount: reports.length,
  };
}


export async function fetchDataStatus(): Promise<DataStatus> {
  const [edition, { count: sourceCount }] = await Promise.all([
    fetchLatestEdition(),
    supabase.from("sources").select("id", { count: "exact", head: true }).eq("is_demo", false),
  ]);

  let reportCount = 0;
  if (edition) {
    const { count } = await applyPublicReportFilters(
      supabase.from("reports").select("id", { count: "exact", head: true }),
    ).eq("edition_id", edition.id);
    reportCount = count ?? 0;
  }

  const next = nextExpectedRun();
  return {
    editionPublishedAt: edition?.published_at ?? null,
    lastUpdated: edition?.published_at ?? null,
    editionName: edition?.name ?? null,
    slot: edition?.slot ?? null,
    editionDate: edition?.edition_date ?? null,
    reportCount,
    sourceCount: sourceCount ?? 0,
    nextSlot: next.slot,
    nextRunDate: next.date,
    isDemo: false,
  };
}

export async function fetchSources(): Promise<SourceRecordRow[]> {
  const { data, error } = await supabase
    .from("sources")
    .select(
      "id, code, name, owner, url, reliability, is_primary, is_demo, source_type, published_at, retrieved_at, last_verified_at, access_note, licence_note",
    )
    .eq("is_demo", false)
    .order("code");
  if (error) throw error;
  return ((data ?? []) as unknown as SourceDbRow[]).map(toSource);
}

export async function fetchMethods(): Promise<MethodRecord[]> {
  const { data, error } = await supabase
    .from("analysis_methods")
    .select(
      "id, code, name_th, academic_method, algorithm_name, purpose, assumptions, limitations, reference_url, version",
    )
    .eq("is_public", true)
    .order("code");
  if (error) throw error;
  return ((data ?? []) as unknown as MethodDbRow[]).map(toMethod);
}

function toSource(r: SourceDbRow): SourceRecordRow {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    owner: r.owner,
    url: r.url,
    reliability: r.reliability,
    isPrimary: Boolean(r.is_primary),
    isDemo: r.is_demo !== false,
    sourceType: r.source_type,
    publishedAt: r.published_at,
    retrievedAt: r.retrieved_at,
    lastVerifiedAt: r.last_verified_at,
    accessNote: r.access_note ?? null,
    licenceNote: r.licence_note ?? null,
  };
}

function toMethod(r: MethodDbRow): MethodRecord {
  return {
    id: r.id,
    code: r.code,
    nameTh: r.name_th,
    academicMethod: r.academic_method,
    algorithmName: r.algorithm_name,
    purpose: r.purpose,
    assumptions: r.assumptions,
    limitations: r.limitations,
    referenceUrl: r.reference_url,
    version: r.version ?? "1.0",
  };
}

export async function fetchStory(id: string): Promise<StoryDetail | null> {
  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_FIELDS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as ReportRow;
  // กันการเข้าถึงโดยตรงไปยังเรื่องสาธิต ฉบับ staging หรือเรื่องที่ยังไม่ผ่านการตรวจทาน
  if (!isPublicRow(row)) return null;

  const card = toCard(row);


  const { data: version } = await supabase
    .from("report_versions")
    .select(
      "id, version, claim_type, body_what_changed, body_evidence, body_affected, body_next, uncertainty, method_note, word_count, read_minutes, published_at, retrieved_at, engine_provider, engine_model, prompt_version, schema_version, validation_status, confidence_note, method_id",
    )
    .eq("report_id", id)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  const v = (version ?? null) as unknown as VersionDbRow | null;

  let sources: SourceRecordRow[] = [];
  if (v?.id) {
    const { data: linked } = await supabase
      .from("report_sources")
      .select(
        "sources(id, code, name, owner, url, reliability, is_primary, is_demo, source_type, published_at, retrieved_at, last_verified_at)",
      )
      .eq("report_version_id", v.id)
      .eq("sources.is_demo", false);
    sources = ((linked ?? []) as unknown as { sources: SourceDbRow | null }[])
      .map((r) => r.sources)
      .filter((s): s is SourceDbRow => Boolean(s) && s!.is_demo === false)
      .map(toSource);
  }

  let method: MethodRecord | null = null;
  if (v?.method_id) {
    const { data: m } = await supabase
      .from("analysis_methods")
      .select(
        "id, code, name_th, academic_method, algorithm_name, purpose, assumptions, limitations, reference_url, version",
      )
      .eq("id", v.method_id)
      .maybeSingle();
    if (m) method = toMethod(m as unknown as MethodDbRow);
  }

  return {
    ...card,
    version: v?.version ?? null,
    claimType: v?.claim_type ?? null,
    whatChanged: v?.body_what_changed ?? null,
    evidence: v?.body_evidence ?? null,
    affected: v?.body_affected ?? null,
    next: v?.body_next ?? null,
    uncertainty: v?.uncertainty ?? null,
    methodNote: v?.method_note ?? null,
    wordCount: v?.word_count ?? null,
    readMinutes: v?.read_minutes ?? null,
    publishedAt: v?.published_at ?? null,
    retrievedAt: v?.retrieved_at ?? null,
    engineProvider: v?.engine_provider ?? null,
    engineModel: v?.engine_model ?? null,
    promptVersion: v?.prompt_version ?? null,
    schemaVersion: v?.schema_version ?? null,
    validationStatus: v?.validation_status ?? null,
    confidenceNote: v?.confidence_note ?? null,
    method,
    sources,
  };
}

/* ---------------- Live dashboard (ข้อมูลจริงจากฉบับล่าสุดเท่านั้น) ---------------- */

export type StatusCount = { key: "good" | "steady" | "watch" | "urgent"; label: string; count: number };
export type SectorCount = { slug: string; name: string; count: number };
export type ActionItem = {
  reportId: string;
  headline: string;
  sectorName: string | null;
  text: string;
  horizon: "near" | "mid" | "long";
};

export type EditionDashboard = {
  edition: { id: string; name: string; slot: string; editionDate: string; isDemo: boolean } | null;
  statusCounts: StatusCount[];
  sectorCounts: SectorCount[];
  actions: ActionItem[];
  kpi: {
    reportCount: number;
    domainCount: number;
    linkedSourceCount: number;
    primaryShare: number | null;
    accessibleBodyCount: number;
  };
};

const STATUS_LABEL_TH: Record<StatusCount["key"], string> = {
  good: "ดี",
  steady: "ทรงตัว",
  watch: "ต้องเฝ้าระวัง",
  urgent: "เร่งด่วน",
};

/** จัดกลุ่มช่วงเวลาจากถ้อยคำไทยใน body_next โดยไม่คำนวณพยากรณ์ใหม่ */
function horizonOf(text: string): ActionItem["horizon"] {
  const t = text ?? "";
  if (/(90\s*วัน|ไตรมาส|3\s*เดือน)/.test(t)) return "mid";
  if (/(6\s*เดือน|หลายเดือน|ครึ่งปี|ปีหน้า|12\s*เดือน)/.test(t)) return "long";
  return "near";
}

export async function fetchLatestEditionDashboard(): Promise<EditionDashboard> {
  const edition = await fetchLatestEdition();
  const empty: EditionDashboard = {
    edition: null,
    statusCounts: [],
    sectorCounts: [],
    actions: [],
    kpi: { reportCount: 0, domainCount: 0, linkedSourceCount: 0, primaryShare: null, accessibleBodyCount: 0 },
  };
  if (!edition) return empty;

  const [{ data: reportRows, error: reportErr }, { data: sectorRows }] = await Promise.all([
    applyPublicReportFilters(
      supabase.from("reports").select("id, sector_slug, headline, status_level, review_status, sort_order"),
    )
      .eq("edition_id", edition.id)
      .order("sort_order", { ascending: true }),
    supabase.from("sectors").select("slug, name"),
  ]);
  if (reportErr) throw reportErr;

  const reports = ((reportRows ?? []) as {
    id: string;
    sector_slug: string | null;
    headline: string;
    status_level: string;
    review_status: string | null;
    sort_order: number | null;
  }[]).filter((r) => r.review_status === "approved");


  const sectorName = new Map(
    ((sectorRows ?? []) as { slug: string; name: string }[]).map((s) => [s.slug, s.name]),
  );

  const statusCounts: StatusCount[] = (["urgent", "watch", "steady", "good"] as const)
    .map((key) => ({
      key,
      label: STATUS_LABEL_TH[key],
      count: reports.filter((r) => r.status_level === key).length,
    }))
    .filter((s) => s.count > 0);

  const bySector = new Map<string, number>();
  for (const r of reports) {
    if (!r.sector_slug) continue;
    bySector.set(r.sector_slug, (bySector.get(r.sector_slug) ?? 0) + 1);
  }
  const sectorCounts: SectorCount[] = [...bySector.entries()]
    .map(([slug, count]) => ({ slug, name: sectorName.get(slug) ?? slug, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "th"));

  const reportIds = reports.map((r) => r.id);
  let actions: ActionItem[] = [];
  let linkedSourceCount = 0;
  let primaryShare: number | null = null;
  let accessibleBodyCount = 0;

  if (reportIds.length > 0) {
    // RLS จะคืนเฉพาะ report_versions ที่ผู้ใช้มีสิทธิ์อ่านจริง
    const { data: versions } = await supabase
      .from("report_versions")
      .select("id, report_id, body_next")
      .in("report_id", reportIds)
      .eq("is_current", true);

    const vs = (versions ?? []) as { id: string; report_id: string; body_next: string | null }[];
    accessibleBodyCount = vs.length;

    const headlineOf = new Map(reports.map((r) => [r.id, r]));
    actions = vs
      .filter((v) => Boolean(v.body_next?.trim()))
      .map((v) => {
        const r = headlineOf.get(v.report_id);
        const text = (v.body_next ?? "").trim();
        return {
          reportId: v.report_id,
          headline: r?.headline ?? "",
          sectorName: r?.sector_slug ? (sectorName.get(r.sector_slug) ?? r.sector_slug) : null,
          text,
          horizon: horizonOf(text),
        };
      });

    if (vs.length > 0) {
      const { data: linked } = await supabase
        .from("report_sources")
        .select("source_id, sources(is_primary, is_demo)")
        .in(
          "report_version_id",
          vs.map((v) => v.id),
        )
        .eq("sources.is_demo", false);
      const rows = (linked ?? []) as {
        source_id: string;
        sources: { is_primary: boolean | null; is_demo: boolean | null } | null;
      }[];
      const unique = new Map<string, boolean>();
      for (const row of rows) {
        if (row.sources?.is_demo !== false) continue;
        unique.set(row.source_id, Boolean(row.sources.is_primary));
      }
      linkedSourceCount = unique.size;
      if (unique.size > 0) {
        const primary = [...unique.values()].filter(Boolean).length;
        primaryShare = Math.round((primary / unique.size) * 100);
      }
    }
  }

  return {
    edition: {
      id: edition.id,
      name: edition.name,
      slot: edition.slot,
      editionDate: edition.edition_date,
      isDemo: edition.is_demo !== false,
    },
    statusCounts,
    sectorCounts,
    actions,
    kpi: {
      reportCount: reports.length,
      domainCount: bySector.size,
      linkedSourceCount,
      primaryShare,
      accessibleBodyCount,
    },
  };
}

/** เรื่องล่าสุดในโดเมนที่ผู้ใช้เลือก (เฉพาะข้อมูลจริงที่เผยแพร่และผ่านการตรวจทาน) */
export async function fetchStoriesBySectors(slugs: string[]): Promise<StoryCard[]> {
  if (slugs.length === 0) return [];
  const { data, error } = await applyPublicReportFilters(
    supabase.from("reports").select(REPORT_FIELDS),
  )
    .in("sector_slug", slugs)
    .order("as_of", { ascending: false })
    .limit(30);
  if (error) throw error;
  return toCards(data).filter((c) => c.editionDate);
}


/* --------- ข้อมูลกำกับระบบ (metadata) สำหรับหน้าแหล่งข้อมูล/วิธีการ/คลัง --------- */

export type MethodUsageRow = { code: string; nameTh: string; count: number };

/** จำนวนเรื่องที่อ้างอิงแต่ละ Method Card (นับจาก report_versions ที่อ่านได้จริง) */
export async function fetchMethodUsage(): Promise<MethodUsageRow[]> {
  const methods = await fetchMethods();
  if (methods.length === 0) return [];
  const { data, error } = await supabase
    .from("report_versions")
    .select("method_id")
    .eq("is_current", true)
    .not("method_id", "is", null);
  if (error) throw error;
  const counts = new Map<string, number>();
  for (const r of (data ?? []) as { method_id: string | null }[]) {
    if (!r.method_id) continue;
    counts.set(r.method_id, (counts.get(r.method_id) ?? 0) + 1);
  }
  return methods
    .map((m) => ({ code: m.code, nameTh: m.nameTh, count: counts.get(m.id) ?? 0 }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count);
}

export type MethodCompleteness = {
  total: number;
  withPurpose: number;
  withAssumptions: number;
  withLimitations: number;
  withReference: number;
  /** วันที่จริงล่าสุดของทะเบียน Method Card (ไม่ใช่เวลาที่เปิดหน้าเว็บ) */
  asOf: string | null;
};

export async function fetchMethodCompleteness(): Promise<MethodCompleteness> {
  const methods = await fetchMethods();
  const { data, error } = await supabase
    .from("analysis_methods")
    .select("updated_at")
    .eq("is_public", true)
    .order("updated_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  const asOf = ((data ?? []) as { updated_at: string | null }[])[0]?.updated_at ?? null;
  return {
    total: methods.length,
    withPurpose: methods.filter((m) => Boolean(m.purpose)).length,
    withAssumptions: methods.filter((m) => Boolean(m.assumptions)).length,
    withLimitations: methods.filter((m) => Boolean(m.limitations)).length,
    withReference: methods.filter((m) => Boolean(m.referenceUrl)).length,
    asOf,
  };
}


export type PublicationActivityPoint = { date: string; editions: number; reports: number };

/** กิจกรรมการเผยแพร่จริง (ไม่ใช่ภาวะเศรษฐกิจ) */
export async function fetchPublicationActivity(): Promise<PublicationActivityPoint[]> {
  const editions = await fetchArchive();
  const byDate = new Map<string, { editions: number; reports: number }>();
  for (const e of editions) {
    const cur = byDate.get(e.editionDate) ?? { editions: 0, reports: 0 };
    cur.editions += 1;
    cur.reports += e.stories.length;
    byDate.set(e.editionDate, cur);
  }
  return [...byDate.entries()]
    .map(([date, v]) => ({ date, ...v }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);
}
