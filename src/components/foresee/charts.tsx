import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import {
  compositionSeries,
  economySeries,
  forecastBandSeries,
  populationSeries,
  rainfallSeries,
  scenarioSeries,
  sectorComparison,
  sectorTrend,
} from "@/lib/foresee-data";

/* แกนและเส้นกริดคอนทราสต์สูง อ่านง่ายโดยไม่ต้องพึ่ง tooltip */
const axis = {
  stroke: "var(--color-muted-foreground)",
  fontSize: 12,
  tick: { fill: "var(--color-muted-foreground)", fontSize: 12 },
  tickLine: false,
};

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
};

const legend = {
  wrapperStyle: { fontSize: 12, color: "var(--color-foreground)", paddingTop: 8 },
};

const labelStyle = { fill: "var(--color-foreground)", fontSize: 11 } as const;

function Frame({ children, height = "h-64" }: { children: React.ReactElement; height?: string }) {
  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Sparkline (แนวโน้มย่อในการ์ด) ---------- */

export function Sparkline({
  values,
  adverse = false,
  ariaLabel,
}: {
  values: number[];
  adverse?: boolean;
  ariaLabel: string;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 30 - ((v - min) / span) * 26 - 2;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  const stroke = adverse ? "var(--color-risk)" : "var(--color-teal)";
  const last = values[values.length - 1]!;
  const lastX = 100;
  const lastY = 30 - ((last - min) / span) * 26 - 2;

  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      role="img"
      aria-label={ariaLabel}
      className="h-10 w-full"
    >
      <polyline points={points} fill="none" stroke={stroke} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <circle cx={lastX} cy={lastY} r={2.2} fill={stroke} />
    </svg>
  );
}

/* ---------- Bullet / progress เทียบเป้าหมาย ---------- */

export function BulletBar({
  current,
  target,
  max,
  unit,
  adverse = false,
}: {
  current: number;
  target: number;
  max: number;
  unit: string;
  adverse?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const targetPct = Math.max(0, Math.min(100, (target / max) * 100));
  return (
    <div>
      <div
        className="relative h-3 w-full rounded-sm bg-neutral-status-bg"
        role="img"
        aria-label={`ค่าปัจจุบัน ${current} ${unit} เทียบค่าอ้างอิง ${target} ${unit}`}
      >
        <div
          className={`h-3 rounded-sm ${adverse ? "bg-risk" : "bg-teal"}`}
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-[-3px] h-[18px] w-[3px] bg-foreground"
          style={{ left: `calc(${targetPct}% - 1.5px)` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        ปัจจุบัน {current} {unit} · ค่าอ้างอิง/เป้าหมาย {target} {unit}
      </p>
    </div>
  );
}

/* ---------- แนวโน้ม: ประชากร ---------- */

export function PopulationChart() {
  return (
    <Frame>
      <LineChart data={populationSeries} margin={{ top: 16, right: 16, left: -12, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="year" type="category" {...axis} />
        <YAxis domain={["dataMin - 20", "dataMax + 20"]} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend {...legend} />
        <Line
          type="monotone"
          dataKey="actual"
          name="ค่าจริง (จำลอง)"
          stroke="var(--color-chart-2)"
          strokeWidth={2.5}
          connectNulls
        >
          <LabelList dataKey="actual" position="top" {...labelStyle} />
        </Line>
        <Line
          type="monotone"
          dataKey="forecast"
          name="ค่าประมาณการ (จำลอง)"
          stroke="var(--color-chart-1)"
          strokeDasharray="6 4"
          strokeWidth={2.5}
          connectNulls
        >
          <LabelList dataKey="forecast" position="bottom" {...labelStyle} />
        </Line>
      </LineChart>
    </Frame>
  );
}

/* ---------- องค์ประกอบ: 100% stacked ---------- */

export function CompositionChart() {
  const data = compositionSeries.map((d) => {
    const total = d.agri + d.industry + d.service;
    return {
      quarter: d.quarter,
      agri: Math.round((d.agri / total) * 1000) / 10,
      industry: Math.round((d.industry / total) * 1000) / 10,
      service: Math.round((d.service / total) * 1000) / 10,
    };
  });
  return (
    <Frame>
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid {...grid} horizontal={false} />
        <XAxis type="number" domain={[0, 100]} unit="%" {...axis} />
        <YAxis type="category" dataKey="quarter" width={64} {...axis} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => `${v}%`} />
        <Legend {...legend} />
        <Bar dataKey="agri" name="เกษตร" stackId="a" fill="var(--color-chart-1)">
          <LabelList dataKey="agri" position="center" fill="#FFFFFF" fontSize={11} formatter={(v: number) => `${v}%`} />
        </Bar>
        <Bar dataKey="industry" name="อุตสาหกรรม" stackId="a" fill="var(--color-chart-2)">
          <LabelList dataKey="industry" position="center" fill="#FFFFFF" fontSize={11} formatter={(v: number) => `${v}%`} />
        </Bar>
        <Bar dataKey="service" name="บริการ" stackId="a" fill="var(--color-chart-3)">
          <LabelList dataKey="service" position="center" fill="#FFFFFF" fontSize={11} formatter={(v: number) => `${v}%`} />
        </Bar>
      </BarChart>
    </Frame>
  );
}

/** คงชื่อเดิมไว้เพื่อไม่ให้เกิดคอมโพเนนต์ซ้ำซ้อน */
export function EconomyChart() {
  return <CompositionChart />;
}

/* ---------- เปรียบเทียบ: แท่งแนวนอนเรียงลำดับ ---------- */

export function ComparisonBars() {
  const data = [...sectorComparison].sort((a, b) => b.value - a.value);
  return (
    <Frame height="h-72">
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 40, left: 8, bottom: 0 }}>
        <CartesianGrid {...grid} horizontal={false} />
        <XAxis type="number" unit="%" {...axis} />
        <YAxis type="category" dataKey="name" width={140} {...axis} />
        <Tooltip {...tooltipStyle} formatter={(v: number) => `${v}%`} />
        <ReferenceLine x={0} stroke="var(--color-foreground)" />
        <Bar dataKey="value" name="เปลี่ยนแปลงเทียบปีก่อน (จำลอง)" radius={2}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.value < 0 ? "var(--color-risk)" : "var(--color-chart-1)"} />
          ))}
          <LabelList dataKey="value" position="right" {...labelStyle} formatter={(v: number) => `${v > 0 ? "+" : ""}${v}%`} />
        </Bar>
      </BarChart>
    </Frame>
  );
}

/* ---------- ปริมาณฝน ---------- */

export function RainfallChart() {
  return (
    <Frame>
      <AreaChart data={rainfallSeries} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="month" {...axis} />
        <YAxis unit=" มม." width={64} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend {...legend} />
        <Area
          type="monotone"
          dataKey="rain"
          name="ปริมาณฝน (จำลอง)"
          stroke="var(--color-chart-1)"
          strokeWidth={2.5}
          fill="var(--color-chart-1)"
          fillOpacity={0.16}
        />
        <Area
          type="monotone"
          dataKey="avg"
          name="ค่าเฉลี่ยอ้างอิง (จำลอง)"
          stroke="var(--color-chart-2)"
          strokeWidth={2}
          strokeDasharray="6 4"
          fill="none"
        />
      </AreaChart>
    </Frame>
  );
}

/* ---------- ฉากทัศน์ ---------- */

export function ScenarioChart() {
  return (
    <Frame height="h-72">
      <LineChart data={scenarioSeries} margin={{ top: 16, right: 56, left: -12, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="period" {...axis} />
        <YAxis domain={[94, 111]} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend {...legend} />
        <Line type="monotone" dataKey="upside" name="Upside (ดีกว่าคาด)" stroke="var(--color-chart-1)" strokeWidth={2.5} strokeDasharray="6 4" />
        <Line type="monotone" dataKey="baseline" name="Baseline (กรณีฐาน)" stroke="var(--color-chart-2)" strokeWidth={3} />
        <Line type="monotone" dataKey="downside" name="Downside (แย่กว่าคาด)" stroke="var(--color-risk)" strokeWidth={2.5} strokeDasharray="2 3" />
      </LineChart>
    </Frame>
  );
}

/* ---------- ค่าจริง + คาดการณ์ + แถบความไม่แน่นอน ---------- */

export function ForecastChart() {
  const data = forecastBandSeries.map((d) => ({
    ...d,
    bandBase: d.lower,
    bandSpan: d.lower != null && d.upper != null ? d.upper - d.lower : null,
  }));
  return (
    <Frame height="h-72">
      <AreaChart data={data} margin={{ top: 16, right: 24, left: -12, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="period" {...axis} />
        <YAxis domain={[96, 108]} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend {...legend} />
        <Area
          type="monotone"
          dataKey="bandBase"
          stackId="band"
          stroke="none"
          fill="none"
          legendType="none"
          name="ขอบล่างช่วงคาดการณ์"
        />
        <Area
          type="monotone"
          dataKey="bandSpan"
          stackId="band"
          stroke="none"
          fill="var(--color-chart-1)"
          fillOpacity={0.18}
          name="ช่วงความไม่แน่นอน 80% (จำลอง)"
        />
        <Line type="monotone" dataKey="actual" name="ค่าจริง (จำลอง)" stroke="var(--color-chart-2)" strokeWidth={3} connectNulls dot={false} />
        <Line
          type="monotone"
          dataKey="forecast"
          name="ค่าคาดการณ์ (จำลอง)"
          stroke="var(--color-chart-1)"
          strokeWidth={3}
          strokeDasharray="6 4"
          connectNulls
          dot={false}
        />
      </AreaChart>
    </Frame>
  );
}

/* ---------- แนวโน้มรายสาขา ---------- */

export function SectorTrendChart() {
  return (
    <Frame>
      <LineChart data={sectorTrend} margin={{ top: 16, right: 24, left: -12, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="period" {...axis} />
        <YAxis domain={[90, 112]} {...axis} />
        <Tooltip {...tooltipStyle} />
        <Legend {...legend} />
        <ReferenceLine y={100} stroke="var(--color-muted-foreground)" strokeDasharray="4 4" />
        <Line type="monotone" dataKey="value" name="ดัชนีสาขา (จำลอง)" stroke="var(--color-chart-1)" strokeWidth={3}>
          <LabelList dataKey="value" position="top" {...labelStyle} />
        </Line>
        <Line
          type="monotone"
          dataKey="benchmark"
          name="ค่าอ้างอิง = 100 (จำลอง)"
          stroke="var(--color-chart-2)"
          strokeDasharray="6 4"
          strokeWidth={2}
          dot={false}
        />
      </LineChart>
    </Frame>
  );
}
