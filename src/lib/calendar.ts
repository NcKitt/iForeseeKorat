// ปฏิทินเหตุการณ์ล่วงหน้า — อ่านจาก /api/calendar (แสดงเฉพาะเหตุการณ์ที่มีแหล่งข้อมูล)
import { apiGet, qs } from "./api";

export type CalendarEvent = {
  id: string;
  key: string;
  title: string;
  summary: string | null;
  whyItMatters: string | null;
  eventType: "data_release" | "deadline" | "meeting" | "festival" | "season" | "policy" | "other";
  sectorSlug: string | null;
  startDate: string; // YYYY-MM-DD
  endDate: string | null;
  timeText: string | null;
  dateCertainty: "confirmed" | "tentative" | "estimated";
  statusLevel: string;
  status: "scheduled" | "postponed" | "cancelled" | "done";
  statusNote: string | null;
  district: { slug: string; name: string } | null;
  source: { code: string; name: string; owner: string | null; url: string | null };
  report: { id: string; headline: string } | null;
  updatedAt: string;
};

export type CalendarResponse = { from: string; days: number; today: string; events: CalendarEvent[] };

export const fetchCalendar = (days: number, sectors: string[] = []) =>
  apiGet<CalendarResponse>(`/calendar${qs({ days: String(days), sectors: sectors.join(",") || undefined })}`);

export const EVENT_TYPE_LABEL: Record<CalendarEvent["eventType"], string> = {
  data_release: "ประกาศตัวเลข",
  deadline: "กำหนดส่ง/ปิดรับ",
  meeting: "ประชุม",
  festival: "งาน/เทศกาล",
  season: "ช่วงฤดูกาล",
  policy: "นโยบายมีผล",
  other: "เหตุการณ์",
};

export const CERTAINTY_LABEL: Record<CalendarEvent["dateCertainty"], string> = {
  confirmed: "ยืนยันวันแล้ว",
  tentative: "วันอาจเปลี่ยน",
  estimated: "คาดการณ์ช่วงเวลา",
};

export const STATUS_LABEL: Partial<Record<CalendarEvent["status"], string>> = {
  postponed: "เลื่อน",
  cancelled: "ยกเลิก",
  done: "ผ่านไปแล้ว",
};

const utc = (d: string) => new Date(`${d}T00:00:00Z`);

/** จำนวนวันจากวันนี้ (ตามเวลาไทยที่ API ส่งมา) ถึงวันเริ่ม; ติดลบ = เริ่มไปแล้ว */
export function daysUntil(today: string, date: string) {
  return Math.round((utc(date).getTime() - utc(today).getTime()) / 86_400_000);
}

/** “วันนี้” / “พรุ่งนี้” / “อีก 5 วัน” / “กำลังดำเนินอยู่” */
export function relativeDay(today: string, ev: Pick<CalendarEvent, "startDate" | "endDate">) {
  const n = daysUntil(today, ev.startDate);
  if (n < 0) return "กำลังดำเนินอยู่";
  if (n === 0) return "วันนี้";
  if (n === 1) return "พรุ่งนี้";
  return `อีก ${n} วัน`;
}

const fmt = (d: string, opts: Intl.DateTimeFormatOptions) =>
  utc(d).toLocaleDateString("th-TH", { timeZone: "UTC", ...opts });

export const dayNumber = (d: string) => fmt(d, { day: "numeric" });
export const weekdayShort = (d: string) => fmt(d, { weekday: "short" });
export const monthShort = (d: string) => fmt(d, { month: "short" });
export const monthYear = (d: string) => fmt(d, { month: "long", year: "numeric" });

/** “5 พ.ย.” หรือช่วง “5–7 พ.ย.” / “30 พ.ย. – 2 ธ.ค.” */
export function dateRange(ev: Pick<CalendarEvent, "startDate" | "endDate">) {
  const start = fmt(ev.startDate, { day: "numeric", month: "short" });
  if (!ev.endDate) return start;
  if (ev.startDate.slice(0, 7) === ev.endDate.slice(0, 7)) {
    return `${dayNumber(ev.startDate)}–${fmt(ev.endDate, { day: "numeric", month: "short" })}`;
  }
  return `${start} – ${fmt(ev.endDate, { day: "numeric", month: "short" })}`;
}
