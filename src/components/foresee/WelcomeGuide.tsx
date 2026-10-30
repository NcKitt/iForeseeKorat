import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, MapPin, Newspaper, Search, SlidersHorizontal, X } from "lucide-react";

const KEY = "iforesee-guide-dismissed";
const SHOW_EVENT = "iforesee:show-guide";

const TILES = [
  { to: "/app", icon: Newspaper, title: "ข่าว", body: "ข่าวเด่นของโคราช อัปเดตวันละ 2 รอบ 06:00 และ 16:00" },
  { to: "/app/sectors", icon: LayoutGrid, title: "ด้าน", body: "14 ด้าน แยกเป็น 5 กลุ่มตามสี เช่น เศรษฐกิจ เกษตร ท่องเที่ยว" },
  { to: "/app/forecast", icon: MapPin, title: "อำเภอ", body: "ดูว่าอำเภอของคุณอยู่อันดับไหนเมื่อเทียบ 32 อำเภอ" },
  { to: "/app/calendar", icon: CalendarDays, title: "ปฏิทิน", body: "สิ่งที่กำลังจะเกิด เพื่อเตรียมตัวล่วงหน้า" },
] as const;

/** เปิดการ์ดแนะนำอีกครั้ง (จากเมนู “วิธีใช้เว็บนี้”) */
export function showWelcomeGuide() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* เบราว์เซอร์ปิด storage ก็ยังเปิดการ์ดได้ */
  }
  window.dispatchEvent(new Event(SHOW_EVENT));
}

/**
 * การ์ดแนะนำสำหรับผู้เข้าเว็บครั้งแรก: บอกว่าแต่ละเมนูใช้ทำอะไร กด “เข้าใจแล้ว” แล้วไม่แสดงอีก
 * อ่านค่าที่เก็บไว้หลัง mount เท่านั้น เพื่อไม่ให้ HTML ฝั่งเซิร์ฟเวอร์กับเบราว์เซอร์ไม่ตรงกัน
 */
export function WelcomeGuide() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== "1");
    } catch {
      setShow(true);
    }
    const onShow = () => {
      setShow(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener(SHOW_EVENT, onShow);
    return () => window.removeEventListener(SHOW_EVENT, onShow);
  }, []);

  const dismiss = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ไม่มี storage = ปิดแค่ครั้งนี้ */
    }
  };

  if (!show) return null;

  return (
    <section aria-labelledby="welcome-guide" className="section-tint relative p-4 sm:p-5">
      <button
        type="button"
        onClick={dismiss}
        aria-label="ปิดคำแนะนำ"
        className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>
      <h2 id="welcome-guide" className="pr-10 text-lg font-bold text-foreground">
        ยินดีต้อนรับ — เว็บนี้มี 4 ส่วนหลัก
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">แตะการ์ดเพื่อไปที่ส่วนนั้น เมนูเดียวกันอยู่ด้านล่างจอ (มือถือ) หรือด้านซ้าย (คอม)</p>

      <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {TILES.map((t) => (
          <li key={t.to}>
            <Link
              to={t.to}
              className="flex h-full flex-col rounded-lg border border-border bg-card p-3 transition-colors hover:border-teal"
            >
              <span className="flex items-center gap-1.5 font-bold text-foreground">
                <t.icon className="h-4 w-4 shrink-0 text-teal" aria-hidden />
                {t.title}
              </span>
              <span className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{t.body}</span>
            </Link>
          </li>
        ))}
      </ul>

      <ul className="mt-3 space-y-1.5 text-sm text-foreground">
        <li className="flex items-start gap-2">
          <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
          <span>
            กด <span className="font-semibold">“เปลี่ยน”</span> ที่แถบมุมมองของฉันด้านบน เพื่อเลือกบทบาท อำเภอ และด้านที่สนใจ
          </span>
        </li>
        <li className="flex items-start gap-2">
          <Search className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
          <span>
            หาเรื่องที่ต้องการได้จากช่อง <span className="font-semibold">ค้นหา</span> ที่หัวเว็บทุกหน้า
          </span>
        </li>
      </ul>

      <button
        type="button"
        onClick={dismiss}
        className="mt-4 min-h-11 w-full rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground sm:w-auto"
      >
        เข้าใจแล้ว
      </button>
    </section>
  );
}
