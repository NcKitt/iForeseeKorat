import type { ReactNode } from "react";
import {
  Area,
  ComposedChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Info, ShieldCheck, TriangleAlert } from "lucide-react";
import {
  EXPECTED_DISTRICT_COUNT,
  districtCentroid,
  type Coverage,
  type DistrictRecord,
  type IndicatorRecord,
  type RankingRow,
  type SeriesPoint,
  type VisualMeta,
} from "@/lib/verified-viz";

/* --------------------------- แกน/สไตล์ร่วม --------------------------- */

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

const CLAIM_TH: Record<string, string> = {
  fact: "ข้อเท็จจริงที่ยืนยันแล้ว",
  calculated: "ค่าที่คำนวณจากข้อมูลต้นทาง",
  early_signal: "สัญญาณเบื้องต้น",
  estimate: "ค่าประมาณการ",
  ai_recommendation: "ข้อเสนอแนะจาก AI",
};

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });
}

/* ------------------------- DataCoverageBadge ------------------------- */

export function DataCoverageBadge({
  covered,
  expected = EXPECTED_DISTRICT_COUNT,
  mode,
}: {
  covered: number;
  expected?: number;
  mode: Coverage["mode"];
}) {
  // ครบทุกอำเภอเท่านั้นจึงถือว่า “ครอบคลุมครบ” ที่เหลือแม้เกิน 80% ก็ยังเป็นข้อมูลบางส่วน
  const complete = covered >= expected;
  const tone = complete
    ? "bg-success-bg text-success"
    : mode === "insufficient"
      ? "bg-neutral-status-bg text-neutral-status"
      : "bg-amber-bg text-amber";
  const word = complete ? "ครอบคลุมครบทุกอำเภอ" : mode === "insufficient" ? "ข้อมูลไม่เพียงพอ" : "ข้อมูลบางส่วน";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${tone}`}
    >
      <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
      ครอบคลุม {covered}/{expected} อำเภอ · {word}
    </span>
  );
}

/* --------------------- VerifiedVisualizationFrame --------------------- */

export function VerifiedVisualizationFrame({
  title,
  howToRead,
  meta,
  badge,
  warning,
  children,
}: {
  title: string;
  /** อธิบาย “อ่านอย่างไร” หนึ่งประโยค */
  howToRead: string;
  meta: VisualMeta;
  badge?: ReactNode;
  warning?: string | null;
  children: ReactNode;
}) {
  return (
    <figure className="surface-panel m-0 p-4 sm:p-5">
      <figcaption className="flex flex-wrap items-start gap-2">
        <h3 className="w-full min-w-0 text-base font-bold text-foreground sm:w-auto sm:flex-1">{title}</h3>
        {badge}
      </figcaption>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">อ่านอย่างไร: {howToRead}</p>

      {warning && (
        <p className="mt-3 flex gap-2 rounded-md bg-amber-bg px-3 py-2 text-sm font-medium text-amber">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>{warning}</span>
        </p>
      )}

      <div className="mt-4 min-w-0">{children}</div>

      <dl className="mt-4 grid gap-2 border-t border-border pt-3 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">หน่วย</dt>
          <dd className="font-medium text-foreground">{meta.unit || "—"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">ข้อมูล ณ</dt>
          <dd className="font-medium text-foreground">{fmtDate(meta.asOf)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">ประเภทข้อความ</dt>
          <dd className="font-medium text-foreground">
            {meta.claimType ? (CLAIM_TH[meta.claimType] ?? meta.claimType) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">แหล่งข้อมูล/เจ้าของข้อมูล</dt>
          <dd className="font-medium text-foreground">
            {meta.sourceUrl ? (
              <a
                href={meta.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="text-teal underline underline-offset-2"
              >
                {meta.sourceOwner ?? meta.sourceUrl}
              </a>
            ) : (
              (meta.sourceOwner ?? "—")
            )}
          </dd>
        </div>
        {meta.coverageLabel && (
          <div>
            <dt className="text-muted-foreground">ความครอบคลุม</dt>
            <dd className="font-medium text-foreground">{meta.coverageLabel}</dd>
          </div>
        )}
        <div className="sm:col-span-2">
          <dt className="text-muted-foreground">ความไม่แน่นอนและข้อจำกัด</dt>
          <dd className="leading-relaxed text-foreground">
            {[meta.uncertainty, meta.limitation].filter(Boolean).join(" · ") ||
              "ไม่มีข้อจำกัดเพิ่มเติมที่บันทึกไว้กับชุดข้อมูลนี้"}
          </dd>
        </div>
      </dl>
    </figure>
  );
}

/* --------------------------- สถานะไม่มีข้อมูล --------------------------- */

export function VerifiedNoData({
  title,
  headline,
  coverage,
  note,
  children,
}: {
  title: string;
  headline: string;
  coverage?: string;
  note?: string;
  children?: ReactNode;
}) {
  return (
    <section className="surface-panel p-4 sm:p-5">
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      <div className="mt-3 flex gap-3 rounded-md border border-border bg-neutral-status-bg p-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-neutral-status" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{headline}</p>
          {coverage && <p className="mt-1 text-sm text-foreground">{coverage}</p>}
          <p className="mt-1 text-sm text-muted-foreground">
            {note ?? "การไม่มีข้อมูลไม่เท่ากับศูนย์หรือปลอดภัย"}
          </p>
        </div>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </section>
  );
}

export function VisualLoading({ label = "กำลังโหลดภาพข้อมูลที่ยืนยันแล้ว…" }: { label?: string }) {
  return (
    <div className="surface-panel p-5" role="status" aria-live="polite">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-3 h-24 w-full animate-pulse rounded-md bg-muted" aria-hidden />
    </div>
  );
}

export function VisualError({ label = "ไม่สามารถโหลดภาพข้อมูลได้ในขณะนี้" }: { label?: string }) {
  return (
    <p className="rounded-md bg-risk-bg px-3 py-2 text-sm font-medium text-risk" role="alert">
      {label}
    </p>
  );
}

/* ------------------------ HorizontalRankingBar ------------------------ */

export function HorizontalRankingBar({
  rows,
  unit,
  ariaLabel,
}: {
  rows: RankingRow[];
  unit: string;
  ariaLabel: string;
}) {
  const known = rows.filter((r) => r.value !== null) as { key: string; label: string; value: number }[];
  const max = Math.max(1, ...known.map((r) => r.value));
  const height = Math.max(200, known.length * 28 + 24);

  return (
    <div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={known}
            layout="vertical"
            margin={{ top: 4, right: 56, left: 4, bottom: 4 }}
            aria-label={ariaLabel}
          >
            <CartesianGrid {...grid} horizontal={false} />
            <XAxis type="number" domain={[0, max]} {...axis} />
            <YAxis type="category" dataKey="label" width={116} interval={0} {...axis} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => `${v} ${unit}`} />
            <Bar dataKey="value" fill="var(--color-teal)" radius={2} isAnimationActive={false}>
              <LabelList
                dataKey="value"
                position="right"
                fill="var(--color-foreground)"
                fontSize={11}
                formatter={(v: number) => `${v} ${unit}`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <MissingList rows={rows} />
    </div>
  );
}

function MissingList({ rows }: { rows: RankingRow[] }) {
  const missing = rows.filter((r) => r.value === null);
  if (missing.length === 0) return null;
  return (
    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
      <span className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-neutral-status align-middle" aria-hidden />
      ไม่มีข้อมูล ({missing.length} รายการ): {missing.map((m) => m.label).join(", ")}
    </p>
  );
}

/* ------------------------- ตารางอันดับเข้าถึงได้ ------------------------- */

export function RankedTable({ rows, unit }: { rows: RankingRow[]; unit: string }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-0 border-collapse text-[13px] sm:text-sm">
        <caption className="sr-only">ตารางอันดับค่าที่ยืนยันแล้วรายอำเภอ</caption>
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className="py-2 pr-3 font-semibold text-muted-foreground">
              อันดับ
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold text-muted-foreground">
              อำเภอ
            </th>
            <th scope="col" className="py-2 text-right font-semibold text-muted-foreground">
              ค่า ({unit})
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} className="border-b border-border last:border-0">
              <td className="py-2 pr-3 text-muted-foreground">{r.value === null ? "—" : i + 1}</td>
              <td className="py-2 pr-3 font-medium break-words text-foreground">{r.label}</td>
              <td className="py-2 text-right font-medium text-foreground">
                {r.value === null ? (
                  <span className="rounded-sm bg-neutral-status-bg px-1.5 py-0.5 text-xs text-neutral-status">
                    ไม่มีข้อมูล
                  </span>
                ) : (
                  r.value.toLocaleString("th-TH")
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ----------------------- DistrictSituationVisual ----------------------- */

export function DistrictSituationVisual({
  title,
  howToRead,
  meta,
  coverage,
  rows,
  districts,
  unit,
  selector,
}: {
  title: string;
  howToRead: string;
  meta: VisualMeta;
  coverage: Coverage;
  rows: RankingRow[];
  districts: DistrictRecord[];
  unit: string;
  selector?: ReactNode;
}) {
  const warning =
    coverage.covered < coverage.expected && coverage.mode !== "insufficient"
      ? `ข้อมูลครอบคลุมเพียง ${coverage.covered} จาก ${coverage.expected} อำเภอ ผลลัพธ์จึงยังไม่ใช่ภาพทั้งจังหวัด พื้นที่สีเทาบนแผนที่คือไม่มีข้อมูล ไม่ใช่ศูนย์หรือปลอดภัย`
      : coverage.mode === "insufficient"
        ? `ข้อมูลครอบคลุมต่ำกว่าครึ่งของอำเภอทั้งหมด ระบบจึงไม่แสดงแผนที่เพื่อป้องกันการตีความผิด แสดงเฉพาะอันดับที่ยืนยันแล้ว`
        : null;

  const showChoropleth = coverage.canRenderMap;
  const showPointMap = !showChoropleth && coverage.canRenderPointMap;
  const hasMap = showChoropleth || showPointMap;

  return (
    <VerifiedVisualizationFrame
      title={title}
      howToRead={howToRead}
      meta={{
        ...meta,
        coverageLabel: `ทะเบียนพื้นที่ ${coverage.registryCount}/${coverage.expected} อำเภอ · ค่าตัวชี้วัดที่ยืนยันแล้ว ${coverage.covered}/${coverage.expected} อำเภอ`,
      }}
      badge={<DataCoverageBadge covered={coverage.covered} expected={coverage.expected} mode={coverage.mode} />}
      warning={warning}
    >
      {selector}

      <p className="mb-3 text-xs text-muted-foreground">
        ทะเบียนพื้นที่ {coverage.registryCount}/{coverage.expected} อำเภอ · ค่าตัวชี้วัดที่ยืนยันแล้ว{" "}
        {coverage.covered}/{coverage.expected} อำเภอ · ไม่มีข้อมูลไม่เท่ากับศูนย์
      </p>

      {showPointMap && (
        <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
          ยังไม่มีขอบเขตอำเภอ (polygon) ที่ผ่านการยืนยัน จึงแสดงแผนที่จุดจากพิกัดกึ่งกลางแทน
        </p>
      )}
      {showChoropleth && <Choropleth districts={districts} rows={rows} unit={unit} />}
      {showPointMap && <DistrictPointMap districts={districts} rows={rows} unit={unit} />}

      {hasMap ? (
        <details className="mt-4 rounded-md border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-foreground">
            ดูตารางรายอำเภอสำหรับตรวจสอบ
          </summary>
          <div className="border-t border-border px-3 pt-2 pb-3">
            <RankedTable rows={rows} unit={unit} />
          </div>
        </details>
      ) : (
        <div>
          <h4 className="text-sm font-semibold text-foreground">อันดับรายอำเภอ (ค่าที่ยืนยันแล้ว)</h4>
          <div className="mt-2">
            <RankedTable rows={rows} unit={unit} />
          </div>
        </div>
      )}
    </VerifiedVisualizationFrame>
  );
}

/** ย่อชื่ออำเภอที่ยาวเฉพาะรายการที่กำหนด เพื่อให้ป้ายบนแผนที่อ่านได้ ชื่อเต็มยังอยู่ใน tooltip */
const SHORT_DISTRICT_NAME: Record<string, string> = {
  เมืองนครราชสีมา: "เมืองฯ",
  เฉลิมพระเกียรติ: "เฉลิมฯ",
  ขามสะแกแสง: "ขามสะแกฯ",
  แก้งสนามนาง: "แก้งฯ",
  พระทองคำ: "พระทองคำ",
  บัวลาย: "บัวลาย",
};

function shortDistrictName(name: string): string {
  const clean = name.replace(/^อำเภอ/, "");
  return SHORT_DISTRICT_NAME[clean] ?? (clean.length > 8 ? `${clean.slice(0, 7)}ฯ` : clean);
}

/** ข้อความบนแผนที่ต้องอ่านได้ทุกเฉดสี ใช้ halo ด้วย paint-order */
const mapLabelStyle = {
  paintOrder: "stroke",
  stroke: "var(--color-card)",
  strokeLinejoin: "round",
} as const;

function compactValue(v: number): string {
  return v >= 100000
    ? `${(v / 1000).toLocaleString("th-TH", { maximumFractionDigits: 0 })}พัน`
    : v.toLocaleString("th-TH", { maximumFractionDigits: 1 });
}


/**
 * แผนที่จุดเชิงสัดส่วนรายอำเภอ (proportional symbol map)
 * ใช้พิกัดกึ่งกลางจริงจากฐานข้อมูลเท่านั้น ห้ามวางจุดแบบสุ่มและห้ามสร้าง polygon ปลอม
 * ขนาดจุดใช้ sqrt scale เพื่อให้พื้นที่ของจุดสัมพันธ์กับค่า ไม่หลอกตา
 */
function DistrictPointMap({
  districts,
  rows,
  unit,
}: {
  districts: DistrictRecord[];
  rows: RankingRow[];
  unit: string;
}) {
  const valueOf = new Map(rows.map((r) => [r.key, r.value]));
  const points = districts
    .map((d) => ({ d, c: districtCentroid(d), v: valueOf.get(d.id) ?? null }))
    .filter((p): p is { d: DistrictRecord; c: [number, number]; v: number | null } => p.c !== null);
  const known = points.filter((p) => p.v !== null) as { d: DistrictRecord; c: [number, number]; v: number }[];
  if (points.length === 0 || known.length === 0) return null;

  const lons = points.map((p) => p.c[0]);
  const lats = points.map((p) => p.c[1]);
  const minX = Math.min(...lons);
  const maxX = Math.max(...lons);
  const minY = Math.min(...lats);
  const maxY = Math.max(...lats);
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const pad = 8;
  const width = 100;
  const height = Math.max(60, Math.min(120, (h / w) * 100));
  const maxV = Math.max(...known.map((p) => p.v));
  const rOf = (v: number) => 1.4 + Math.sqrt(Math.max(v, 0) / (maxV || 1)) * 3.4;
  const px = (lon: number) => pad + ((lon - minX) / w) * (width - pad * 2);
  const py = (lat: number) => pad + ((maxY - lat) / h) * (height - pad * 2);

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="แผนที่จุดเชิงสัดส่วนรายอำเภอ แสดงชื่ออำเภอและค่าพร้อมหน่วยกำกับบนพื้นที่แต่ละอำเภอ จุดวางตามพิกัดกึ่งกลางจริง ขนาดจุดสัมพันธ์กับค่า ข้อมูลเดียวกับตารางตรวจสอบรายอำเภอ"
      >
        {points
          .filter((p) => p.v === null)
          .map((p) => (
            <g key={p.d.id}>
              <circle
                cx={px(p.c[0])}
                cy={py(p.c[1])}
                r={1.4}
                fill="none"
                stroke="var(--color-neutral-status)"
                strokeWidth={0.4}
                strokeDasharray="0.8 0.8"
              >
                <title>{p.d.nameTh}: ไม่มีข้อมูลในไฟล์ต้นทางช่วงนี้ (ไม่ใช่ค่าศูนย์)</title>
              </circle>
            </g>
          ))}
        {[...known]
          .sort((a, b) => b.v - a.v)
          .map((p) => (
            <circle
              key={p.d.id}
              cx={px(p.c[0])}
              cy={py(p.c[1])}
              r={rOf(p.v)}
              fill="var(--color-teal)"
              fillOpacity={0.55}
              stroke="var(--color-teal)"
              strokeWidth={0.35}
            >
              <title>
                {p.d.nameTh}: {p.v.toLocaleString("th-TH")} {unit}
              </title>
            </circle>
          ))}
        {points.map((p) => {
          const x = Math.min(width - 2, Math.max(2, px(p.c[0])));
          const y = py(p.c[1]);
          const top = Math.min(height - 3.6, Math.max(3, y - (p.v === null ? 1.4 : rOf(p.v)) - 3.2));
          return (
            <text
              key={`l-${p.d.id}`}
              x={x}
              y={top}
              textAnchor="middle"
              fontSize={1.9}
              fontWeight={600}
              fill="var(--color-foreground)"
              strokeWidth={0.7}
              style={mapLabelStyle}
            >
              <tspan x={x} dy={0}>
                {shortDistrictName(p.d.nameTh)}
              </tspan>
              <tspan x={x} dy={2.1} fontWeight={400}>
                {p.v === null ? "ไม่มีข้อมูล" : `${compactValue(p.v)} ${unit}`}
              </tspan>
            </text>
          );
        })}

      </svg>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span
          className="inline-block h-3 w-3 rounded-full border border-dashed border-neutral-status"
          aria-hidden
        />
        <span className="font-semibold text-foreground">สีเทา = ไม่มีข้อมูล ไม่ใช่ศูนย์</span>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        นี่คือ “แผนที่จุด” ไม่ใช่แผนที่ระบายสีขอบเขต จุดวางตามพิกัดกึ่งกลางจริงของแต่ละอำเภอ
        ขนาดจุดใหญ่ขึ้นตามค่าที่สูงขึ้น (สเกลรากที่สอง) วงกลมเส้นประคือ “ไม่มีข้อมูล” ไม่ใช่ค่าเป็นศูนย์
        แตะหรือชี้ที่จุดเพื่อดูชื่ออำเภอและค่าพร้อมหน่วย
      </p>
    </div>
  );
}

/**
 * แผนที่ระบายสีระดับอำเภอ ใช้เฉพาะเมื่อมีขอบเขตที่ยืนยันแล้วและครอบคลุม >= 80%
 * ใช้ไล่เฉดสีเดียว (sequential) ปลอดภัยต่อผู้มีภาวะตาบอดสี ไม่ใช้สีรุ้ง
 */
function Choropleth({
  districts,
  rows,
  unit,
}: {
  districts: DistrictRecord[];
  rows: RankingRow[];
  unit: string;
}) {
  const valueOf = new Map(rows.map((r) => [r.key, r.value]));
  const known = rows.filter((r) => r.value !== null).map((r) => r.value as number);
  const min = Math.min(...known);
  const max = Math.max(...known);
  const span = max - min || 1;

  const shapes = districts
    .map((d) => ({ d, poly: firstPolygon(d.boundaryGeojson) }))
    .filter((s): s is { d: DistrictRecord; poly: [number, number][] } => s.poly !== null);
  if (shapes.length === 0) return null;

  const xs = shapes.flatMap((s) => s.poly.map((p) => p[0]));
  const ys = shapes.flatMap((s) => s.poly.map((p) => p[1]));
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const vbHeight = (h / w) * 100;
  const px = (lon: number) => ((lon - minX) / w) * 100;
  const py = (lat: number) => ((maxY - lat) / w) * 100;

  return (
    <div>
      <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 100 ${vbHeight.toFixed(2)}`}
        className="h-auto w-full min-w-[560px]"
        role="img"
        aria-label="แผนที่ระบายสีระดับอำเภอ แสดงชื่ออำเภอและค่าพร้อมหน่วยกำกับบนพื้นที่แต่ละอำเภอ ข้อมูลเดียวกับตารางตรวจสอบรายอำเภอ"
      >
        <defs>
          <pattern id="nodata-hatch" width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill="var(--color-neutral-status-bg)" />
            <path d="M0 4 L4 0" stroke="var(--color-neutral-status)" strokeWidth="0.7" />
          </pattern>
        </defs>
        {shapes.map(({ d, poly }) => {
          const v = valueOf.get(d.id) ?? null;
          const t = v === null ? null : (v - min) / span;
          const fill =
            t === null
              ? "url(#nodata-hatch)"
              : `color-mix(in oklab, var(--color-teal) ${Math.round(18 + t * 72)}%, var(--color-background))`;
          const points = poly.map(([x, y]) => `${px(x).toFixed(2)},${py(y).toFixed(2)}`).join(" ");
          return (
            <polygon
              key={d.id}
              points={points}
              fill={fill}
              stroke="var(--color-border)"
              strokeWidth={0.3}
            >
              <title>
                {d.nameTh}:{" "}
                {v === null ? "ไม่มีข้อมูลในไฟล์ต้นทางช่วงนี้ (ไม่ใช่ค่าศูนย์)" : `${v} ${unit}`}
              </title>
            </polygon>
          );
        })}
        {/* ป้ายชื่อ+ค่าวางที่พิกัดกึ่งกลางจริง หากไม่มีจึงใช้จุดกึ่งกลางของ polygon เท่านั้น */}
        {shapes.map(({ d, poly }) => {
          const centroid = districtCentroid(d);
          const anchor: [number, number] =
            centroid ??
            ([
              poly.reduce((a, p) => a + p[0], 0) / poly.length,
              poly.reduce((a, p) => a + p[1], 0) / poly.length,
            ] as [number, number]);
          const v = valueOf.get(d.id) ?? null;
          const x = Math.min(98, Math.max(2, px(anchor[0])));
          const y = Math.min(vbHeight - 2.4, Math.max(2.4, py(anchor[1])));
          return (
            <text
              key={`lbl-${d.id}`}
              x={x}
              y={y}
              textAnchor="middle"
              fontSize={1.9}
              fontWeight={600}
              fill="var(--color-foreground)"
              strokeWidth={0.7}
              style={mapLabelStyle}
            >
              <title>
                {d.nameTh}:{" "}
                {v === null
                  ? "ไม่มีข้อมูลในไฟล์ต้นทางช่วงนี้ (ไม่ใช่ค่าศูนย์)"
                  : `${v.toLocaleString("th-TH")} ${unit}`}
              </title>
              <tspan x={x} dy={0}>
                {shortDistrictName(d.nameTh)}
              </tspan>
              <tspan x={x} dy={2.1} fontWeight={400}>
                {v === null ? "ไม่มีข้อมูล" : `${compactValue(v)} ${unit}`}
              </tspan>
            </text>
          );
        })}
      </svg>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <span
          className="inline-block h-3 w-3 rounded-[2px] border border-neutral-status bg-neutral-status-bg"
          aria-hidden
        />
        <span className="font-semibold text-foreground">สีเทา = ไม่มีข้อมูล ไม่ใช่ศูนย์</span>
        <span>อำเภอที่ไม่มีค่าจะยังคงอยู่บนแผนที่ด้วยลายทแยงสีเทา</span>
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        แผนที่เลื่อนแนวนอนได้บนจอเล็ก · เฉดเข้มขึ้นหมายถึงค่าสูงขึ้น พื้นที่ลายทแยงสีเทาคือ “ไม่มีข้อมูล” ไม่ใช่ค่าเป็นศูนย์
      </p>

    </div>
  );
}

function firstPolygon(geo: unknown): [number, number][] | null {
  const g = geo as { type?: string; coordinates?: unknown; geometry?: unknown } | null;
  if (!g) return null;
  if (g.geometry) return firstPolygon(g.geometry);
  const c = g.coordinates as unknown;
  if (!Array.isArray(c)) return null;
  const ring = g.type === "MultiPolygon" ? (c as unknown[])[0] : c;
  const outer = Array.isArray(ring) ? (ring as unknown[])[0] : null;
  if (!Array.isArray(outer)) return null;
  const pts = (outer as unknown[]).filter(
    (p): p is [number, number] => Array.isArray(p) && p.length >= 2 && typeof p[0] === "number",
  );
  return pts.length >= 3 ? pts : null;
}

/* ----------------------- VerifiedTimeSeriesChart ----------------------- */

export function VerifiedTimeSeriesChart({
  points,
  unit,
  ariaLabel,
}: {
  points: SeriesPoint[];
  unit: string;
  ariaLabel: string;
}) {
  const hasBand = points.some((p) => p.lower !== null && p.upper !== null);
  const data = points.map((p) => ({
    period: p.period,
    value: p.value,
    band: hasBand && p.lower !== null && p.upper !== null ? [p.lower, p.upper] : null,
  }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 16, left: -8, bottom: 0 }} aria-label={ariaLabel}>
          <CartesianGrid {...grid} />
          <XAxis dataKey="period" {...axis} />
          <YAxis {...axis} />
          <Tooltip {...tooltipStyle} formatter={(v: number) => `${v} ${unit}`} />
          {hasBand && (
            <Area
              dataKey="band"
              name="ช่วงความไม่แน่นอน"
              stroke="none"
              fill="var(--color-forecast)"
              fillOpacity={0.18}
              isAnimationActive={false}
            />
          )}
          {/* linear เท่านั้น ไม่ทำให้เส้นโค้งเรียบเกินจริง */}
          <Line
            type="linear"
            dataKey="value"
            name="ค่าที่ยืนยันแล้ว"
            stroke="var(--color-teal)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "var(--color-teal)" }}
            connectNulls={false}
            isAnimationActive={false}
          >
            <LabelList dataKey="value" position="top" fill="var(--color-foreground)" fontSize={11} />
          </Line>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------------------- KpiBulletChart ---------------------------- */

export function KpiBulletChart({
  current,
  reference,
  referenceLabel,
  max,
  unit,
}: {
  current: number;
  reference: number;
  referenceLabel: string;
  max: number;
  unit: string;
}) {
  const data = [{ name: "ค่าปัจจุบัน", value: current }];
  return (
    <div>
      <div className="h-24 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 60, left: 4, bottom: 8 }}>
            <XAxis type="number" domain={[0, max]} {...axis} />
            <YAxis type="category" dataKey="name" width={92} {...axis} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => `${v} ${unit}`} />
            <ReferenceLine
              x={reference}
              stroke="var(--color-foreground)"
              strokeWidth={2}
              label={{ value: "ค่าเทียบ", position: "top", fill: "var(--color-foreground)", fontSize: 11 }}
            />
            <Bar dataKey="value" radius={2} isAnimationActive={false}>
              <Cell fill="var(--color-teal)" />
              <LabelList
                dataKey="value"
                position="right"
                fill="var(--color-foreground)"
                fontSize={11}
                formatter={(v: number) => `${v} ${unit}`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        เส้นแนวตั้งคือ {referenceLabel}: {reference.toLocaleString("th-TH")} {unit}
      </p>
    </div>
  );
}
