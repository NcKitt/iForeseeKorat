// Public data layer — now backed by our self-hosted MySQL read-API (/api/*).
// The API returns these exact domain shapes, so callers are unchanged.
import { apiGet, qs } from "./api";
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

export type StoryDetail = StoryCard & {
  version: number | null;
  claimType: string | null;
  whatChanged: string | null;
  evidence: string | null;
  affected: string | null;
  next: string | null;
  /** ส่วนแบบมีโครงสร้าง (ไม่บังคับ) — ถ้าไม่มี หน้าเรื่องเต็มแสดงย่อหน้า evidence / next แทน */
  checklistTitle?: string | null;
  checklist?: string[] | null;
  nextSteps?: string[] | null;
  /** ประวัติการแก้ไขหลังเผยแพร่ ใหม่สุดก่อน */
  corrections?: { fromVersion: number; toVersion: number; reason: string; createdAt: string }[];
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

export type DataStatus = {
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

export type ArchiveEdition = {
  id: string;
  name: string;
  slot: string;
  editionDate: string;
  publishedAt: string | null;
  stories: StoryCard[];
};

export type SectorRecord = { slug: string; name: string; shortName: string | null; sortOrder: number };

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

export type MethodUsageRow = { code: string; nameTh: string; count: number };
export type MethodCompleteness = {
  total: number;
  withPurpose: number;
  withAssumptions: number;
  withLimitations: number;
  withReference: number;
  asOf: string | null;
};
export type PublicationActivityPoint = { date: string; editions: number; reports: number };

/* ------------------------------- fetchers ------------------------------- */

export const fetchFrontPage = () => apiGet<StoryCard[]>("/front-page");
export const fetchArchive = () => apiGet<ArchiveEdition[]>("/archive");
export const fetchSectors = () => apiGet<SectorRecord[]>("/sectors");
export const fetchSectorStories = (slug: string) =>
  apiGet<StoryCard[]>(`/sectors/${encodeURIComponent(slug)}/stories`);
export const fetchStoriesBySectors = (slugs: string[]) =>
  slugs.length === 0 ? Promise.resolve([]) : apiGet<StoryCard[]>(`/stories-by-sectors${qs({ slugs: slugs.join(",") })}`);
export const fetchStory = (id: string) => apiGet<StoryDetail | null>(`/stories/${encodeURIComponent(id)}`);
export const fetchDataStatus = () => apiGet<DataStatus>("/data-status");
export const fetchPipelineStatus = () => apiGet<PipelineStatus | null>("/pipeline-status");
export const fetchAiDisclosure = () => apiGet<AiDisclosureLive | null>("/ai-disclosure");
export const fetchSources = () => apiGet<SourceRecordRow[]>("/sources");
export const fetchMethods = () => apiGet<MethodRecord[]>("/methods");
export const fetchMethodUsage = () => apiGet<MethodUsageRow[]>("/method-usage");
export const fetchMethodCompleteness = () => apiGet<MethodCompleteness>("/method-completeness");
export const fetchLatestEditionDashboard = () => apiGet<EditionDashboard>("/dashboard");
export const fetchPublicationActivity = () => apiGet<PublicationActivityPoint[]>("/publication-activity");

/* ---------------------------- pure helpers ------------------------------ */

export function nextExpectedSlot(now = new Date()): "06:00" | "16:00" {
  const bkkHour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", hour12: false }).format(now),
  );
  return bkkHour >= 6 && bkkHour < 16 ? "16:00" : "06:00";
}

export function nextExpectedRun(now = new Date()): { slot: "06:00" | "16:00"; date: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = Number(get("hour"));
  const today = `${get("year")}-${get("month")}-${get("day")}`;
  if (hour < 6) return { slot: "06:00", date: today };
  if (hour < 16) return { slot: "16:00", date: today };
  const d = new Date(`${today}T00:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + 1);
  const nextDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(d);
  return { slot: "06:00", date: nextDate };
}
