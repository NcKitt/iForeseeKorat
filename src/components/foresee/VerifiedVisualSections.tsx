import { useState } from "react";
import { Link } from "@tanstack/react-router";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DistrictSituationVisual,
  HorizontalRankingBar,
  KpiBulletChart,
  VerifiedNoData,
  VerifiedTimeSeriesChart,
  VerifiedVisualizationFrame,
  VisualError,
  VisualLoading,
} from "@/components/foresee/VerifiedVisuals";
import {
  EXPECTED_DISTRICT_COUNT,
  buildBullet,
  buildDistrictRanking,
  buildTimeSeries,
  computeCoverage,
  fetchProvinceDistrictBundle,
  fetchReportObservationBundle,
  fetchSectorVisualBundle,
  latestDistrictSnapshot,
  metaFor,
  type IndicatorRecord,
  type VerifiedBundle,
} from "@/lib/verified-viz";
import { DetailsDisclosure } from "@/components/foresee/primitives";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";

import {
  fetchMethodCompleteness,
  fetchMethodUsage,
  fetchPublicationActivity,
  fetchSources,
} from "@/lib/stories";

const EMPTY_BUNDLE: VerifiedBundle = { districts: [], indicators: [], observations: [], sources: [] };

/** เลือกวันที่จริงล่าสุดจากรายการ ไม่ใช้เวลาที่เปิดหน้าเว็บ */
function latestIso(values: (string | null | undefined)[]): string | null {
  const clean = values.filter((v): v is string => Boolean(v));
  if (clean.length === 0) return null;
  return clean.sort().at(-1) ?? null;
}


const axis = {
  stroke: "var(--color-muted-foreground)",
  tick: { fill: "var(--color-muted-foreground)", fontSize: 12 },
  tickLine: false,
} as const;
const grid = { stroke: "var(--color-border)", strokeDasharray: "3 3" } as const;
const tooltipStyle = {
  contentStyle: {
    background: "var(--color-card)",
    border: "1px solid var(--color-border)",
    borderRadius: "8px",
    fontSize: "12px",
    color: "var(--color-foreground)",
  },
  labelStyle: { color: "var(--color-foreground)", fontWeight: 600 },
} as const;

function SourcesMethodsLinks() {
  return (
    <p className="text-xs text-muted-foreground">
      ดูที่มาของข้อมูลได้ที่{" "}
      <Link to="/app/sources" className="text-teal underline underline-offset-2">
        ทะเบียนแหล่งข้อมูล
      </Link>{" "}
      และวิธีคำนวณที่{" "}
      <Link to="/app/methods" className="text-teal underline underline-offset-2">
        วิธีวิเคราะห์
      </Link>
    </p>
  );
}

/* ------------------------ 1) สถานการณ์รายอำเภอ (หน้าหลัก) ------------------------ */

/** ตัวชี้วัดที่ตั้งเป็นค่าเริ่มต้นเพราะมีความสำคัญเชิงบริหารสูง */
const DEFAULT_DISTRICT_INDICATOR_CODE = "road-traffic-deaths";

type DistrictOption = {
  indicator: IndicatorRecord;
  snapshot: ReturnType<typeof latestDistrictSnapshot>;
};

export function DistrictSituationSection() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["district-situation"],
    queryFn: fetchProvinceDistrictBundle,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const bundle = data ?? EMPTY_BUNDLE;

  // เฉพาะตัวชี้วัดที่มีค่ารายอำเภอที่ยืนยันแล้วจริงในช่วงเวลาเดียวกัน
  const options: DistrictOption[] = bundle.indicators
    .map((indicator) => ({ indicator, snapshot: latestDistrictSnapshot(bundle.observations, indicator) }))
    .filter((o) => o.snapshot !== null && o.snapshot.observations.some((x) => x.value !== null));

  if (isLoading) return <VisualLoading />;
  if (error) return <VisualError />;

  const active =
    options.find((o) => o.indicator.id === selectedId) ??
    options.find((o) => o.indicator.code === DEFAULT_DISTRICT_INDICATOR_CODE) ??
    options[0] ??
    null;

  if (!active || !active.snapshot) {
    return (
      <VerifiedNoData
        title="สถานการณ์รายอำเภอ"
        headline="ยังไม่มีค่าตัวชี้วัดรายอำเภอที่ผ่านการตรวจสอบสำหรับช่วงข้อมูลนี้"
        coverage={`ทะเบียนพื้นที่: ${bundle.districts.length}/${EXPECTED_DISTRICT_COUNT} อำเภอ · ค่าตัวชี้วัดที่ยืนยันแล้ว: 0/${EXPECTED_DISTRICT_COUNT} อำเภอ`}
        note="ทะเบียนอำเภอกับค่าตัวชี้วัดเป็นคนละชั้นข้อมูล ข้อมูลที่หายไปไม่เท่ากับศูนย์และไม่ได้แปลว่าปลอดภัย ระบบจะแสดงแผนที่และอันดับรายอำเภอเมื่อมีค่าที่ตรวจสอบแล้วเท่านั้น"
      >
        <SourcesMethodsLinks />
      </VerifiedNoData>
    );
  }

  const indicator = active.indicator;
  const snapshot = active.snapshot;
  const obs = snapshot.observations;
  const coverage = computeCoverage(obs, bundle.districts);
  const rows = buildDistrictRanking(obs, bundle.districts, indicator);

  return (
    <DistrictSituationVisual
      key={indicator.id}
      title={`สถานการณ์รายอำเภอ — ${indicator.nameTh}`}
      howToRead={`เปรียบเทียบค่าที่ยืนยันแล้วของแต่ละอำเภอใน${snapshot.periodLabel} ทุกอำเภอใช้ช่วงเวลาเดียวกัน พื้นที่ที่ไม่มีข้อมูลจะไม่ถูกนับเป็นศูนย์`}
      meta={metaFor(indicator, obs, { coverageLabel: `${coverage.label} · ${snapshot.periodLabel}` }, bundle.sources)}
      coverage={coverage}
      rows={rows}
      districts={bundle.districts}
      unit={indicator.unit}
      selector={
        options.length > 1 ? (
          <IndicatorSelector
            options={options}
            activeId={indicator.id}
            onSelect={(id) => setSelectedId(id)}
          />
        ) : null
      }
    />
  );
}

/** หมวดใหญ่ 4 หมวดสำหรับเลือกตัวชี้วัดรายอำเภอ */
const INDICATOR_CATEGORIES = [
  { id: "population", label: "ประชากร/สังคม" },
  { id: "agri-env", label: "เกษตร/สิ่งแวดล้อม" },
  { id: "economy", label: "เศรษฐกิจ/โครงสร้างพื้นฐาน" },
  { id: "health-safety", label: "สุขภาพ/ความปลอดภัย" },
] as const;

type CategoryId = (typeof INDICATOR_CATEGORIES)[number]["id"];

/** จัดหมวดจากรหัสตัวชี้วัดก่อน แล้วจึงใช้ด้าน (sector) เป็นค่าตั้งต้น */
function categoryOf(indicator: IndicatorRecord): CategoryId {
  if (indicator.code.startsWith("road-")) return "health-safety";
  if (indicator.code.startsWith("health-")) return "health-safety";
  switch (indicator.sectorSlug) {
    case "agriculture":
    case "environment":
      return "agri-env";
    case "health-society":
    case "education":
      return "population";
    default:
      return "economy";
  }
}

function optionLabel({ indicator, snapshot }: DistrictOption): string {
  const name = indicator.shortNameTh || indicator.nameTh;
  const period = snapshot?.periodLabel ?? "—";
  return `${name} · ${period} · หน่วย ${indicator.unit || "—"}`;
}

function IndicatorSelector({
  options,
  activeId,
  onSelect,
}: {
  options: DistrictOption[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const activeOption = options.find((o) => o.indicator.id === activeId) ?? null;
  const [category, setCategory] = useState<CategoryId>(
    activeOption ? categoryOf(activeOption.indicator) : "population",
  );

  const available = INDICATOR_CATEGORIES.filter((c) =>
    options.some((o) => categoryOf(o.indicator) === c.id),
  );
  const currentCategory = available.some((c) => c.id === category)
    ? category
    : (available[0]?.id ?? "population");
  const items = options.filter((o) => categoryOf(o.indicator) === currentCategory);
  const activeInCategory = items.some((o) => o.indicator.id === activeId);

  return (
    <div className="mb-4">
      <p id="district-indicator-label" className="mb-1 text-sm font-semibold text-foreground">
        เลือกตัวชี้วัดรายอำเภอ
      </p>
      <p className="mb-2 text-xs text-muted-foreground">
        แสดงเฉพาะตัวชี้วัดที่มีค่าจริงครบตามช่วงเวลาเดียวกัน ({options.length} รายการ)
      </p>

      <div
        role="tablist"
        aria-label="หมวดตัวชี้วัดรายอำเภอ"
        className="flex flex-wrap gap-2"
      >
        {available.map((c) => {
          const selected = c.id === currentCategory;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="district-indicator-select"
              onClick={() => setCategory(c.id)}
              className={`rounded-md border px-3 py-1.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                selected
                  ? "border-navy bg-navy text-navy-foreground"
                  : "border-border bg-card text-foreground hover:border-teal"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      <label htmlFor="district-indicator-select" className="sr-only">
        เลือกตัวชี้วัดในหมวดที่เลือก
      </label>
      <select
        id="district-indicator-select"
        className="mt-2 w-full rounded-md border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
        value={activeInCategory ? activeId : ""}
        onChange={(event) => {
          if (event.target.value) onSelect(event.target.value);
        }}
      >
        {!activeInCategory ? (
          <option value="">— เลือกตัวชี้วัดในหมวดนี้ ({items.length} รายการ) —</option>
        ) : null}
        {items.map((option) => (
          <option key={option.indicator.id} value={option.indicator.id}>
            {optionLabel(option)}
          </option>
        ))}
      </select>

      {activeOption ? (
        <p className="mt-1 text-xs text-muted-foreground">
          กำลังแสดง: {optionLabel(activeOption)}
        </p>
      ) : null}
    </div>
  );
}





/* ---------------------- 2) ภาพข้อมูลของด้านนี้ (SectorTemplate) ---------------------- */

type Focus = {
  indicatorName: string;
  unit: string;
  periodLabel: string;
  rows: { label: string; value: number | null }[];
};

/** ตัดคำนำหน้า “อำเภอ” เพื่อเทียบชื่อจากแถบบริบทกับทะเบียนอำเภอ */
function normalizeDistrictName(name: string): string {
  return name.replace(/^อำเภอ/, "").trim();
}

/** บรรทัดค่าจริงของอำเภอที่เลือก — ใช้เฉพาะค่าที่ยืนยันแล้ว ไม่ใช้ศูนย์หรือค่าประมาณแทน */
function buildFocusLine(preferred: string, focuses: Focus[]): string | null {
  if (focuses.length === 0) return null;
  const target = normalizeDistrictName(preferred);
  for (const f of focuses) {
    const row = f.rows.find((r) => normalizeDistrictName(r.label) === target);
    if (row && row.value !== null) {
      const value = row.value.toLocaleString("th-TH");
      return `พื้นที่ที่เลือก: อำเภอ${target} — ${f.indicatorName} ${value} ${f.unit || ""} · ${f.periodLabel}`.replace(/\s+/g, " ").trim();
    }
  }
  return `ยังไม่มีค่าที่ยืนยันแล้วสำหรับอำเภอ${target} ในตัวชี้วัดที่แสดงอยู่นี้ (ข้อมูลที่หายไปไม่เท่ากับศูนย์)`;
}

export function SectorVisualSection({
  slug,
  sectorName,
  mode = "all",
  onGoTab,
}: {
  slug: string;
  sectorName?: string | undefined;
  /** summary = ตัวชี้วัดสำคัญ 1 รายการ · map = เฉพาะรายอำเภอ · all = ตัวชี้วัดทั้งหมด */
  mode?: "summary" | "map" | "all";
  /** ให้ผู้ใช้ข้ามไปแท็บเดิมของหน้านี้ (ไม่สร้างระบบแท็บใหม่) */
  onGoTab?: (tabId: string) => void;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["sector-visuals", slug],
    queryFn: () => fetchSectorVisualBundle(slug),
  });
  const { data: prefs } = usePreferences();
  const preferredDistrict = prefs?.preferredDistrict ?? null;

  if (isLoading) return <VisualLoading />;
  if (error) return <VisualError />;

  const bundle = data ?? EMPTY_BUNDLE;

  type Group = {
    key: string;
    latest: string;
    district: React.ReactNode | null;
    others: React.ReactNode[];
    focus: Focus | null;
  };
  const groups: Group[] = [];

  for (const indicator of bundle.indicators) {
    const obs = bundle.observations.filter((o) => o.indicatorId === indicator.id);
    if (obs.length === 0) continue;

    const group: Group = {
      key: indicator.id,
      latest: obs.map((o) => o.periodEnd).sort().at(-1) ?? "",
      district: null,
      others: [],
      focus: null,
    };


    const series = buildTimeSeries(obs, indicator);
    if (series) {
      group.others.push(
        <VerifiedVisualizationFrame
          key={`line-${indicator.id}`}
          title={`แนวโน้ม — ${indicator.nameTh}`}
          howToRead="แต่ละจุดคือค่าที่ยืนยันแล้วหนึ่งช่วงเวลา เส้นเชื่อมเฉพาะช่วงที่มีข้อมูลจริง ไม่มีการปรับเส้นให้เรียบ"
          meta={metaFor(indicator, obs, {}, bundle.sources)}
        >
          <VerifiedTimeSeriesChart
            points={series}
            unit={indicator.unit}
            ariaLabel={`แนวโน้ม ${indicator.nameTh}`}
          />
        </VerifiedVisualizationFrame>,
      );
    }

    const bullet = buildBullet(obs, indicator);
    if (bullet) {
      group.others.push(
        <VerifiedVisualizationFrame
          key={`bullet-${indicator.id}`}
          title={`ค่าปัจจุบันเทียบค่าอ้างอิง — ${indicator.nameTh}`}
          howToRead="แท่งคือค่าปัจจุบันที่ยืนยันแล้ว เส้นแนวตั้งคือค่าเทียบหรือเป้าหมายที่ลงทะเบียนไว้"
          meta={metaFor(indicator, obs, {}, bundle.sources)}
        >
          <KpiBulletChart {...bullet} unit={indicator.unit} />
        </VerifiedVisualizationFrame>,
      );
    }

    const snapshot = latestDistrictSnapshot(obs, indicator);
    const snapshotObs = snapshot?.observations ?? [];
    if (snapshot && snapshotObs.some((o) => o.value !== null)) {
      const coverage = computeCoverage(snapshotObs, bundle.districts);
      const rows = buildDistrictRanking(snapshotObs, bundle.districts, indicator);
      const coverageLabel = `${coverage.label} · ${snapshot.periodLabel}`;
      group.district = (
        <DistrictSituationVisual
          key={`district-${indicator.id}`}
          title={`รายอำเภอ — ${indicator.nameTh}`}
          howToRead={`เทียบค่าที่ยืนยันแล้วของแต่ละอำเภอใน${snapshot.periodLabel} อำเภอที่ยังไม่มีข้อมูลจะระบุว่า “ไม่มีข้อมูล”`}
          meta={metaFor(indicator, snapshotObs, { coverageLabel }, bundle.sources)}
          coverage={coverage}
          rows={rows}
          districts={bundle.districts}
          unit={indicator.unit}
        />
      );
      group.focus = {
        indicatorName: indicator.nameTh,
        unit: indicator.unit,
        periodLabel: snapshot.periodLabel,
        rows: rows.map((r) => ({ label: r.label, value: r.value })),
      };

      if (rows.filter((r) => r.value !== null).length >= 6) {
        group.others.push(
          <DetailsDisclosure
            key={`rank-${indicator.id}`}
            summary={`ดูรายละเอียดทั้ง ${EXPECTED_DISTRICT_COUNT} อำเภอ — ${indicator.nameTh}`}
          >
            <VerifiedVisualizationFrame
              title={`อันดับรายอำเภอ — ${indicator.nameTh}`}
              howToRead={`แท่งยาวกว่าคือค่าสูงกว่า ทุกอำเภอใช้${snapshot.periodLabel}เดียวกัน ตัวเลขกำกับที่ปลายแท่งคือค่าจริงพร้อมหน่วย`}
              meta={metaFor(indicator, snapshotObs, { coverageLabel }, bundle.sources)}
            >
              <HorizontalRankingBar
                rows={rows}
                unit={indicator.unit}
                ariaLabel={`อันดับรายอำเภอของ ${indicator.nameTh}`}
              />
            </VerifiedVisualizationFrame>
          </DetailsDisclosure>,
        );
      }
    }

    if (group.district || group.others.length > 0) groups.push(group);
  }

  const ordered = [...groups].sort((a, b) => b.latest.localeCompare(a.latest));
  const primary = ordered[0] ?? null;

  let visuals: React.ReactNode[] = [];
  if (mode === "map") {
    visuals = groups.map((g) => g.district).filter(Boolean) as React.ReactNode[];
  } else if (mode === "summary") {
    visuals = [primary ? (primary.district ?? primary.others[0] ?? null) : null].filter(
      Boolean,
    ) as React.ReactNode[];
  } else {
    for (const g of groups) {
      if (g.district) visuals.push(g.district);
      visuals.push(...g.others);
    }
  }

  const focusGroups = mode === "summary" ? (primary ? [primary] : []) : groups;
  const focusLine =
    preferredDistrict && preferredDistrict !== "ทั้งจังหวัด"
      ? buildFocusLine(preferredDistrict, focusGroups.map((g) => g.focus).filter(Boolean) as Focus[])
      : null;


  if (visuals.length === 0) {
    return (
      <VerifiedNoData
        title="ภาพข้อมูลของด้านนี้"
        headline={`ยังไม่มีค่าตัวชี้วัดรายอำเภอที่ผ่านการตรวจสอบสำหรับช่วงข้อมูลนี้${sectorName ? ` (ด้าน${sectorName})` : ""}`}
        coverage={`ทะเบียนพื้นที่: ${bundle.districts.length}/${EXPECTED_DISTRICT_COUNT} อำเภอ · ค่าตัวชี้วัดที่ยืนยันแล้ว: 0/${EXPECTED_DISTRICT_COUNT} อำเภอ`}
        note="ข้อมูลที่หายไปไม่เท่ากับศูนย์และไม่ได้แปลว่าปลอดภัย ระบบจะสร้างกราฟให้อัตโนมัติเมื่อมีตัวชี้วัดและค่าที่ตรวจสอบแล้วเพียงพอ"
      >
        <SourcesMethodsLinks />
      </VerifiedNoData>
    );
  }

  return (
    <div className="grid gap-4">
      <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        อ่านภาพทั้งหมดในกลุ่มนี้ด้วยกติกาเดียวกัน: ข้อมูลที่หายไปไม่เท่ากับศูนย์และไม่ได้แปลว่าปลอดภัย
        ทุกภาพแสดงช่วงข้อมูลจริงและวันที่อ้างอิงกำกับไว้
      </p>
      {focusLine && (
        <p className="rounded-md border border-teal bg-neutral-status-bg px-3 py-2 text-sm font-semibold text-teal">
          {focusLine}
        </p>
      )}
      {mode === "summary" && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
          <span>แสดงตัวชี้วัดสำคัญ 1 จาก {groups.length} รายการ</span>
          {onGoTab && (
            <>
              <button
                type="button"
                onClick={() => onGoTab("map")}
                className="min-h-9 font-semibold text-teal underline underline-offset-2"
              >
                ดูแผนที่รายอำเภอทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => onGoTab("all")}
                className="min-h-9 font-semibold text-teal underline underline-offset-2"
              >
                ดูตัวชี้วัดทั้งหมด
              </button>
            </>
          )}
        </div>
      )}
      {visuals}
    </div>
  );
}



/* ------------------------- 3) หลักฐานเชิงตัวเลขในรายงาน ------------------------- */

export function ReportEvidenceVisual({ reportId }: { reportId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["report-observations", reportId],
    queryFn: () => fetchReportObservationBundle(reportId),
  });
  if (isLoading || !data) return null;

  const { indicators, observations, districts, sources } = data;
  if (observations.length === 0 || indicators.length === 0) return null;

  const indicator = indicators[0]!;
  const obs = observations.filter((o) => o.indicatorId === indicator.id);
  const snapshot = latestDistrictSnapshot(obs, indicator);
  const snapshotObs = snapshot?.observations ?? [];

  if (snapshot && snapshotObs.some((o) => o.value !== null)) {
    const coverage = computeCoverage(snapshotObs, districts);
    const rows = buildDistrictRanking(snapshotObs, districts, indicator);
    return (
      <DistrictSituationVisual
        title={`หลักฐานเชิงตัวเลข — ${indicator.nameTh}`}
        howToRead={`ค่าที่ยืนยันแล้วซึ่งเชื่อมกับรายงานฉบับนี้โดยตรง ทุกอำเภอใช้${snapshot.periodLabel}เดียวกัน`}
        meta={metaFor(
          indicator,
          snapshotObs,
          { coverageLabel: `${coverage.label} · ${snapshot.periodLabel}` },
          sources,
        )}
        coverage={coverage}
        rows={rows}
        districts={districts}
        unit={indicator.unit}
      />
    );
  }

  const series = buildTimeSeries(obs, indicator);
  if (series) {
    return (
      <VerifiedVisualizationFrame
        title={`หลักฐานเชิงตัวเลข — ${indicator.nameTh}`}
        howToRead="แต่ละจุดคือค่าที่ยืนยันแล้วหนึ่งช่วงเวลาที่อ้างอิงในรายงานฉบับนี้"
        meta={metaFor(indicator, obs, {}, sources)}
      >
        <VerifiedTimeSeriesChart points={series} unit={indicator.unit} ariaLabel={indicator.nameTh} />
      </VerifiedVisualizationFrame>
    );
  }

  const bullet = buildBullet(obs, indicator);
  if (bullet) {
    return (
      <VerifiedVisualizationFrame
        title={`หลักฐานเชิงตัวเลข — ${indicator.nameTh}`}
        howToRead="แท่งคือค่าปัจจุบันที่ยืนยันแล้ว เส้นแนวตั้งคือค่าเทียบหรือเป้าหมายที่ลงทะเบียนไว้"
        meta={metaFor(indicator, obs, {}, sources)}
      >
        <KpiBulletChart {...bullet} unit={indicator.unit} />
      </VerifiedVisualizationFrame>
    );
  }


  return null;
}

/* ------------------------ 4) ข้อมูลกำกับทะเบียนแหล่งข้อมูล ------------------------ */

export function SourceRegisterVisuals() {
  const { data, isLoading, error } = useQuery({ queryKey: ["sources"], queryFn: fetchSources });
  if (isLoading) return <VisualLoading label="กำลังโหลดสรุปทะเบียนแหล่งข้อมูล…" />;
  if (error) return <VisualError label="ไม่สามารถโหลดสรุปทะเบียนแหล่งข้อมูลได้" />;

  const sources = data ?? [];
  if (sources.length === 0) return null;

  const primary = sources.filter((s) => s.isPrimary).length;
  const secondary = sources.length - primary;
  const pct = (n: number) => Math.round((n / sources.length) * 1000) / 10;

  const status = [
    { label: "ตรวจสอบแล้ว", count: sources.filter((s) => s.lastVerifiedAt).length },
    { label: "มีวันที่ดึงข้อมูล", count: sources.filter((s) => s.retrievedAt).length },
    { label: "มีวันที่เผยแพร่ต้นทาง", count: sources.filter((s) => s.publishedAt).length },
    { label: "มีลิงก์ต้นทาง", count: sources.filter((s) => s.url).length },
  ].sort((a, b) => b.count - a.count);

  const meta = {
    unit: "จำนวนแหล่งข้อมูล",
    asOf: latestIso(sources.flatMap((s) => [s.lastVerifiedAt, s.retrievedAt, s.publishedAt])),

    claimType: "fact",
    sourceOwner: "ทะเบียนแหล่งข้อมูลของระบบ iForesee KORAT",
    sourceUrl: null,
    uncertainty: null,
    limitation:
      "เป็นข้อมูลกำกับทะเบียนแหล่งข้อมูล (metadata) ไม่ใช่ภาวะเศรษฐกิจหรือสถานการณ์ของจังหวัด",
    coverageLabel: `รวม ${sources.length} แหล่งข้อมูลที่แสดงในหน้านี้`,
  };

  return (
    <div className="grid gap-4">
      <VerifiedVisualizationFrame
        title="องค์ประกอบแหล่งข้อมูล: ปฐมภูมิ เทียบ ทุติยภูมิ"
        howToRead={`แถบเดียวรวม 100% ของแหล่งข้อมูลทั้ง ${sources.length} รายการที่แสดงในหน้านี้`}
        meta={meta}
      >
        <div>
          <div className="flex h-8 w-full overflow-hidden rounded-md border border-border">
            <div
              className="flex items-center justify-center bg-teal text-xs font-semibold text-teal-foreground"
              style={{ width: `${pct(primary)}%` }}
            >
              {pct(primary) >= 15 && `ปฐมภูมิ ${primary}`}
            </div>
            <div
              className="flex items-center justify-center bg-navy text-xs font-semibold text-navy-foreground"
              style={{ width: `${pct(secondary)}%` }}
            >
              {pct(secondary) >= 15 && `ทุติยภูมิ ${secondary}`}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            ปฐมภูมิ {primary} รายการ ({pct(primary)}%) · ทุติยภูมิ {secondary} รายการ ({pct(secondary)}%)
          </p>
        </div>
      </VerifiedVisualizationFrame>

      <VerifiedVisualizationFrame
        title="ความสมบูรณ์ของข้อมูลกำกับแหล่งข้อมูล"
        howToRead="แท่งยาวกว่าหมายถึงมีจำนวนแหล่งข้อมูลที่บันทึกรายการนั้นครบมากกว่า"
        meta={meta}
      >
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={status} layout="vertical" margin={{ top: 4, right: 44, left: 4, bottom: 4 }}>
              <CartesianGrid {...grid} horizontal={false} />
              <XAxis type="number" domain={[0, sources.length]} {...axis} />
              <YAxis type="category" dataKey="label" width={140} interval={0} {...axis} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" fill="var(--color-teal)" radius={2} isAnimationActive={false}>
                <LabelList dataKey="count" position="right" fill="var(--color-foreground)" fontSize={11} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </VerifiedVisualizationFrame>
    </div>
  );
}

/* -------------------------- 5) ข้อมูลกำกับวิธีวิเคราะห์ -------------------------- */

export function MethodMetadataVisuals() {
  const usage = useQuery({ queryKey: ["method-usage"], queryFn: fetchMethodUsage });
  const completeness = useQuery({ queryKey: ["method-completeness"], queryFn: fetchMethodCompleteness });

  if (usage.isLoading || completeness.isLoading) return <VisualLoading label="กำลังโหลดสรุปวิธีวิเคราะห์…" />;
  if (usage.error || completeness.error) return <VisualError label="ไม่สามารถโหลดสรุปวิธีวิเคราะห์ได้" />;

  const rows = usage.data ?? [];
  const c = completeness.data;
  if (rows.length === 0 && (!c || c.total === 0)) return null;

  const meta = {
    unit: "จำนวนเรื่อง",
    asOf: c?.asOf ?? null,

    claimType: "fact",
    sourceOwner: "ทะเบียน Method Card ของระบบ iForesee KORAT",
    sourceUrl: null,
    uncertainty: null,
    limitation: "เป็นข้อมูลกำกับเชิงวิธีวิทยา (metadata) ไม่ใช่ผลการวิเคราะห์เศรษฐกิจ",
    coverageLabel: c ? `Method Card ทั้งหมด ${c.total} รายการ` : null,
  };

  const completenessRows = c
    ? [
        { label: "ระบุวัตถุประสงค์", count: c.withPurpose },
        { label: "ระบุข้อสมมติ", count: c.withAssumptions },
        { label: "ระบุข้อจำกัด", count: c.withLimitations },
        { label: "มีเอกสารอ้างอิง", count: c.withReference },
      ].sort((a, b) => b.count - a.count)
    : [];

  return (
    <div className="grid gap-4">
      {rows.length > 0 && (
        <VerifiedVisualizationFrame
          title="การใช้งานวิธีวิเคราะห์ในเรื่องที่เผยแพร่แล้ว"
          howToRead="แท่งยาวกว่าหมายถึงมีเรื่องที่อ้างอิง Method Card นั้นมากกว่า"
          meta={meta}
        >
          <div style={{ height: Math.max(200, rows.length * 30 + 24) }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 44, left: 4, bottom: 4 }}>
                <CartesianGrid {...grid} horizontal={false} />
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="nameTh" width={150} interval={0} {...axis} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" fill="var(--color-navy)" radius={2} isAnimationActive={false}>
                  <LabelList dataKey="count" position="right" fill="var(--color-foreground)" fontSize={11} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </VerifiedVisualizationFrame>
      )}

      {completenessRows.length > 0 && c && (
        <VerifiedVisualizationFrame
          title="ความสมบูรณ์ของ Method Card"
          howToRead={`นับจาก Method Card ทั้งหมด ${c.total} รายการว่ามีการบันทึกรายการสำคัญครบกี่รายการ`}
          meta={{ ...meta, unit: "จำนวน Method Card" }}
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={completenessRows}
                layout="vertical"
                margin={{ top: 4, right: 44, left: 4, bottom: 4 }}
              >
                <CartesianGrid {...grid} horizontal={false} />
                <XAxis type="number" domain={[0, c.total]} allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="label" width={140} interval={0} {...axis} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" fill="var(--color-teal)" radius={2} isAnimationActive={false}>
                  <LabelList dataKey="count" position="right" fill="var(--color-foreground)" fontSize={11} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </VerifiedVisualizationFrame>
      )}
    </div>
  );
}

/* --------------------------- 6) กิจกรรมการเผยแพร่ --------------------------- */

export function PublicationActivityVisual() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["publication-activity"],
    queryFn: fetchPublicationActivity,
  });
  if (isLoading) return <VisualLoading label="กำลังโหลดกิจกรรมการเผยแพร่…" />;
  if (error) return <VisualError label="ไม่สามารถโหลดกิจกรรมการเผยแพร่ได้" />;

  const points = data ?? [];
  if (points.length < 3) return null;

  return (
    <VerifiedVisualizationFrame
      title="กิจกรรมการเผยแพร่รายวัน (ไม่ใช่ภาวะเศรษฐกิจของจังหวัด)"
      howToRead="แต่ละจุดคือจำนวนเรื่องที่เผยแพร่จริงในวันนั้น สะท้อนการทำงานของระบบเท่านั้น"
      meta={{
        unit: "จำนวนเรื่องที่เผยแพร่",
        asOf: latestIso(points.map((p) => p.date)),
        claimType: "fact",
        sourceOwner: "ฐานข้อมูลฉบับและรายงานของระบบ iForesee KORAT",
        sourceUrl: null,
        uncertainty: null,
        limitation:
          "เป็นข้อมูลกำกับกิจกรรมการเผยแพร่ ไม่ใช่ตัวชี้วัดเศรษฐกิจหรือผลการดำเนินงานของจังหวัด",
        coverageLabel: `${points.length} วันล่าสุดที่มีการเผยแพร่`,
      }}
    >
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
            <CartesianGrid {...grid} />
            <XAxis dataKey="date" {...axis} />
            <YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tooltipStyle} />
            <Line
              type="linear"
              dataKey="reports"
              name="จำนวนเรื่อง"
              stroke="var(--color-teal)"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "var(--color-teal)" }}
              isAnimationActive={false}
            >
              <LabelList dataKey="reports" position="top" fill="var(--color-foreground)" fontSize={11} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
    </VerifiedVisualizationFrame>
  );
}
