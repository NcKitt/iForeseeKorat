import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { SectorDot } from "@/components/foresee/SectorTag";
import { dateRange, fetchCalendar, relativeDay } from "@/lib/calendar";

/**
 * กล่อง “เร็ว ๆ นี้” บนหน้าแรก: เหตุการณ์ 3 รายการถัดไปใน 30 วัน
 * hideWhenEmpty ใช้บนมือถือ เพื่อไม่เพิ่มกล่องว่างระหว่างข่าว
 */
export function UpcomingEvents({ hideWhenEmpty = false, className = "" }: { hideWhenEmpty?: boolean; className?: string }) {
  const { data } = useQuery({ queryKey: ["calendar", 30, ""], queryFn: () => fetchCalendar(30) });
  const events = (data?.events ?? []).filter((e) => e.status !== "cancelled").slice(0, 3);
  if (!data || (hideWhenEmpty && events.length === 0)) return null;

  return (
    <section aria-labelledby="upcoming-events" className={`surface-panel p-4 ${className}`}>
      <h2 id="upcoming-events" className="flex items-center gap-1.5 text-base font-bold text-foreground">
        <CalendarDays className="h-4 w-4 text-teal" aria-hidden />
        เร็ว ๆ นี้
      </h2>
      {events.length === 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          ยังไม่มีเหตุการณ์ที่ยืนยันจากแหล่งข้อมูลใน 30 วันข้างหน้า
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {events.map((e) => (
            <li key={e.id} className="py-2 first:pt-0 last:pb-0">
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                {e.sectorSlug && <SectorDot slug={e.sectorSlug} className="h-2 w-2" />}
                <span className="font-semibold text-foreground">{dateRange(e)}</span>
                <span aria-hidden>·</span>
                <span>{relativeDay(data.today, e)}</span>
              </p>
              <p className="mt-0.5 text-sm font-semibold leading-snug text-foreground">{e.title}</p>
            </li>
          ))}
        </ul>
      )}
      <Link
        to="/app/calendar"
        className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-teal underline underline-offset-2"
      >
        ดูปฏิทินทั้งหมด
      </Link>
    </section>
  );
}
