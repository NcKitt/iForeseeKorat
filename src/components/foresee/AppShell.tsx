import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Archive,
  Compass,
  Database,
  FlaskConical,
  Menu,
  Newspaper,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DisclaimerBlock, WatermarkOverlay } from "@/components/foresee/primitives";
import { DecisionContextBar } from "@/components/foresee/DecisionContextBar";
import { OPEN_PILOT_LABELS, openPilotWatermark } from "@/lib/open-pilot";


const nav = [
  { to: "/app", label: "ภาพรวม", icon: Newspaper },
  { to: "/app/forecast", label: "ยุทธศาสตร์จากข้อมูล", icon: Compass },
  { to: "/app/archive", label: "คลังรายงาน", icon: Archive },
  { to: "/app/sources", label: "แหล่งข้อมูล", icon: Database },
  { to: "/app/methods", label: "วิธีวิเคราะห์", icon: FlaskConical },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;


export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const watermark = openPilotWatermark();
  const headerRef = useRef<HTMLElement>(null);
  // หน้าอ่านเรื่องเต็มไม่ได้ใช้ตัวกรอง จึงซ่อนแถบมุมมองเพื่อให้เนื้อหาเริ่มได้เร็ว
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isReport = pathname.startsWith("/app/reports/");

  // Track the sticky header's real height so the sticky sidebar can sit exactly
  // below it at any viewport width (the header wraps/changes height responsively).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const apply = () =>
      document.documentElement.style.setProperty("--app-header-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    window.addEventListener("resize", apply);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  return (
    <div className="min-h-dvh bg-background">
      <header
        ref={headerRef}
        className="sticky top-0 z-30 border-b border-border bg-primary text-primary-foreground"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 sm:py-3">
          <Button
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11 text-primary-foreground hover:bg-primary-foreground/15 lg:hidden"
            aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <span className="text-lg font-bold tracking-tight">iForesee</span>
            <span className="text-sm font-semibold text-primary-foreground">KORAT</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Badge className="bg-primary-foreground text-primary">{OPEN_PILOT_LABELS.badge}</Badge>
            <span className="hidden text-xs text-primary-foreground sm:block">
              {OPEN_PILOT_LABELS.readOnly}
            </span>
          </div>
        </div>
        {/* บนมือถือป้าย Open Pilot ที่หัวบอกอยู่แล้ว จึงซ่อนแถบนี้เพื่อคืนพื้นที่จอ */}
        <p className="hidden border-t border-primary-foreground/20 px-4 py-1.5 text-center text-xs text-primary-foreground sm:block">
          {OPEN_PILOT_LABELS.banner}
        </p>
        {!isReport && <DecisionContextBar />}
      </header>


      <div className="mx-auto flex max-w-7xl">
        <aside
          className={`${
            open ? "block" : "hidden"
          } w-full shrink-0 border-b border-border bg-primary p-3 text-primary-foreground lg:sticky lg:top-[var(--app-header-h,140px)] lg:block lg:h-[calc(100dvh_-_var(--app-header-h,140px))] lg:w-64 lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r`}
        >
          <nav className="flex flex-col gap-1" aria-label="เมนูหลัก">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                activeOptions={{ exact: item.to === "/app" }}
                activeProps={{ className: "bg-teal text-teal-foreground font-bold" }}
                className="flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-foreground/15"
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="mt-4 border-t border-primary-foreground/20 pt-3 text-xs leading-relaxed text-primary-foreground/85">
            {OPEN_PILOT_LABELS.landingNote}
          </p>
        </aside>

        <main className="relative min-w-0 flex-1 px-4 py-5 sm:px-8 sm:py-8">
          <WatermarkOverlay text={watermark} />
          <div className="relative z-10 space-y-8">{children}</div>
          <footer className="relative z-10 mt-10">
            <DisclaimerBlock variant="full" />
          </footer>
        </main>

      </div>
    </div>
  );
}
