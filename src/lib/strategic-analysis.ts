/**
 * ชั้นคำนวณเชิงยุทธศาสตร์แบบกำหนดผลได้แน่นอน (deterministic) จากข้อมูลที่ยืนยันแล้วเท่านั้น
 * กฎเหล็ก:
 *  - ใช้เฉพาะ indicator ที่ active และ observation ที่ quality_status = 'verified'
 *  - หนึ่งตัวชี้วัดใช้ภาพตัดขวาง (period_start, period_end) ล่าสุดเพียงชุดเดียว ห้ามปนช่วงเวลา
 *  - ค่าที่ไม่มีข้อมูลคง null เสมอ ห้ามแปลงเป็น 0
 *  - ไม่มีการเรียก AI/LLM ในชั้นนี้
 */

import {
  latestDistrictSnapshot,
  type DistrictRecord,
  type IndicatorRecord,
  type SourceMetaRecord,
  type VerifiedBundle,
} from "@/lib/verified-viz";

/* ------------------------------ นิยามการวัด ------------------------------ */

export type MeasureDim =
  | "population"
  | "industry"
  | "agriculture"
  | "tourism"
  | "services"
  | "pressure";

export type MeasureSpec = {
  key: string;
  label: string;
  unit: string;
  /** ตัวชี้วัดตั้งต้น (ตัวตั้ง) */
  numerator: string;
  /** ตัวหารที่ลงทะเบียนไว้ (ถ้ามี = ค่าที่คำนวณขึ้น) */
  denominator?: string;
  /** ตัวคูณหลังหาร เช่น 100000 = ต่อประชากรแสนคน */
  factor?: number;
  dimension: MeasureDim;
  /** ใช้เป็นองค์ประกอบของแกนศักยภาพ */
  opportunity?: boolean;
  /** ใช้เป็นองค์ประกอบของแกนแรงกดดัน */
  risk?: boolean;
};

export const MEASURE_SPECS: MeasureSpec[] = [
  // ประชากรและแรงงาน
  {
    key: "population-density",
    label: "ความหนาแน่นประชากรทะเบียน",
    unit: "คน/ตร.กม.",
    numerator: "registered-population-density",
    dimension: "population",
    opportunity: true,
  },
  {
    key: "working-age-population",
    label: "ประชากรวัยแรงงาน อายุ 15–59 ปี",
    unit: "คน",
    numerator: "population-age-15-59",
    dimension: "population",
    opportunity: true,
  },
  // ฐานอุตสาหกรรม
  {
    key: "industrial-establishment-density",
    label: "ความหนาแน่นสถานประกอบการอุตสาหกรรม",
    unit: "แห่ง/100 ตร.กม.",
    numerator: "industrial-establishment-density",
    dimension: "industry",
    opportunity: true,
  },
  {
    key: "industrial-workers-per-1k-working-age",
    label: "คนงานอุตสาหกรรมต่อประชากรวัยแรงงาน 1,000 คน",
    unit: "คน/1,000 คนวัยแรงงาน",
    numerator: "industrial-workers-derived-total",
    denominator: "population-age-15-59",
    factor: 1000,
    dimension: "industry",
    opportunity: true,
  },
  // ฐานเกษตร
  {
    key: "rice-area-per-sqkm",
    label: "เนื้อที่ข้าวนาปีต่อพื้นที่อำเภอ",
    unit: "ไร่/ตร.กม.",
    numerator: "in-season-rice-area-rai",
    denominator: "district-area-sqkm",
    dimension: "agriculture",
  },
  {
    key: "cassava-area-per-sqkm",
    label: "เนื้อที่มันสำปะหลังต่อพื้นที่อำเภอ",
    unit: "ไร่/ตร.กม.",
    numerator: "cassava-area-rai",
    denominator: "district-area-sqkm",
    dimension: "agriculture",
  },
  {
    key: "corn-area-per-sqkm",
    label: "เนื้อที่ข้าวโพดเลี้ยงสัตว์ต่อพื้นที่อำเภอ",
    unit: "ไร่/ตร.กม.",
    numerator: "feed-corn-area-rai",
    denominator: "district-area-sqkm",
    dimension: "agriculture",
  },
  {
    key: "sugarcane-area-per-sqkm",
    label: "เนื้อที่อ้อยโรงงานต่อพื้นที่อำเภอ",
    unit: "ไร่/ตร.กม.",
    numerator: "sugarcane-area-rai",
    denominator: "district-area-sqkm",
    dimension: "agriculture",
  },
  {
    key: "cattle-per-sqkm",
    label: "จำนวนโคต่อพื้นที่อำเภอ",
    unit: "ตัว/ตร.กม.",
    numerator: "cattle-count",
    denominator: "district-area-sqkm",
    dimension: "agriculture",
  },
  {
    key: "pig-per-sqkm",
    label: "จำนวนสุกรต่อพื้นที่อำเภอ",
    unit: "ตัว/ตร.กม.",
    numerator: "pig-count",
    denominator: "district-area-sqkm",
    dimension: "agriculture",
  },
  // ท่องเที่ยว — ใช้จำนวนแหล่งท่องเที่ยวเป็นหลัก เพราะผู้มาเยือนไม่ใช่ประชากรทะเบียน
  // ค่าต่อหัวอย่างเดียวจะกดอำเภอที่ประชากรมากแต่เป็นปลายทางหลัก (เช่น ปากช่อง) ลงไปกลางตาราง
  {
    key: "attractions-count",
    label: "แหล่งท่องเที่ยวที่ขึ้นทะเบียน",
    unit: "แห่ง",
    numerator: "registered-tourist-attraction-count",
    dimension: "tourism",
    opportunity: true,
  },
  {
    key: "attractions-per-100k",
    label: "แหล่งท่องเที่ยวที่ขึ้นทะเบียนต่อประชากรแสนคน",
    unit: "แห่ง/แสนคน",
    numerator: "registered-tourist-attraction-count",
    denominator: "registered-population-total",
    factor: 100000,
    dimension: "tourism",
  },
  // บริการสุขภาพ
  {
    key: "health-facilities-per-10k",
    label: "สถานพยาบาลต่อประชากรหมื่นคน",
    unit: "แห่ง/หมื่นคน",
    numerator: "health-facility-count",
    denominator: "registered-population-total",
    factor: 10000,
    dimension: "services",
    opportunity: true,
  },
  // แรงกดดันและความเสี่ยง
  {
    key: "road-deaths-per-100k",
    label: "ผู้เสียชีวิตจากอุบัติเหตุทางถนนต่อประชากรแสนคน",
    unit: "คน/แสนคน",
    numerator: "road-traffic-deaths",
    denominator: "registered-population-total",
    factor: 100000,
    dimension: "pressure",
    risk: true,
  },
  {
    key: "road-accidents-per-100k",
    label: "อุบัติเหตุทางถนนสะสมต่อประชากรแสนคน",
    unit: "ครั้ง/แสนคน",
    numerator: "road-accident-count-ytd-2569",
    denominator: "registered-population-total",
    factor: 100000,
    dimension: "pressure",
    risk: true,
  },
  {
    key: "road-injuries-per-100k",
    label: "ผู้บาดเจ็บจากอุบัติเหตุทางถนนสะสมต่อประชากรแสนคน",
    unit: "คน/แสนคน",
    numerator: "road-injury-count-ytd-2569",
    denominator: "registered-population-total",
    factor: 100000,
    dimension: "pressure",
    risk: true,
  },
  {
    key: "drought-risk-villages",
    label: "หมู่บ้านเสี่ยงภัยแล้ง",
    unit: "หมู่บ้าน",
    numerator: "drought-risk-village-count",
    dimension: "pressure",
    risk: true,
  },
  {
    key: "elderly-share",
    label: "สัดส่วนผู้สูงอายุ 60 ปีขึ้นไป",
    unit: "%",
    numerator: "elderly-share-percent",
    dimension: "pressure",
    risk: true,
  },
];

export const DIMENSION_LABELS: Record<MeasureDim, string> = {
  population: "ประชากรและแรงงาน",
  industry: "ฐานอุตสาหกรรม",
  agriculture: "ฐานเกษตร",
  tourism: "ท่องเที่ยว",
  services: "บริการสุขภาพ",
  pressure: "แรงกดดันและความเสี่ยง",
};

export const DIMENSION_ORDER: MeasureDim[] = [
  "population",
  "industry",
  "agriculture",
  "tourism",
  "services",
  "pressure",
];

/* ------------------------------ ชุดข้อมูลวัด ----------------------------- */

export type IndicatorSlice = {
  indicator: IndicatorRecord;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  asOf: string | null;
  values: Map<string, number>;
  sourceOwner: string | null;
  sourceUrl: string | null;
  qualityNote: string | null;
};

export type Measure = {
  spec: MeasureSpec;
  label: string;
  unit: string;
  derived: boolean;
  /** คำอธิบายสูตรที่ใช้จริง */
  transformation: string;
  /** ช่วงเวลาของตัวชี้วัดที่เกี่ยวข้องทั้งหมด (อาจต่างช่วงกันเมื่อเป็นค่าคำนวณ) */
  periods: { indicatorLabel: string; periodLabel: string }[];
  mixedPeriods: boolean;
  sources: { label: string; url: string | null }[];
  qualityNotes: string[];
  /** ค่าจริงรายอำเภอ (มีเฉพาะอำเภอที่คำนวณได้ครบ) */
  values: Map<string, number>;
  /** ตำแหน่งเปอร์เซ็นไทล์ภายในจังหวัด 0–100 */
  percentiles: Map<string, number>;
  coverage: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

function sliceOf(bundle: VerifiedBundle, code: string): IndicatorSlice | null {
  const indicator = bundle.indicators.find((i) => i.code === code);
  if (!indicator) return null;
  const snap = latestDistrictSnapshot(bundle.observations, indicator);
  if (!snap) return null;
  const values = new Map<string, number>();
  for (const o of snap.observations) {
    if (o.districtId && o.value !== null) values.set(o.districtId, o.value);
  }
  if (values.size === 0) return null;
  const sourceIds = [...new Set(snap.observations.map((o) => o.sourceId).filter(Boolean))] as string[];
  const linked: SourceMetaRecord[] = bundle.sources.filter((s) => sourceIds.includes(s.id));
  const one = linked.length === 1 ? linked[0]! : null;
  return {
    indicator,
    periodLabel: snap.periodLabel,
    periodStart: snap.periodStart,
    periodEnd: snap.periodEnd,
    asOf: snap.observations.map((o) => o.asOf).sort().at(-1) ?? null,
    values,
    sourceOwner: one ? (one.owner ? `${one.owner} — ${one.name}` : one.name) : indicator.sourceOwner,
    sourceUrl: one ? one.url : indicator.sourceUrl,
    qualityNote: snap.observations.find((o) => o.qualityNote)?.qualityNote ?? null,
  };
}

/**
 * เปอร์เซ็นไทล์ภายในจังหวัดด้วยอันดับเฉลี่ยเมื่อค่าเท่ากัน (midrank)
 * สูตร: (อันดับเฉลี่ย − 0.5) / n × 100
 */
export function percentileRanks(values: Map<string, number>): Map<string, number> {
  const entries = [...values.entries()].sort((a, b) => a[1] - b[1]);
  const n = entries.length;
  const out = new Map<string, number>();
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && entries[j + 1]![1] === entries[i]![1]) j += 1;
    const midrank = (i + j) / 2 + 1;
    const pct = ((midrank - 0.5) / n) * 100;
    for (let k = i; k <= j; k += 1) out.set(entries[k]![0], round2(pct));
    i = j + 1;
  }
  return out;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

export function buildMeasures(bundle: VerifiedBundle): Measure[] {
  const out: Measure[] = [];
  for (const spec of MEASURE_SPECS) {
    const num = sliceOf(bundle, spec.numerator);
    if (!num) continue;
    const den = spec.denominator ? sliceOf(bundle, spec.denominator) : null;
    if (spec.denominator && !den) continue;

    const values = new Map<string, number>();
    if (!den) {
      for (const [d, v] of num.values) values.set(d, v);
    } else {
      for (const [d, v] of num.values) {
        const dv = den.values.get(d);
        if (dv === undefined || dv === 0) continue; // ไม่มีตัวหาร = ไม่มีข้อมูล ห้ามใส่ 0
        values.set(d, round2((v / dv) * (spec.factor ?? 1)));
      }
    }
    if (values.size === 0) continue;

    const periods = [{ indicatorLabel: num.indicator.nameTh, periodLabel: num.periodLabel }];
    if (den) periods.push({ indicatorLabel: den.indicator.nameTh, periodLabel: den.periodLabel });
    const mixedPeriods = Boolean(
      den && (den.periodStart !== num.periodStart || den.periodEnd !== num.periodEnd),
    );

    const sources = [
      { label: num.sourceOwner ?? num.indicator.nameTh, url: num.sourceUrl },
      ...(den ? [{ label: den.sourceOwner ?? den.indicator.nameTh, url: den.sourceUrl }] : []),
    ].filter((s, i, arr) => arr.findIndex((x) => x.label === s.label) === i);

    const transformation = den
      ? `${num.indicator.nameTh} ÷ ${den.indicator.nameTh}${spec.factor ? ` × ${spec.factor.toLocaleString("th-TH")}` : ""}`
      : `ค่าที่รายงานโดยตรง (ไม่มีการแปลงหน่วย)`;

    out.push({
      spec,
      label: spec.label,
      unit: spec.unit,
      derived: Boolean(den),
      transformation,
      periods,
      mixedPeriods,
      sources,
      qualityNotes: [num.qualityNote, den?.qualityNote ?? null].filter((v): v is string => Boolean(v)),
      values,
      percentiles: percentileRanks(values),
      coverage: values.size,
    });
  }
  return out;
}

/* --------------------------- โปรไฟล์รายอำเภอ ---------------------------- */

export type DimensionScore = {
  dimension: MeasureDim;
  label: string;
  score: number | null;
  available: number;
  total: number;
  parts: {
    measure: Measure;
    value: number | null;
    percentile: number | null;
  }[];
};

export function districtProfile(measures: Measure[], districtId: string): DimensionScore[] {
  return DIMENSION_ORDER.map((dim) => {
    const list = measures.filter((m) => m.spec.dimension === dim);
    const parts = list.map((m) => ({
      measure: m,
      value: m.values.get(districtId) ?? null,
      percentile: m.percentiles.get(districtId) ?? null,
    }));
    const pcts = parts.map((p) => p.percentile).filter((v): v is number => v !== null);
    const score = median(pcts);
    return {
      dimension: dim,
      label: DIMENSION_LABELS[dim],
      score: score === null ? null : round2(score),
      available: pcts.length,
      total: list.length,
      parts,
    };
  });
}

export type DimensionRank = { rank: number; of: number };

/**
 * อันดับของอำเภอในแต่ละด้าน เทียบกับอำเภอที่มีคะแนนด้านนั้น (1 = ค่าสูงสุด)
 * ใช้อันดับแบบแข่งขัน: อำเภอที่คะแนนเท่ากันได้อันดับเดียวกัน (1 + จำนวนอำเภอที่คะแนนสูงกว่า)
 * ใช้ฟังก์ชันนี้ที่เดียวทั้งเว็บ เพื่อให้อันดับในหน้าภาพรวมและหน้าอำเภอตรงกันเสมอ
 */
export function districtRanks(
  measures: Measure[],
  districtIds: string[],
  districtId: string,
): Map<MeasureDim, DimensionRank> {
  const all = districtIds.map((id) => districtProfile(measures, id));
  const mine = districtProfile(measures, districtId);
  const out = new Map<MeasureDim, DimensionRank>();
  for (const axis of mine) {
    if (axis.score === null) continue;
    const scores = all
      .map((p) => p.find((x) => x.dimension === axis.dimension)?.score ?? null)
      .filter((v): v is number => v !== null);
    out.set(axis.dimension, {
      rank: 1 + scores.filter((s) => s > (axis.score as number)).length,
      of: scores.length,
    });
  }
  return out;
}

/* ------------------------ เมทริกซ์โอกาส–ความเสี่ยง ----------------------- */

export const MIN_AXIS_MEASURES = 2;

export type MatrixPoint = {
  districtId: string;
  name: string;
  opportunity: number;
  risk: number;
  opportunityParts: { label: string; value: number; unit: string; percentile: number }[];
  riskParts: { label: string; value: number; unit: string; percentile: number }[];
  missing: string[];
  quadrant: QuadrantKey;
};

export type QuadrantKey = "grow" | "manage" | "strengthen" | "seed";

export const QUADRANT_LABELS: Record<QuadrantKey, string> = {
  grow: "ศักยภาพสูง / แรงกดดันต่ำ — เร่งต่อยอด",
  manage: "ศักยภาพสูง / แรงกดดันสูง — โตพร้อมคุมความเสี่ยง",
  strengthen: "ศักยภาพต่ำ / แรงกดดันสูง — เร่งเสริมฐาน",
  seed: "ศักยภาพต่ำ / แรงกดดันต่ำ — สร้างโอกาสเฉพาะพื้นที่",
};

export type MatrixResult = {
  points: MatrixPoint[];
  medianOpportunity: number;
  medianRisk: number;
  opportunityMeasures: Measure[];
  riskMeasures: Measure[];
  excluded: { name: string; reason: string }[];
};

export function buildMatrix(measures: Measure[], districts: DistrictRecord[]): MatrixResult | null {
  const opp = measures.filter((m) => m.spec.opportunity);
  const risk = measures.filter((m) => m.spec.risk);
  if (opp.length < MIN_AXIS_MEASURES || risk.length < MIN_AXIS_MEASURES) return null;

  const excluded: { name: string; reason: string }[] = [];
  const raw: Omit<MatrixPoint, "quadrant">[] = [];

  for (const d of districts) {
    const collect = (list: Measure[]) =>
      list
        .map((m) => {
          const value = m.values.get(d.id);
          const percentile = m.percentiles.get(d.id);
          return value === undefined || percentile === undefined
            ? null
            : { label: m.label, value, unit: m.unit, percentile };
        })
        .filter((v): v is { label: string; value: number; unit: string; percentile: number } => v !== null);

    const oParts = collect(opp);
    const rParts = collect(risk);
    const missing = [...opp, ...risk].filter((m) => !m.values.has(d.id)).map((m) => m.label);

    if (oParts.length < MIN_AXIS_MEASURES || rParts.length < MIN_AXIS_MEASURES) {
      excluded.push({
        name: d.nameTh,
        reason: `มีองค์ประกอบไม่พอ (ศักยภาพ ${oParts.length}, แรงกดดัน ${rParts.length} จากที่ต้องมีอย่างน้อยแกนละ ${MIN_AXIS_MEASURES})`,
      });
      continue;
    }

    raw.push({
      districtId: d.id,
      name: d.nameTh,
      opportunity: round2(median(oParts.map((p) => p.percentile))!),
      risk: round2(median(rParts.map((p) => p.percentile))!),
      opportunityParts: oParts,
      riskParts: rParts,
      missing,
    });
  }

  if (raw.length === 0) return null;
  const mo = round2(median(raw.map((p) => p.opportunity))!);
  const mr = round2(median(raw.map((p) => p.risk))!);

  const points: MatrixPoint[] = raw.map((p) => ({
    ...p,
    quadrant:
      p.opportunity >= mo
        ? p.risk >= mr
          ? "manage"
          : "grow"
        : p.risk >= mr
          ? "strengthen"
          : "seed",
  }));

  return {
    points,
    medianOpportunity: mo,
    medianRisk: mr,
    opportunityMeasures: opp,
    riskMeasures: risk,
    excluded,
  };
}

/** ประเด็นที่ควรตรวจต่อ — กฎตายตัว ไม่ใช่ข้อสรุปเชิงเหตุ–ผลและไม่ใช่คำสั่งเชิงนโยบาย */
export function checkPoints(point: MatrixPoint): string[] {
  const out: string[] = [];
  const top = (parts: { label: string; percentile: number }[], n = 1) =>
    [...parts].sort((a, b) => b.percentile - a.percentile).slice(0, n);

  if (point.quadrant === "grow") {
    out.push(`ตรวจว่าฐานที่แข็งอยู่แล้ว (${top(point.opportunityParts)[0]?.label ?? "-"}) มีข้อจำกัดด้านโครงสร้างพื้นฐานหรือแรงงานหรือไม่`);
  }
  if (point.quadrant === "manage" || point.quadrant === "strengthen") {
    const r = top(point.riskParts)[0];
    if (r) out.push(`ตรวจรายละเอียดของ “${r.label}” ในระดับตำบล/ช่วงเวลา ว่าค่ากระจุกตัวที่ใด`);
  }
  if (point.quadrant === "strengthen" || point.quadrant === "seed") {
    const low = [...point.opportunityParts].sort((a, b) => a.percentile - b.percentile)[0];
    if (low) out.push(`ตรวจสาเหตุเชิงข้อมูลของ “${low.label}” ที่อยู่ในกลุ่มต่ำของจังหวัด (อาจเป็นข้อจำกัดของข้อมูลต้นทาง)`);
  }
  if (point.missing.length > 0) {
    out.push(`เติมข้อมูลที่ยังขาด ${point.missing.length} รายการ ก่อนใช้ผลนี้ประกอบการตัดสินใจที่มีผลกระทบสูง`);
  }
  out.push("ทุกข้อเป็นประเด็นตรวจสอบเชิงข้อมูล ไม่ใช่ข้อสรุปเชิงสาเหตุและไม่ใช่คำสั่งเชิงนโยบาย");
  return out;
}

/* ---------------------------- Spearman rho ------------------------------ */

export const MIN_PAIRS = 16;

export type CorrelationResult = {
  n: number;
  rho: number | null;
  direction: "positive" | "negative" | "none" | null;
  strength: string | null;
  pairs: { districtId: string; x: number; y: number }[];
};

function midranks(values: number[]): number[] {
  const idx = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1]![0] === idx[i]![0]) j += 1;
    const r = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) ranks[idx[k]![1]] = r;
    i = j + 1;
  }
  return ranks;
}

export function strengthLabel(rho: number): string {
  const a = Math.abs(rho);
  if (a < 0.2) return "แทบไม่มีความสัมพันธ์เชิงอันดับ";
  if (a < 0.4) return "ความสัมพันธ์เชิงอันดับระดับอ่อน";
  if (a < 0.6) return "ความสัมพันธ์เชิงอันดับระดับปานกลาง";
  if (a < 0.8) return "ความสัมพันธ์เชิงอันดับระดับค่อนข้างสูง";
  return "ความสัมพันธ์เชิงอันดับระดับสูง";
}

/** Spearman rank correlation แบบ complete case และใช้อันดับเฉลี่ยเมื่อค่าเท่ากัน */
export function spearman(a: Measure, b: Measure): CorrelationResult {
  const pairs: { districtId: string; x: number; y: number }[] = [];
  for (const [d, x] of a.values) {
    const y = b.values.get(d);
    if (y === undefined) continue;
    pairs.push({ districtId: d, x, y });
  }
  const n = pairs.length;
  if (n < 3) return { n, rho: null, direction: null, strength: null, pairs };

  const rx = midranks(pairs.map((p) => p.x));
  const ry = midranks(pairs.map((p) => p.y));
  const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const mx = mean(rx);
  const my = mean(ry);
  let cov = 0;
  let vx = 0;
  let vy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = rx[i]! - mx;
    const dy = ry[i]! - my;
    cov += dx * dy;
    vx += dx * dx;
    vy += dy * dy;
  }
  if (vx === 0 || vy === 0) return { n, rho: null, direction: null, strength: null, pairs };
  const rho = round2(cov / Math.sqrt(vx * vy));
  return {
    n,
    rho,
    direction: rho > 0 ? "positive" : rho < 0 ? "negative" : "none",
    strength: strengthLabel(rho),
    pairs,
  };
}

/** คู่ที่ขึ้นต่อกันเชิงกลไก ห้ามนำมาเสนอเป็นคู่น่าตรวจต่อ */
const MECHANICAL_PAIRS: [string, string][] = [
  ["population-density", "working-age-population"],
  ["road-deaths-per-100k", "road-accidents-per-100k"],
  ["road-accidents-per-100k", "road-injuries-per-100k"],
  ["road-deaths-per-100k", "road-injuries-per-100k"],
  ["industrial-establishment-density", "industrial-workers-per-1k-working-age"],
];

function isMechanical(a: Measure, b: Measure): boolean {
  if (a.spec.numerator === b.spec.numerator) return true;
  if (a.spec.dimension === b.spec.dimension && a.spec.dimension === "agriculture") return false;
  return MECHANICAL_PAIRS.some(
    ([x, y]) => (a.spec.key === x && b.spec.key === y) || (a.spec.key === y && b.spec.key === x),
  );
}

export type PairSuggestion = {
  a: Measure;
  b: Measure;
  rho: number;
  n: number;
};

/** คู่น่าตรวจต่อ เลือกแบบกำหนดผลได้แน่นอน: ข้ามหมวด, n >= MIN_PAIRS, เรียงตาม |rho| แล้วชื่อคีย์ */
export function suggestedPairs(measures: Measure[], limit = 5): PairSuggestion[] {
  const out: PairSuggestion[] = [];
  for (let i = 0; i < measures.length; i += 1) {
    for (let j = i + 1; j < measures.length; j += 1) {
      const a = measures[i]!;
      const b = measures[j]!;
      if (a.spec.dimension === b.spec.dimension) continue;
      if (isMechanical(a, b)) continue;
      const r = spearman(a, b);
      if (r.rho === null || r.n < MIN_PAIRS) continue;
      out.push({ a, b, rho: r.rho, n: r.n });
    }
  }
  return out
    .sort((x, y) => {
      const d = Math.abs(y.rho) - Math.abs(x.rho);
      if (d !== 0) return d;
      return `${x.a.spec.key}|${x.b.spec.key}`.localeCompare(`${y.a.spec.key}|${y.b.spec.key}`);
    })
    .slice(0, limit);
}

export function eligibleForCorrelation(measures: Measure[]): Measure[] {
  return measures.filter((m) => m.values.size >= MIN_PAIRS);
}

/* ------------------------- การแปลผลเชิงพรรณนา (MC-INTERP-01) -------------------------
 * แม่แบบภาษาถูกเลือกด้วยกฎตายตัวจากค่าที่ยืนยันแล้ว ไม่มีการเรียก LLM ขณะแสดงผล
 */

export type InterpTag = "fact" | "analysis" | "ai";

export type InterpItem = { text: string; tag: InterpTag };

export type Interpretation = {
  how: string[];
  what: InterpItem[];
  why: string[];
  who: string[];
  next: InterpItem[];
  methodCodes: string[];
};

const fmt = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 2 });

/** A) โปรไฟล์ยุทธศาสตร์รายอำเภอ */
export function interpretProfile(districtName: string, profile: DimensionScore[]): Interpretation {
  const capacity = profile.filter((d) => d.dimension !== "pressure");
  const pressure = profile.find((d) => d.dimension === "pressure") ?? null;
  const scored = capacity.filter((d): d is DimensionScore & { score: number } => d.score !== null);
  const top = [...scored].sort((a, b) => b.score - a.score)[0] ?? null;
  const low = [...scored].sort((a, b) => a.score - b.score)[0] ?? null;
  const capMedian = scored.length > 0 ? median(scored.map((d) => d.score)) : null;

  const what: InterpItem[] = [];
  if (top) {
    what.push({
      tag: "fact",
      text: `ด้านที่อำเภอ${districtName} มีความเข้มข้นเชิงเปรียบเทียบสูงสุดคือ ${top.label} ที่ ${fmt(top.score)} จาก 100 (ใช้ข้อมูล ${top.available}/${top.total} รายการ)`,
    });
  }
  if (low && (!top || low.dimension !== top.dimension)) {
    what.push({
      tag: "fact",
      text: `ด้านที่อยู่ในตำแหน่งเชิงเปรียบเทียบต่ำสุดคือ ${low.label} ที่ ${fmt(low.score)} จาก 100 (ใช้ข้อมูล ${low.available}/${low.total} รายการ)`,
    });
  }
  if (pressure) {
    what.push({
      tag: "fact",
      text:
        pressure.score === null
          ? `ด้านแรงกดดันและความเสี่ยง: ไม่มีข้อมูลเพียงพอในระบบ (คงสถานะไม่มีข้อมูล ไม่ใช่ศูนย์)`
          : `ด้านแรงกดดันและความเสี่ยงอยู่ที่ ${fmt(pressure.score)} จาก 100 — ค่าสูงหมายถึงความเข้มข้นของปัญหาสูงเมื่อเทียบภายในจังหวัด ไม่ใช่ผลงานที่ดี`,
    });
  }
  const noData = profile.filter((d) => d.score === null).map((d) => d.label);
  if (noData.length > 0) {
    what.push({ tag: "fact", text: `ด้านที่ยังไม่มีข้อมูลพอ: ${noData.join(" · ")}` });
  }

  const highCap = capMedian !== null && capMedian >= 50;
  const highPress = pressure?.score !== null && pressure !== null && (pressure.score ?? 0) >= 50;

  const next: InterpItem[] = [];
  if (capMedian === null || pressure?.score === null) {
    next.push({
      tag: "ai",
      text: "ข้อมูลยังไม่ครบทุกด้าน ควรเติมข้อมูลที่ขาดก่อนใช้ผลนี้ประกอบการตัดสินใจที่มีผลกระทบสูง",
    });
  } else if (highCap && !highPress) {
    next.push({
      tag: "ai",
      text: `ศักยภาพเชิงเปรียบเทียบค่อนข้างสูงและแรงกดดันต่ำกว่าค่ากลาง ควรตรวจความต้องการจริงและกำลังรองรับก่อนทดลองขยายผลขนาดเล็กในด้าน ${top?.label ?? "ที่แข็งที่สุด"}`,
    });
  } else if (highCap && highPress) {
    next.push({
      tag: "ai",
      text: "ศักยภาพสูงพร้อมแรงกดดันสูง ควรจับคู่มาตรการเติบโตกับมาตรการลดความเสี่ยงในชุดเดียวกัน ไม่ควรเร่งขยายผลอย่างเดียว",
    });
  } else if (!highCap && highPress) {
    next.push({
      tag: "ai",
      text: `ศักยภาพต่ำกว่าค่ากลางแต่แรงกดดันสูง ควรวินิจฉัยช่องว่างด้านบริการและช่องว่างของข้อมูลก่อนตัดสินใจลงทุน โดยเริ่มจาก ${low?.label ?? "ด้านที่ต่ำที่สุด"}`,
    });
  } else {
    next.push({
      tag: "ai",
      text: "ทั้งศักยภาพและแรงกดดันต่ำกว่าค่ากลาง ควรสำรวจสินทรัพย์เฉพาะพื้นที่ที่เป็นจุดขายเฉพาะตัว และเก็บข้อมูลที่ยังขาดเพิ่ม",
    });
  }
  next.push({
    tag: "analysis",
    text: "ตรวจสอบค่าองค์ประกอบและช่วงเวลาในกล่องรายละเอียดด้านล่างก่อนอ้างอิงตัวเลขในเอกสารราชการ",
  });

  return {
    how: [
      "แต่ละแท่งคือตำแหน่งเชิงเปรียบเทียบของอำเภอนี้ภายในจังหวัด 0–100 ไม่ใช่เปอร์เซ็นต์ความสำเร็จและไม่ใช่คะแนนดี–ไม่ดี",
      "ค่า 50 คือค่ากลางเชิงอันดับของอำเภอในจังหวัดโดยประมาณ ค่าสูงแปลว่าความเข้มข้นของสิ่งที่วัดสูงกว่าอำเภออื่น",
    ],
    what,
    why: [
      "ช่วยให้เห็นว่าอำเภอนี้ต่างจากอำเภออื่นตรงไหน จึงเลือกประเด็นที่ควรตรวจต่อได้เร็วขึ้น",
      "ค่าที่ขาดหายยังคงเป็น “ไม่มีข้อมูล” จึงอ่านได้ว่าช่องว่างของข้อมูลอยู่ที่ใดด้วย",
    ],
    who: [
      "ผู้บริหารจังหวัดและนายอำเภอ",
      "องค์กรปกครองส่วนท้องถิ่น",
      "หอการค้า สภาอุตสาหกรรม และผู้ประกอบการ SME",
      "หน่วยงานการศึกษาและพัฒนากำลังคน",
      "หน่วยบริการที่เกี่ยวข้อง เช่น สาธารณสุข คมนาคม และป้องกันสาธารณภัย",
    ],
    next,
    methodCodes: ["MC-INTERP-01", "MC-PCTL-01"],
  };
}

/** B) เมทริกซ์โอกาส–ความเสี่ยง */
export function interpretMatrix(matrix: MatrixResult, active: MatrixPoint | null): Interpretation {
  const counts = QUADRANT_KEYS.map((q) => ({
    q,
    n: matrix.points.filter((p) => p.quadrant === q).length,
  }));
  const maxN = Math.max(...counts.map((c) => c.n));
  const largest = counts.filter((c) => c.n === maxN);

  const what: InterpItem[] = [];
  if (!active) {
    what.push({
      tag: "fact",
      text: `จำนวนอำเภอในแต่ละกลุ่ม: ${counts.map((c) => `${QUADRANT_LABELS[c.q]} ${c.n} อำเภอ`).join(" · ")}`,
    });
    what.push({
      tag: largest.length > 1 ? "analysis" : "fact",
      text:
        largest.length > 1
          ? `กลุ่มที่มีจำนวนมากที่สุดเท่ากัน ${largest.length} กลุ่ม (กลุ่มละ ${maxN} อำเภอ): ${largest.map((c) => QUADRANT_LABELS[c.q]).join(" · ")}`
          : `กลุ่มที่มีอำเภอมากที่สุดคือ ${QUADRANT_LABELS[largest[0]!.q]} จำนวน ${maxN} อำเภอ`,
    });
  } else {
    what.push({
      tag: "fact",
      text: `${active.name}: ดัชนีศักยภาพ ${fmt(active.opportunity)} · ดัชนีแรงกดดัน ${fmt(active.risk)} · อยู่กลุ่ม ${QUADRANT_LABELS[active.quadrant]}`,
    });
    const topO = [...active.opportunityParts].sort((a, b) => b.percentile - a.percentile)[0];
    const topR = [...active.riskParts].sort((a, b) => b.percentile - a.percentile)[0];
    if (topO)
      what.push({
        tag: "fact",
        text: `องค์ประกอบด้านศักยภาพที่เด่นที่สุดคือ ${topO.label} ที่ ${fmt(topO.value)} ${topO.unit} (เปอร์เซ็นไทล์ ${fmt(topO.percentile)})`,
      });
    if (topR)
      what.push({
        tag: "fact",
        text: `องค์ประกอบด้านแรงกดดันที่เด่นที่สุดคือ ${topR.label} ที่ ${fmt(topR.value)} ${topR.unit} (เปอร์เซ็นไทล์ ${fmt(topR.percentile)})`,
      });
    what.push({
      tag: "fact",
      text:
        active.missing.length > 0
          ? `รายการที่ยังไม่มีข้อมูล ${active.missing.length} รายการ: ${active.missing.join(" · ")} (ไม่ใช่ค่าศูนย์)`
          : "องค์ประกอบของทั้งสองแกนมีข้อมูลครบสำหรับอำเภอนี้",
    });
  }

  const next: InterpItem[] = active
    ? [
        ...checkPoints(active).map((t): InterpItem => ({ text: t, tag: "analysis" })),
        {
          tag: "ai",
          text: "ใช้ตำแหน่งกลุ่มนี้เป็นลำดับความสำคัญในการตรวจสอบ ไม่ใช่ข้อสรุปการจัดสรรงบประมาณ ควรตรวจกับข้อมูลระดับตำบลและความเห็นผู้เชี่ยวชาญก่อน",
        },
      ]
    : [
        {
          tag: "ai",
          text: "เลือกอำเภอจากปุ่มรายกลุ่มด้านบนเพื่อดูค่าจริงรายแกน องค์ประกอบที่เด่น ข้อมูลที่ขาด และประเด็นที่ควรตรวจต่อของอำเภอนั้น",
        },
        {
          tag: "analysis",
          text: `อำเภอที่ยังไม่เข้าเกณฑ์ ${matrix.excluded.length} แห่ง ควรเติมข้อมูลองค์ประกอบให้ครบก่อนนำมาจัดกลุ่ม`,
        },
      ];

  return {
    how: [
      "แกนนอนคือดัชนีศักยภาพ/โอกาส แกนตั้งคือดัชนีแรงกดดัน/ความเสี่ยง ทั้งสองเป็นค่ามัธยฐานของเปอร์เซ็นไทล์ขององค์ประกอบที่มีข้อมูลจริง",
      `เส้นแบ่งคือค่ามัธยฐานของจังหวัด (ศักยภาพ ${fmt(matrix.medianOpportunity)} · แรงกดดัน ${fmt(matrix.medianRisk)}) จึงเกิดสี่กลุ่ม โดยการแบ่งกลุ่มขึ้นกับการกระจายค่าของอำเภอทั้งหมดในจังหวัด ไม่ใช่เกณฑ์มาตรฐานประเทศ`,
    ],
    what,
    why: [
      "ช่วยให้เห็นว่าอำเภอใดควรเร่งต่อยอด อำเภอใดต้องโตพร้อมคุมความเสี่ยง และอำเภอใดต้องเสริมฐานก่อน",
      "การอยู่ในกลุ่มใดเป็นการคัดกรองลำดับความสำคัญ ไม่ใช่การจัดอันดับอย่างเป็นทางการหรือการตัดสินใจให้งบประมาณ",
    ],
    who: [
      "ทีมยุทธศาสตร์และงบประมาณจังหวัด",
      "นายอำเภอและองค์กรปกครองส่วนท้องถิ่น",
      "หน่วยงานส่งเสริมธุรกิจและการลงทุน",
      "เจ้าของงานโครงสร้างพื้นฐาน ความปลอดภัย และงานบริการประชาชน",
    ],
    next,
    methodCodes: ["MC-INTERP-01", "MC-MATRIX-01", "MC-PCTL-01"],
  };
}

const QUADRANT_KEYS: QuadrantKey[] = ["grow", "manage", "strengthen", "seed"];

/** C) ตัวสำรวจความสัมพันธ์ */
export function interpretCorrelation(
  x: Measure,
  y: Measure,
  result: CorrelationResult,
): Interpretation {
  const enough = result.n >= MIN_PAIRS && result.rho !== null;
  const how = [
    `จุดแต่ละจุดคือหนึ่งอำเภอ แกนนอนคือ ${x.label} (${x.unit}) แกนตั้งคือ ${y.label} (${y.unit})`,
    "rho คือสหสัมพันธ์เชิงอันดับ มีค่าระหว่าง −1 ถึง 1 · ค่าบวกคือมีแนวโน้มไปทางเดียวกัน ค่าลบคือสวนทางกัน · n คือจำนวนอำเภอที่มีค่าครบทั้งสองด้าน",
  ];
  const who = [
    "นักวิเคราะห์และนักวางแผนของจังหวัด",
    "นักวิจัยและสถาบันการศึกษา",
    "หน่วยงานรายสาขาและเจ้าของข้อมูลต้นทาง",
  ];

  if (!enough) {
    return {
      how,
      what: [
        {
          tag: "fact",
          text: `ข้อมูลยังไม่พอสำหรับแปลผล — จับคู่ได้ ${result.n} อำเภอ ต้องมีอย่างน้อย ${MIN_PAIRS} อำเภอ${result.rho === null ? " หรือค่าทั้งชุดไม่มีการกระจายพอที่จะคำนวณอันดับได้" : ""}`,
        },
      ],
      why: ["การแปลผลจากคู่ข้อมูลจำนวนน้อยเกินไปอาจทำให้เข้าใจผิด ระบบจึงไม่ให้ข้อเสนอแนะในกรณีนี้"],
      who,
      next: [
        {
          tag: "analysis",
          text: "เลือกตัวชี้วัดคู่อื่นที่มีความครอบคลุมสูงกว่า หรือประสานหน่วยงานต้นทางเพื่อเติมข้อมูลรายอำเภอที่ขาด",
        },
      ],
      methodCodes: ["MC-INTERP-01", "MC-SPEAR-01"],
    };
  }

  const rho = result.rho!;
  const a = Math.abs(rho);
  const dir =
    result.direction === "positive"
      ? "ไปในทิศทางเดียวกัน"
      : result.direction === "negative"
        ? "ไปในทิศทางตรงข้าม"
        : "ไม่มีทิศทางชัดเจน";

  let verdict: string;
  let recommendation: string;
  if (a < 0.2) {
    verdict = "ระดับความสัมพันธ์แทบไม่มี ข้อมูลชุดปัจจุบันจึงยังไม่เป็นฐานสำหรับการอนุมานเชิงปฏิบัติ";
    recommendation = "ยังไม่ควรใช้คู่นี้ตั้งสมมติฐานเชิงปฏิบัติ ควรลองคู่ตัวชี้วัดอื่นหรือปรับการทำให้เป็นสัดส่วนต่อประชากร/พื้นที่ก่อน";
  } else if (a < 0.4) {
    verdict = "ระดับอ่อน ถือเป็นหลักฐานเพื่อการคัดกรองเบื้องต้นเท่านั้น";
    recommendation = "ใช้เป็นเบาะแสคัดกรอง แล้วตรวจการทำให้เป็นสัดส่วนต่อประชากรหรือพื้นที่ และตรวจว่าช่วงเวลาของสองตัวชี้วัดตรงกันหรือไม่";
  } else if (a < 0.6) {
    verdict = "ระดับปานกลาง ควรตรวจปัจจัยแฝงก่อนตีความ";
    recommendation = "ควรตรวจปัจจัยแฝง เช่น ขนาดประชากร พื้นที่ และความเป็นเมือง แล้วออกแบบการศึกษาที่เจาะจงขึ้นเฉพาะกลุ่มอำเภอ";
  } else {
    verdict = "ระดับค่อนข้างสูงถึงสูง ควรจัดเป็นลำดับต้นสำหรับการตรวจสอบยืนยัน แต่ยังไม่ใช่ข้อพิสูจน์";
    recommendation = "ควรจัดเป็นลำดับต้นในการตรวจสอบยืนยัน โดยเก็บข้อมูลอนุกรมเวลา ดูรูปแบบเชิงพื้นที่ของอำเภอข้างเคียง และให้ผู้เชี่ยวชาญรายสาขาร่วมทบทวน";
  }

  return {
    how,
    what: [
      {
        tag: "fact",
        text: `ค่าปัจจุบัน rho = ${rho.toFixed(2)} จากอำเภอที่จับคู่ได้ ${result.n} แห่ง · ${dir} · ${result.strength}`,
      },
      { tag: "analysis", text: verdict },
      {
        tag: "analysis",
        text: "เป็นความสัมพันธ์ระหว่างอำเภอจากภาพตัดขวางล่าสุดของตัวชี้วัดแต่ละรายการ ซึ่งอาจเป็นคนละช่วงเวลา อาจเกิดจากขนาดประชากร พื้นที่ หรือปัจจัยแฝงอื่น และไม่ได้บอกว่าสิ่งหนึ่งทำให้เกิดอีกสิ่งหนึ่ง",
      },
    ],
    why: [
      "ช่วยตั้งคำถามที่คุ้มค่าแก่การตรวจต่อ ก่อนใช้ทรัพยากรลงพื้นที่หรือทำการศึกษาเชิงลึก",
      "ป้องกันการสรุปจากตัวเลขเดี่ยว เพราะแสดงทั้งทิศทาง ความแรง และจำนวนอำเภอที่ใช้จริง",
    ],
    who,
    next: [
      { tag: "ai", text: recommendation },
      {
        tag: "analysis",
        text: "ตรวจว่าทั้งสองตัวชี้วัดมาจากช่วงเวลาที่เทียบกันได้ และพิจารณาเก็บข้อมูลย้อนหลังเพื่อดูแนวโน้มตามเวลา",
      },
    ],
    methodCodes: ["MC-INTERP-01", "MC-SPEAR-01"],
  };
}
