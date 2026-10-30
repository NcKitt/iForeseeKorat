import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ExternalLink, MapPin } from "lucide-react";
import { PageHeader, StatusPill } from "@/components/foresee/primitives";
import { SegmentedTabs } from "@/components/foresee/SegmentedTabs";
import { SectorTag } from "@/components/foresee/SectorTag";
import { SECTOR_GROUPS, sectorGroup, type SectorGroupId } from "@/lib/sector-groups";
import {
  CERTAINTY_LABEL,
  EVENT_TYPE_LABEL,
  STATUS_LABEL,
  dateRange,
  dayNumber,
  fetchCalendar,
  monthShort,
  monthYear,
  relativeDay,
  weekdayShort,
  type CalendarEvent,
} from "@/lib/calendar";

const title = "ปฏิทินล่วงหน้า — iForesee KORAT";
const description =
  "เหตุการณ์ที่กำลังจะเกิดในนครราชสีมา เช่น วันประกาศตัวเลข กำหนดปิดรับ ประชุม เทศกาล และช่วงเฝ้าระวัง ทุกรายการมีแหล่งข้อมูล";

export const Route = createFileRoute("/_app/app/calendar")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalendarPage,
});

const RANGES = [
  { id: "7", label: "7 วัน" },
  { id: "30", label: "30 วัน" },
  { id: "90", label: "90 วัน" },
];

const CERTAINTY_CLASS: Record<CalendarEvent["dateCertainty"], string> = {
  confirmed: "bg-success-bg text-success",
  tentative: "bg-amber-bg text-amber",
  estimated: "bg-muted text-muted-foreground",
};

function CalendarPage() {
  const [range, setRange] = useState("30");
  const [group, setGroup] = useState<SectorGroupId | null>(null);
  const days = Number(range);
  const { data, isLoading, error } = useQuery({
    queryKey: ["calendar", days, ""],
    queryFn: () => fetchCalendar(days),
  });

  const all = data?.events ?? [];
  const shown = group ? all.filter((e) => e.sectorSlug && sectorGroup(e.sectorSlug).id === group) : all;
  // จัดกลุ่มตามเดือน ให้ไล่อ่านได้เหมือนปฏิทินกระดาษ
  const months = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const e of shown) {
      const k = e.startDate.slice(0, 7);
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return [...m.entries()];
  }, [shown]);
  const groupCounts = new Map<SectorGroupId, number>();
  for (const e of all) if (e.sectorSlug) {
    const id = sectorGroup(e.sectorSlug).id;
    groupCounts.set(id, (groupCounts.get(id) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="ปฏิทินล่วงหน้า"
        description="สิ่งที่กำลังจะเกิดในโคราช เพื่อเตรียมตัวก่อน ทุกรายการมีแหล่งข้อมูลให้ตรวจสอบ"
      />

      <div className="space-y-3">
        <SegmentedTabs items={RANGES} activeId={range} onChange={setRange} label="ช่วงเวลาข้างหน้า" />
        {all.length > 0 && groupCounts.size > 1 && (
          <div role="group" aria-label="กรองตามกลุ่ม" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <FilterChip active={group === null} onClick={() => setGroup(null)}>
              ทั้งหมด ({all.length})
            </FilterChip>
            {SECTOR_GROUPS.filter((g) => groupCounts.has(g.id)).map((g) => (
              <FilterChip key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>
                <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${g.dot}`} />
                {g.label} ({groupCounts.get(g.id)})
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">กำลังโหลดปฏิทิน…</p>
      ) : error ? (
        <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดปฏิทินได้ กรุณาลองใหม่อีกครั้ง</p>
      ) : shown.length === 0 ? (
        <div className="surface-panel p-5">
          <p className="font-semibold text-foreground">ยังไม่มีเหตุการณ์ใน {days} วันข้างหน้า</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            ปฏิทินแสดงเฉพาะเหตุการณ์ที่มีประกาศหรือกำหนดการจากแหล่งข้อมูลจริง ระบบจะเพิ่มรายการให้อัตโนมัติเมื่อพบประกาศใหม่
            {days < 90 && " ลองเลือกช่วง 90 วันเพื่อดูไกลขึ้น"}
          </p>
          {days < 90 && (
            <button
              type="button"
              onClick={() => setRange("90")}
              className="mt-2 min-h-9 text-sm font-semibold text-teal underline underline-offset-2"
            >
              ดู 90 วันข้างหน้า
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {months.map(([month, list]) => (
            <section key={month} aria-labelledby={`m-${month}`}>
              <h2 id={`m-${month}`} className="text-base font-bold text-foreground">
                {monthYear(`${month}-01`)}
              </h2>
              <ol className="mt-2 space-y-2">
                {list.map((e) => (
                  <EventRow key={e.id} ev={e} today={data!.today} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      <details className="surface-panel p-4 text-sm">
        <summary className="min-h-9 cursor-pointer font-semibold text-foreground">ป้ายบอกความแน่นอนของวันหมายถึงอะไร</summary>
        <dl className="mt-2 space-y-2 text-muted-foreground">
          {(Object.keys(CERTAINTY_LABEL) as CalendarEvent["dateCertainty"][]).map((k) => (
            <div key={k}>
              <dt className={`inline rounded-full px-2 py-0.5 text-xs font-semibold ${CERTAINTY_CLASS[k]}`}>{CERTAINTY_LABEL[k]}</dt>
              <dd className="mt-1">
                {k === "confirmed" && "มีกำหนดการทางการจากหน่วยงานเจ้าของเรื่อง"}
                {k === "tentative" && "มีการประกาศแล้ว แต่หน่วยงานระบุว่าวันอาจเปลี่ยน หรือยังไม่ยืนยันเป็นทางการ"}
                {k === "estimated" && "ช่วงเวลาที่คาดจากรอบปกติหรือฤดูกาล (เช่น ฤดูน้ำหลาก) ไม่ใช่วันที่แน่นอน"}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm ${
        active
          ? "border-primary bg-primary font-semibold text-primary-foreground"
          : "border-border bg-card font-medium text-foreground hover:border-teal"
      }`}
    >
      {children}
    </button>
  );
}

function EventRow({ ev, today }: { ev: CalendarEvent; today: string }) {
  const g = sectorGroup(ev.sectorSlug);
  const off = ev.status === "cancelled" || ev.status === "postponed";
  const alert = ev.statusLevel === "watch" || ev.statusLevel === "urgent";
  return (
    <li className={`flex gap-3 rounded-lg border border-l-4 border-border bg-card p-3 sm:gap-4 sm:p-4 ${ev.sectorSlug ? g.borderL : ""}`}>
      {/* บล็อกวันที่ อ่านได้ในแวบเดียว */}
      <div className="w-12 shrink-0 text-center sm:w-14">
        <p className="text-xs text-muted-foreground">{weekdayShort(ev.startDate)}</p>
        <p className={`text-2xl font-bold leading-tight ${ev.sectorSlug ? g.text : "text-foreground"}`}>{dayNumber(ev.startDate)}</p>
        <p className="text-xs text-muted-foreground">{monthShort(ev.startDate)}</p>
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-foreground">{relativeDay(today, ev)}</span>
          <span aria-hidden className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">{EVENT_TYPE_LABEL[ev.eventType]}</span>
          {alert && <StatusPill status={ev.statusLevel as "watch" | "urgent"} className="px-2 py-0.5" />}
          {STATUS_LABEL[ev.status] ? (
            <span className="rounded-full bg-risk-bg px-2 py-0.5 font-semibold text-risk">{STATUS_LABEL[ev.status]}</span>
          ) : (
            <span className={`rounded-full px-2 py-0.5 font-semibold ${CERTAINTY_CLASS[ev.dateCertainty]}`}>
              {CERTAINTY_LABEL[ev.dateCertainty]}
            </span>
          )}
        </p>
        <h3 className={`mt-1 font-bold leading-snug text-foreground ${off ? "line-through decoration-1" : ""}`}>{ev.title}</h3>
        {ev.statusNote && off && <p className="mt-0.5 text-sm text-risk">{ev.statusNote}</p>}
        {ev.summary && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{ev.summary}</p>}
        {ev.whyItMatters && (
          <p className="mt-1.5 text-sm leading-relaxed text-foreground">
            <span className="font-semibold">ทำไมต้องรู้: </span>
            {ev.whyItMatters}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          {ev.sectorSlug && <SectorTag slug={ev.sectorSlug} />}
          <span>
            {dateRange(ev)}
            {ev.timeText && ` · ${ev.timeText} น.`}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {ev.district ? `อ.${ev.district.name}` : "ทั้งจังหวัด"}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {ev.source.url ? (
            <a
              href={ev.source.url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-9 min-w-0 items-center gap-1 text-teal underline underline-offset-2"
            >
              <span className="truncate">ที่มา: {ev.source.owner ?? ev.source.name}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </a>
          ) : (
            <span className="text-muted-foreground">ที่มา: {ev.source.owner ?? ev.source.name}</span>
          )}
          {ev.report && (
            <Link
              to="/app/reports/$reportId"
              params={{ reportId: ev.report.id }}
              className="inline-flex min-h-9 items-center gap-1 font-semibold text-teal underline underline-offset-2"
            >
              อ่านข่าวที่เกี่ยวข้อง
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}
