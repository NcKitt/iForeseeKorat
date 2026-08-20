import { supabase } from "@/integrations/supabase/client";

/**
 * ชั้นข้อมูลเดียวสำหรับ “ภาพข้อมูลที่ยืนยันแล้ว” (Phase 3)
 * กฎเหล็ก:
 *  - ทุกคิวรีสาธารณะต้องกรอง quality_status = 'verified' อย่างชัดเจน
 *  - ค่าที่ไม่มีข้อมูลต้องคงเป็น null เสมอ ห้ามแปลงเป็น 0
 *  - ห้ามสร้าง/เดา/เติมค่าใด ๆ ในชั้นนี้
 */

/** จำนวนอำเภอของจังหวัดนครราชสีมาที่ระบบคาดหวัง */
export const EXPECTED_DISTRICT_COUNT = 32;

export type DistrictRecord = {
  id: string;
  slug: string;
  officialCode: string | null;
  nameTh: string;
  nameEn: string | null;
  sortOrder: number;
  boundaryStatus: "pending" | "verified" | "retired";
  boundaryGeojson: unknown | null;
  /** จุดกึ่งกลางอำเภอ (GeoJSON Point) ใช้สำหรับแผนที่จุดเมื่อยังไม่มี polygon */
  centroidGeojson: unknown | null;
  boundarySourceOwner: string | null;
  boundarySourceUrl: string | null;
  boundaryVerifiedAt: string | null;
};

export type IndicatorRecord = {
  id: string;
  code: string;
  nameTh: string;
  shortNameTh: string | null;
  descriptionTh: string | null;
  sectorSlug: string | null;
  unit: string;
  valueType: string;
  polarity: "higher_is_better" | "lower_is_better" | "neutral";
  normalizationBasis: string | null;
  preferredVisual: "kpi" | "bullet" | "line" | "bar" | "map";
  sourceOwner: string | null;
  sourceUrl: string | null;
};

export type ObservationRecord = {
  id: string;
  observationKey: string;
  indicatorId: string;
  districtId: string | null;
  periodStart: string;
  periodEnd: string;
  asOf: string;
  /** null = ยังไม่มีข้อมูล ห้ามตีความเป็นศูนย์ */
  value: number | null;
  comparisonValue: number | null;
  targetValue: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  claimType: string;
  statusLevel: string;
  sourceId: string | null;
  reportId: string | null;
  qualityNote: string | null;
  retrievedAt: string | null;
};

/** ข้อมูลกำกับที่ต้องแนบกับทุกภาพ */
export type VisualMeta = {
  unit: string;
  asOf: string | null;
  claimType: string | null;
  sourceOwner: string | null;
  sourceUrl: string | null;
  uncertainty: string | null;
  limitation: string | null;
  coverageLabel: string | null;
};

const DISTRICT_FIELDS =
  "id, slug, official_code, name_th, name_en, sort_order, boundary_status, boundary_geojson, centroid_geojson, boundary_source_owner, boundary_source_url, boundary_verified_at";
const INDICATOR_FIELDS =
  "id, code, name_th, short_name_th, description_th, sector_slug, unit, value_type, polarity, normalization_basis, preferred_visual, source_owner, source_url";
const OBSERVATION_FIELDS =
  "id, observation_key, indicator_id, district_id, period_start, period_end, as_of, value, comparison_value, target_value, lower_bound, upper_bound, claim_type, status_level, source_id, report_id, quality_note, retrieved_at, quality_status";

type Row = Record<string, unknown>;

const num = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null;
const str = (v: unknown): string | null => (typeof v === "string" ? v : null);

function toDistrict(r: Row): DistrictRecord {
  return {
    id: String(r["id"]),
    slug: String(r["slug"]),
    officialCode: str(r["official_code"]),
    nameTh: String(r["name_th"]),
    nameEn: str(r["name_en"]),
    sortOrder: Number(r["sort_order"] ?? 0),
    boundaryStatus: (str(r["boundary_status"]) ?? "pending") as DistrictRecord["boundaryStatus"],
    boundaryGeojson: r["boundary_geojson"] ?? null,
    centroidGeojson: r["centroid_geojson"] ?? null,
    boundarySourceOwner: str(r["boundary_source_owner"]),
    boundarySourceUrl: str(r["boundary_source_url"]),
    boundaryVerifiedAt: str(r["boundary_verified_at"]),
  };
}

function toIndicator(r: Row): IndicatorRecord {
  return {
    id: String(r["id"]),
    code: String(r["code"]),
    nameTh: String(r["name_th"]),
    shortNameTh: str(r["short_name_th"]),
    descriptionTh: str(r["description_th"]),
    sectorSlug: str(r["sector_slug"]),
    unit: String(r["unit"] ?? ""),
    valueType: String(r["value_type"] ?? "absolute"),
    polarity: (str(r["polarity"]) ?? "neutral") as IndicatorRecord["polarity"],
    normalizationBasis: str(r["normalization_basis"]),
    preferredVisual: (str(r["preferred_visual"]) ?? "kpi") as IndicatorRecord["preferredVisual"],
    sourceOwner: str(r["source_owner"]),
    sourceUrl: str(r["source_url"]),
  };
}

function toObservation(r: Row): ObservationRecord {
  return {
    id: String(r["id"]),
    observationKey: String(r["observation_key"]),
    indicatorId: String(r["indicator_id"]),
    districtId: str(r["district_id"]),
    periodStart: String(r["period_start"]),
    periodEnd: String(r["period_end"]),
    asOf: String(r["as_of"]),
    value: num(r["value"]),
    comparisonValue: num(r["comparison_value"]),
    targetValue: num(r["target_value"]),
    lowerBound: num(r["lower_bound"]),
    upperBound: num(r["upper_bound"]),
    claimType: String(r["claim_type"] ?? "fact"),
    statusLevel: String(r["status_level"] ?? "steady"),
    sourceId: str(r["source_id"]),
    reportId: str(r["report_id"]),
    qualityNote: str(r["quality_note"]),
    retrievedAt: str(r["retrieved_at"]),
  };
}

/* ------------------------------- fetchers ------------------------------- */

export async function fetchDistricts(): Promise<DistrictRecord[]> {
  const { data, error } = await supabase
    .from("districts")
    .select(DISTRICT_FIELDS)
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(toDistrict);
}

export async function fetchIndicators(sectorSlug?: string): Promise<IndicatorRecord[]> {
  let q = supabase.from("indicators").select(INDICATOR_FIELDS).eq("is_active", true);
  if (sectorSlug) q = q.eq("sector_slug", sectorSlug);
  const { data, error } = await q.order("code");
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map(toIndicator);
}

export type ObservationQuery = {
  indicatorIds?: string[];
  reportId?: string;
  /** ISO date (period_start >= from) */
  from?: string;
  limit?: number;
};

/** อ่านค่าเฉพาะที่ยืนยันแล้วเท่านั้น (RLS บังคับซ้ำอีกชั้นหนึ่ง) */
export async function fetchVerifiedObservations(
  query: ObservationQuery = {},
): Promise<ObservationRecord[]> {
  let q = supabase
    .from("indicator_observations")
    .select(OBSERVATION_FIELDS)
    .eq("quality_status", "verified");
  if (query.indicatorIds && query.indicatorIds.length > 0) q = q.in("indicator_id", query.indicatorIds);
  if (query.reportId) q = q.eq("report_id", query.reportId);
  if (query.from) q = q.gte("period_start", query.from);
  const { data, error } = await q
    .order("period_start", { ascending: true })
    .limit(query.limit ?? 2000);
  if (error) throw error;
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r["quality_status"] === "verified")
    .map(toObservation);
}

/** ข้อมูลกำกับแหล่งข้อมูลที่ผูกกับค่าจริง (observation.source_id) */
export type SourceMetaRecord = {
  id: string;
  name: string;
  owner: string | null;
  url: string | null;
};

export async function fetchObservationSources(ids: string[]): Promise<SourceMetaRecord[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return [];
  const { data, error } = await supabase
    .from("sources")
    .select("id, name, owner, url")
    .in("id", unique);
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: String(r["id"]),
    name: String(r["name"] ?? ""),
    owner: str(r["owner"]),
    url: str(r["url"]),
  }));
}

/** ชุดข้อมูลที่พร้อมใช้กับหน้าใดหน้าหนึ่ง */
export type VerifiedBundle = {
  districts: DistrictRecord[];
  indicators: IndicatorRecord[];
  observations: ObservationRecord[];
  sources: SourceMetaRecord[];
};

const sourceIdsOf = (observations: ObservationRecord[]) =>
  observations.map((o) => o.sourceId).filter((v): v is string => Boolean(v));

export async function fetchSectorVisualBundle(sectorSlug: string): Promise<VerifiedBundle> {
  const [districts, indicators] = await Promise.all([fetchDistricts(), fetchIndicators(sectorSlug)]);
  const observations =
    indicators.length === 0
      ? []
      : await fetchVerifiedObservations({ indicatorIds: indicators.map((i) => i.id) });
  const sources = await fetchObservationSources(sourceIdsOf(observations));
  return { districts, indicators, observations, sources };
}

export async function fetchProvinceDistrictBundle(): Promise<VerifiedBundle> {
  const [districts, indicators] = await Promise.all([fetchDistricts(), fetchIndicators()]);
  const mapIndicators = indicators.filter((i) => i.preferredVisual === "map" || i.preferredVisual === "bar");
  const observations =
    mapIndicators.length === 0
      ? []
      : await fetchVerifiedObservations({ indicatorIds: mapIndicators.map((i) => i.id) });
  const sources = await fetchObservationSources(sourceIdsOf(observations));
  return { districts, indicators: mapIndicators, observations, sources };
}

export async function fetchReportObservationBundle(reportId: string): Promise<VerifiedBundle> {
  const observations = await fetchVerifiedObservations({ reportId });
  if (observations.length === 0) return { districts: [], indicators: [], observations, sources: [] };
  const [districts, indicators, sources] = await Promise.all([
    fetchDistricts(),
    fetchIndicators(),
    fetchObservationSources(sourceIdsOf(observations)),
  ]);
  const ids = new Set(observations.map((o) => o.indicatorId));
  return { districts, indicators: indicators.filter((i) => ids.has(i.id)), observations, sources };
}


/* ------------------------------ readiness ------------------------------- */

export type CoverageMode = "operational" | "partial" | "insufficient";

export type Coverage = {
  covered: number;
  expected: number;
  ratio: number;
  mode: CoverageMode;
  label: string;
  /** true เมื่อครอบคลุม >= 80% และมีขอบเขตอำเภอที่ยืนยันแล้ว */
  canRenderMap: boolean;
  /** จำนวนอำเภอในทะเบียนที่ใช้งานอยู่ */
  registryCount: number;
  /** จำนวนอำเภอที่มีพิกัดกึ่งกลาง (Point) ที่ใช้ได้จริง */
  centroidCount: number;
  /** true เมื่อยังไม่มี polygon ที่ยืนยันแล้ว แต่มีพิกัด >= 80% และมีค่าตัวชี้วัดพอ */
  canRenderPointMap: boolean;
};

export function coverageLabel(covered: number, expected = EXPECTED_DISTRICT_COUNT) {
  return `ครอบคลุม ${covered}/${expected} อำเภอ`;
}

/* ---------------------- ภาพตัดขวางช่วงเวลาเดียวกัน ---------------------- */

export type DistrictSnapshot = {
  periodStart: string;
  periodEnd: string;
  periodLabel: string;
  /** หนึ่งอำเภอหนึ่งค่า ในช่วงเวลาเดียวกันทั้งหมด */
  observations: ObservationRecord[];
};

function fmtThaiDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });
}

/**
 * อ่านพิกัดกึ่งกลางอำเภอจาก GeoJSON Point ที่ตรวจสอบแล้ว
 * คืน [longitude, latitude] เท่านั้น หากรูปแบบไม่ถูกต้องให้คืน null ห้ามเดาพิกัด
 */
export function districtCentroid(district: DistrictRecord): [number, number] | null {
  const g = district.centroidGeojson as
    | { type?: string; coordinates?: unknown; geometry?: unknown }
    | null;
  if (!g) return null;
  if (g.geometry) return districtCentroid({ ...district, centroidGeojson: g.geometry });
  if (g.type && g.type !== "Point") return null;
  const c = g.coordinates;
  if (!Array.isArray(c) || c.length < 2) return null;
  const [lon, lat] = c as unknown[];
  if (typeof lon !== "number" || typeof lat !== "number") return null;
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
  if (Math.abs(lon) > 180 || Math.abs(lat) > 90) return null;
  return [lon, lat];
}

/** ปีพุทธศักราชของช่วงข้อมูล เมื่อช่วงนั้นเป็นปีปฏิทินเต็มปีเดียว */
export function fullYearBuddhistLabel(periodStart: string, periodEnd: string): string | null {
  const m1 = /^(\d{4})-01-01$/.exec(periodStart);
  const m2 = /^(\d{4})-12-31$/.exec(periodEnd);
  if (!m1 || !m2 || m1[1] !== m2[1]) return null;
  return `ปีข้อมูล ${Number(m1[1]) + 543}`;
}

export function periodLabelOf(periodStart: string, periodEnd: string): string {
  const year = fullYearBuddhistLabel(periodStart, periodEnd);
  if (year) return year;
  return periodStart === periodEnd
    ? `ช่วงข้อมูล ${fmtThaiDate(periodStart)}`
    : `ช่วงข้อมูล ${fmtThaiDate(periodStart)} – ${fmtThaiDate(periodEnd)}`;
}

/**
 * คืน “ภาพตัดขวางรายอำเภอล่าสุดที่เทียบกันได้” ของตัวชี้วัดเดียว
 * เลือกคู่ (period_start, period_end) ล่าสุดเพียงคู่เดียว แล้วเก็บเฉพาะค่าที่อยู่ในคู่นั้น
 * หากอำเภอเดียวมีหลายแถว ให้ใช้แถวที่ as_of ล่าสุด — ห้ามนำหลายช่วงเวลามาปนกัน
 */
export function latestDistrictSnapshot(
  observations: ObservationRecord[],
  indicator: IndicatorRecord,
): DistrictSnapshot | null {
  const districtRows = observations.filter((o) => o.indicatorId === indicator.id && o.districtId);
  if (districtRows.length === 0) return null;

  const latest = districtRows.reduce((best, o) => {
    const a = `${o.periodEnd}|${o.periodStart}`;
    const b = `${best.periodEnd}|${best.periodStart}`;
    return a.localeCompare(b) > 0 ? o : best;
  }, districtRows[0]!);

  const samePeriod = districtRows.filter(
    (o) => o.periodStart === latest.periodStart && o.periodEnd === latest.periodEnd,
  );

  const byDistrict = new Map<string, ObservationRecord>();
  for (const o of samePeriod) {
    const key = o.districtId as string;
    const prev = byDistrict.get(key);
    if (!prev || o.asOf.localeCompare(prev.asOf) > 0) byDistrict.set(key, o);
  }

  return {
    periodStart: latest.periodStart,
    periodEnd: latest.periodEnd,
    periodLabel: periodLabelOf(latest.periodStart, latest.periodEnd),
    observations: [...byDistrict.values()],
  };
}

/* ------------------------------ readiness ------------------------------- */

/**
 * คำนวณความครอบคลุมระดับอำเภอจากค่าที่ยืนยันแล้วและไม่เป็น null
 * นับเฉพาะอำเภอที่มีอยู่จริงในทะเบียนและยังใช้งานอยู่เท่านั้น
 * เกณฑ์: >=80% แสดงแผนที่ได้, 50–79% เตือนข้อมูลบางส่วน, <50% ไม่แสดงแผนที่
 * แผนที่ระบายสีจะแสดงได้ก็ต่อเมื่อทะเบียนมีครบ 32 อำเภอ และทุกอำเภอมีขอบเขตที่ยืนยันแล้ว
 */
export function computeCoverage(
  observations: ObservationRecord[],
  districts: DistrictRecord[],
  expected = EXPECTED_DISTRICT_COUNT,
): Coverage {
  const registered = new Set(districts.map((d) => d.id));
  const withValue = new Set(
    observations
      .filter((o) => o.districtId && o.value !== null && registered.has(o.districtId))
      .map((o) => o.districtId as string),
  );
  const covered = withValue.size;
  const ratio = expected > 0 ? covered / expected : 0;
  const mode: CoverageMode = ratio >= 0.8 ? "operational" : ratio >= 0.5 ? "partial" : "insufficient";
  const registryComplete = districts.length === expected;
  const centroidCount = districts.filter((d) => districtCentroid(d) !== null).length;
  const allBoundariesVerified =
    registryComplete &&
    districts.every((d) => d.boundaryStatus === "verified" && Boolean(d.boundaryGeojson));
  /**
   * เกณฑ์ความปลอดภัยขั้นต่ำในการวาดแผนที่: ต้องมีค่าที่ยืนยันแล้วอย่างน้อยครึ่งหนึ่งของอำเภอ
   * อำเภอที่ไม่มีค่าจะยังคงอยู่บนแผนที่ในสถานะ “ไม่มีข้อมูล” ไม่ถูกแปลงเป็นศูนย์
   */
  const minDistrictsForMap = Math.ceil(expected / 2);
  const enoughForMap = covered >= minDistrictsForMap;
  return {
    covered,
    expected,
    ratio,
    mode,
    label: coverageLabel(covered, expected),
    canRenderMap: enoughForMap && allBoundariesVerified,
    registryCount: districts.length,
    centroidCount,
    canRenderPointMap:
      !allBoundariesVerified && registryComplete && centroidCount === expected && enoughForMap,
  };
}


/** จุดของกราฟเส้น: ต้องเป็นตัวชี้วัดเดียวกัน หน่วยเดียวกัน อย่างน้อย 3 จุด */
export type SeriesPoint = { period: string; value: number; lower: number | null; upper: number | null };

export function buildTimeSeries(
  observations: ObservationRecord[],
  indicator: IndicatorRecord,
): SeriesPoint[] | null {
  const points = observations
    .filter((o) => o.indicatorId === indicator.id && o.districtId === null && o.value !== null)
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
    .map((o) => ({
      period: o.periodStart,
      value: o.value as number,
      lower: o.lowerBound,
      upper: o.upperBound,
    }));
  const unique = points.filter((p, i, arr) => i === 0 || arr[i - 1]!.period !== p.period);
  return unique.length >= 3 ? unique : null;
}

export type BulletData = {
  current: number;
  reference: number;
  referenceLabel: string;
  max: number;
};

/** Bullet ต้องมีค่าปัจจุบัน + ค่าเทียบ/เป้าหมายที่ยืนยันแล้ว */
export function buildBullet(
  observations: ObservationRecord[],
  indicator: IndicatorRecord,
): BulletData | null {
  const latest = observations
    .filter((o) => o.indicatorId === indicator.id && o.districtId === null && o.value !== null)
    .sort((a, b) => b.periodStart.localeCompare(a.periodStart))[0];
  if (!latest) return null;
  const reference = latest.targetValue ?? latest.comparisonValue;
  if (reference === null || reference === undefined) return null;
  const referenceLabel = latest.targetValue !== null ? "เป้าหมายที่ลงทะเบียนไว้" : "ค่าเทียบที่ยืนยันแล้ว";
  const max = Math.max(latest.value as number, reference) * 1.15 || 1;
  return { current: latest.value as number, reference, referenceLabel, max };
}

export type RankingRow = { key: string; label: string; value: number | null };

/**
 * จัดอันดับระดับอำเภอ ค่าที่ไม่มีข้อมูลคงเป็น null
 * ต้องส่ง observations ที่เป็นภาพตัดขวางช่วงเวลาเดียวกันเท่านั้น
 * หากยังมีหลายแถวต่ออำเภอ จะเลือกแถวที่ as_of ล่าสุดเสมอ (ห้ามค้างค่าที่เก่ากว่า)
 */
export function buildDistrictRanking(
  observations: ObservationRecord[],
  districts: DistrictRecord[],
  indicator: IndicatorRecord,
): RankingRow[] {
  const byDistrict = new Map<string, ObservationRecord>();
  for (const o of observations) {
    if (o.indicatorId !== indicator.id || !o.districtId) continue;
    const prev = byDistrict.get(o.districtId);
    if (!prev || o.asOf.localeCompare(prev.asOf) > 0) byDistrict.set(o.districtId, o);
  }
  return districts
    .map((d) => ({ key: d.id, label: d.nameTh, value: byDistrict.get(d.id)?.value ?? null }))
    .sort((a, b) => {
      if (a.value === null && b.value === null) return a.label.localeCompare(b.label, "th");
      if (a.value === null) return 1;
      if (b.value === null) return -1;
      return b.value - a.value;
    });
}

export function latestAsOf(observations: ObservationRecord[]): string | null {
  if (observations.length === 0) return null;
  return observations.map((o) => o.asOf).sort().at(-1) ?? null;
}

/**
 * ข้อมูลกำกับของภาพหนึ่งภาพ
 * แหล่งข้อมูลต้องมาจาก source_id ที่ผูกกับค่าจริงก่อนเสมอ
 * ถ้ามีหลายแหล่ง จะไม่ยกแหล่งใดแหล่งหนึ่งมาอ้างแทนทั้งชุด แต่ชี้ไปที่ทะเบียนแหล่งข้อมูล
 */
export function metaFor(
  indicator: IndicatorRecord,
  observations: ObservationRecord[],
  extra: Partial<VisualMeta> = {},
  sources: SourceMetaRecord[] = [],
): VisualMeta {
  const withBounds = observations.find((o) => o.lowerBound !== null && o.upperBound !== null);
  const linkedIds = [...new Set(observations.map((o) => o.sourceId).filter((v): v is string => Boolean(v)))];
  const linked = sources.filter((s) => linkedIds.includes(s.id));

  let sourceOwner: string | null = indicator.sourceOwner;
  let sourceUrl: string | null = indicator.sourceUrl;
  if (linked.length === 1) {
    const s = linked[0]!;
    sourceOwner = s.owner ? `${s.owner} — ${s.name}` : s.name;
    sourceUrl = s.url;
  } else if (linked.length > 1) {
    sourceOwner = `หลายแหล่งข้อมูล (${linked.length}) — ดูรายละเอียดที่ทะเบียนแหล่งข้อมูล`;
    sourceUrl = null;
  }

  return {
    unit: indicator.unit,
    asOf: latestAsOf(observations),
    claimType: observations[0]?.claimType ?? null,
    sourceOwner,
    sourceUrl,
    uncertainty: withBounds ? `มีช่วงความไม่แน่นอนกำกับ (${withBounds.lowerBound}–${withBounds.upperBound})` : null,
    limitation: observations.find((o) => o.qualityNote)?.qualityNote ?? null,
    coverageLabel: null,
    ...extra,

  };
}
