import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  CircleAlert,
  Database,
  FileText,
  LayoutGrid,
  Minus,
  OctagonAlert,
  ShieldCheck,
} from "lucide-react";
import { fetchLatestEditionDashboard, type ActionItem, type EditionDashboard } from "@/lib/stories";

/* ---------- helpers ---------- */

const STATUS_CLASS: Record<string, { bar: string; text: string; Icon: typeof CheckCircle2 }> = {
  urgent: { bar: "bg-risk", text: "text-risk", Icon: OctagonAlert },
  watch: { bar: "bg-amber", text: "text-amber", Icon: CircleAlert },
  steady: { bar: "bg-neutral-status", text: "text-neutral-status", Icon: Minus },
  good: { bar: "bg-success", text: "text-success", Icon: CheckCircle2 },
};

function ChartFrame({
  title,
  interpretation,
  footnote,
  srSummary,
  children,
}: {
  title: string;
  interpretation: string;
  footnote: string;
  srSummary: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="surface-panel m-0 p-5">
      <figcaption>
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{interpretation}</p>
      </figcaption>
      <p className="sr-only">{srSummary}</p>
      <div className="mt-4">{children}</div>
      <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        {footnote}
      </p>
    </figure>
  );
}

function NotEnoughData({ title }: { title: string }) {
  return (
    <figure className="surface-panel m-0 p-5">
      <figcaption className="text-base font-bold text-foreground">{title}</figcaption>
      <p className="mt-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
        ข้อมูลจริงยังไม่เพียงพอสำหรับกราฟประเภทนี้
      </p>
    </figure>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-muted ${className}`} aria-hidden />;
}

function thaiDate(date: string | null | undefined) {
  if (!date) return "—";
  const d = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
}

/* ---------- 1. ระดับความสนใจของฉบับนี้ ---------- */

function AttentionBar({ data }: { data: EditionDashboard }) {
  const total = data.statusCounts.reduce((s, x) => s + x.count, 0);
  if (total === 0) return <NotEnoughData title="ระดับความสนใจของฉบับนี้" />;

  const asOf = `ฉบับ ${thaiDate(data.edition?.editionDate)} รอบ ${data.edition?.slot ?? "—"} น.`;

  return (
    <ChartFrame
      title="ระดับความสนใจของฉบับนี้"
      interpretation={`ฉบับนี้มีทั้งหมด ${total} เรื่อง แบ่งตามระดับสถานะที่บรรณาธิการกำหนดให้แต่ละเรื่อง ความยาวของแถบคือสัดส่วนจำนวนเรื่อง ไม่ใช่มูลค่าหรือความรุนแรง`}
      footnote={`ที่มา: ตารางเรื่องที่เผยแพร่แล้วในระบบ (${asOf}) · ข้อจำกัด: นับจำนวนเรื่องเท่านั้น เรื่องหนึ่งเรื่องอาจครอบคลุมหลายพื้นที่`}
      srSummary={`สัดส่วนจำนวนเรื่องตามสถานะ: ${data.statusCounts
        .map((s) => `${s.label} ${s.count} เรื่อง`)
        .join(", ")} จากทั้งหมด ${total} เรื่อง`}
    >
      <div className="flex h-8 w-full overflow-hidden rounded-md border border-border" role="presentation">
        {data.statusCounts.map((s) => (
          <div
            key={s.key}
            className={`flex items-center justify-center ${STATUS_CLASS[s.key]?.bar ?? "bg-neutral-status"}`}
            style={{ width: `${(s.count / total) * 100}%` }}
          >
            <span className="px-1 text-xs font-bold text-primary-foreground">{s.count}</span>
          </div>
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {data.statusCounts.map((s) => {
          const style = STATUS_CLASS[s.key];
          const Icon = style?.Icon ?? Minus;
          return (
            <li key={s.key} className="flex items-center gap-1.5 text-sm">
              <Icon className={`h-4 w-4 shrink-0 ${style?.text ?? ""}`} aria-hidden />
              <span className="font-semibold text-foreground">{s.label}</span>
              <span className="text-muted-foreground">
                {s.count} เรื่อง ({Math.round((s.count / total) * 100)}%)
              </span>
            </li>
          );
        })}
      </ul>
    </ChartFrame>
  );
}

/* ---------- 2. ประเด็นที่ครอบคลุม ---------- */

function CoverageBars({ data }: { data: EditionDashboard }) {
  if (data.sectorCounts.length === 0) return <NotEnoughData title="ประเด็นที่ครอบคลุมในฉบับนี้" />;
  const max = Math.max(...data.sectorCounts.map((s) => s.count));

  return (
    <ChartFrame
      title="ประเด็นที่ครอบคลุมในฉบับนี้"
      interpretation="จำนวนเรื่องที่เผยแพร่แยกตามด้านของจังหวัด เรียงจากมากไปน้อย ตัวเลขคือจำนวนเรื่อง ไม่ใช่มูลค่าหรือขนาดผลกระทบ"
      footnote={`ที่มา: ตารางเรื่องและทะเบียนด้าน (sectors) ในระบบ · ฉบับ ${thaiDate(
        data.edition?.editionDate,
      )} รอบ ${data.edition?.slot ?? "—"} น. · ข้อจำกัด: ด้านที่ไม่มีเรื่องในรอบนี้จะไม่ปรากฏ`}
      srSummary={`จำนวนเรื่องแยกตามด้าน: ${data.sectorCounts
        .map((s) => `${s.name} ${s.count} เรื่อง`)
        .join(", ")}`}
    >
      <ul className="space-y-2.5">
        {data.sectorCounts.map((s) => (
          <li key={s.slug} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3">
            <Link
              to="/app/sectors/$slug"
              params={{ slug: s.slug }}
              className="truncate text-sm font-medium text-foreground hover:text-teal"
              title={s.name}
            >
              {s.name}
            </Link>
            <div className="flex items-center gap-2">
              <div
                className="h-5 min-w-1 rounded-sm bg-teal"
                style={{ width: `${(s.count / max) * 100}%` }}
              />
              <span className="text-sm font-bold text-foreground">{s.count}</span>
            </div>
          </li>
        ))}
      </ul>
    </ChartFrame>
  );
}

/* ---------- 3. จากข้อมูลสู่การลงมือทำ ---------- */

const HORIZONS: { key: ActionItem["horizon"]; label: string; hint: string }[] = [
  { key: "near", label: "7–30 วัน", hint: "สิ่งที่ควรติดตามหรือเตรียมการในระยะใกล้" },
  { key: "mid", label: "90 วัน", hint: "สิ่งที่ควรวางแผนภายในไตรมาสนี้" },
  { key: "long", label: "หลายเดือนขึ้นไป", hint: "ประเด็นเชิงโครงสร้างที่ต้องเตรียมล่วงหน้า" },
];

function ActionBoard({ data }: { data: EditionDashboard }) {
  if (data.actions.length === 0) {
    return (
      <figure className="surface-panel m-0 p-5">
        <figcaption className="text-base font-bold text-foreground">จากข้อมูลสู่การลงมือทำ</figcaption>
        <p className="mt-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          ข้อมูลจริงยังไม่เพียงพอสำหรับกราฟประเภทนี้ — ส่วน “สิ่งที่จะเกิดขึ้นต่อไป” จะแสดงเฉพาะเรื่องที่ระดับสมาชิกของคุณมีสิทธิ์อ่าน
        </p>
      </figure>
    );
  }

  return (
    <ChartFrame
      title="จากข้อมูลสู่การลงมือทำ"
      interpretation="รวบรวมข้อความ “สิ่งที่จะเกิดขึ้นต่อไป” จากเรื่องที่คุณมีสิทธิ์อ่าน จัดกลุ่มตามช่วงเวลาที่ระบุไว้ในเนื้อหา ไม่ใช่การคำนวณพยากรณ์ใหม่"
      footnote={`ที่มา: เนื้อหาฉบับปัจจุบันของแต่ละเรื่อง (report_versions) ที่สิทธิ์การเข้าถึงอนุญาต · ข้อจำกัด: การจัดกลุ่มช่วงเวลาอ้างอิงถ้อยคำในเนื้อหา หากไม่ระบุจะจัดอยู่ในระยะใกล้`}
      srSummary={`รายการสิ่งที่ต้องทำต่อ ${data.actions.length} รายการ จัดกลุ่มเป็น 3 ช่วงเวลา`}
    >
      <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        {HORIZONS.map((h) => {
          const items = data.actions.filter((a) => a.horizon === h.key);
          return (
            <div key={h.key} className="section-tint-forecast p-4">
              <p className="inline-flex rounded-sm bg-forecast px-2 py-1 text-xs font-bold text-forecast-foreground">
                {h.label}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">{h.hint}</p>
              {items.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">ยังไม่มีรายการในช่วงเวลานี้</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {items.map((a) => (
                    <li key={`${a.reportId}-${a.horizon}`} className="border-b border-border pb-3 last:border-0 last:pb-0">
                      <p className="text-sm font-semibold leading-snug text-foreground">{a.headline}</p>
                      {a.sectorName && <p className="mt-0.5 text-xs text-muted-foreground">{a.sectorName}</p>}
                      <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-foreground">{a.text}</p>
                      <Link
                        to="/app/reports/$reportId"
                        params={{ reportId: a.reportId }}
                        className="mt-1 inline-block text-xs font-semibold text-teal underline"
                      >
                        อ่านเรื่องเต็ม
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </ChartFrame>
  );
}

/* ---------- KPI row ---------- */

function KpiRow({ data }: { data: EditionDashboard }) {
  const items = [
    { icon: FileText, label: "เรื่องในฉบับนี้", value: `${data.kpi.reportCount}`, note: "เรื่องที่เผยแพร่แล้วในรอบล่าสุด" },
    { icon: LayoutGrid, label: "ด้านที่ครอบคลุม", value: `${data.kpi.domainCount}`, note: "จาก 14 ด้านของจังหวัด" },
    {
      icon: Database,
      label: "แหล่งข้อมูลที่เชื่อมโยง",
      value: `${data.kpi.linkedSourceCount}`,
      note: "นับเฉพาะเนื้อหาที่คุณมีสิทธิ์อ่าน",
    },
    {
      icon: ShieldCheck,
      label: "สัดส่วนแหล่งข้อมูลปฐมภูมิ",
      value: data.kpi.primaryShare === null ? "—" : `${data.kpi.primaryShare}%`,
      note: data.kpi.primaryShare === null ? "ยังไม่มีข้อมูลเพียงพอ" : "ของแหล่งข้อมูลที่เชื่อมโยงข้างต้น",
    },
  ];
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="surface-panel p-4">
          <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <it.icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {it.label}
          </dt>
          <dd className="mt-1 text-2xl font-bold text-foreground">{it.value}</dd>
          <p className="mt-0.5 text-xs text-muted-foreground">{it.note}</p>
        </div>
      ))}
    </dl>
  );
}

/* ---------- root ---------- */

export function LiveDashboardVisuals() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["edition-dashboard"],
    queryFn: fetchLatestEditionDashboard,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (error) {
    return (
      <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
        ไม่สามารถโหลดภาพรวมข้อมูลได้ กรุณาลองใหม่อีกครั้ง
      </p>
    );
  }

  if (!data?.edition) {
    return (
      <p className="rounded-md border border-border p-4 text-sm text-muted-foreground">
        ข้อมูลจริงยังไม่เพียงพอสำหรับกราฟประเภทนี้
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <KpiRow data={data} />
      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <AttentionBar data={data} />
        <CoverageBars data={data} />
      </div>
      <ActionBoard data={data} />
    </div>
  );
}
