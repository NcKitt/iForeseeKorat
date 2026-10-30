import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Archive,
  CalendarDays,
  ClipboardList,
  Database,
  FlaskConical,
  HelpCircle,
  LayoutGrid,
  MapPin,
  MoreHorizontal,
  Newspaper,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { DisclaimerBlock, WatermarkOverlay } from "@/components/foresee/primitives";
import { DecisionContextBar } from "@/components/foresee/DecisionContextBar";
import { SectorDot } from "@/components/foresee/SectorTag";
import { GlobalSearch } from "@/components/foresee/GlobalSearch";
import { showWelcomeGuide } from "@/components/foresee/WelcomeGuide";
import { OPEN_PILOT_LABELS, openPilotWatermark } from "@/lib/open-pilot";
import { sectors } from "@/lib/foresee-data";
import { SECTOR_GROUPS } from "@/lib/sector-groups";

// ชื่อเมนูชุดเดียวกันทั้งจอคอม (แถบข้าง) และมือถือ (เมนูล่าง) เพื่อไม่ให้ผู้ใช้สับสน
const mainNav = [
  { to: "/app", label: "ข่าว", icon: Newspaper },
  { to: "/app/sectors", label: "ด้าน", icon: LayoutGrid },
  { to: "/app/forecast", label: "อำเภอ", icon: MapPin },
  { to: "/app/archive", label: "คลังข่าว", icon: Archive },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;

const moreNav = [
  { to: "/app/my-domains", label: "สรุปสำหรับฉัน", icon: ClipboardList },
  { to: "/app/calendar", label: "ปฏิทินล่วงหน้า", icon: CalendarDays },
  { to: "/app/sources", label: "แหล่งข้อมูล", icon: Database },
  { to: "/app/methods", label: "เราทำงานอย่างไร", icon: FlaskConical },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;

const sectorShort = (slug: string) => sectors.find((s) => s.slug === slug)?.short ?? slug;

/** “วิธีใช้เว็บนี้” — กลับไปหน้าข่าวแล้วเปิดการ์ดแนะนำอีกครั้ง */
function GuideButton({ className, onDone }: { className: string; onDone?: () => void }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        showWelcomeGuide();
        onDone?.();
        navigate({ to: "/app" });
      }}
      className={className}
    >
      <HelpCircle className="h-4 w-4 shrink-0" aria-hidden />
      วิธีใช้เว็บนี้
    </button>
  );
}

/** แถบเมนูข้างบนจอคอม: เมนูหลัก + 14 ด้านแยกกลุ่มตามสี + เมนูเพิ่มเติม (ชุดเดียวกับลิ้นชักบนมือถือ) */
function SideNav() {
  const navLink =
    "flex min-h-10 items-center gap-2.5 rounded-md px-3 text-sm text-foreground hover:bg-muted";
  return (
    <aside
      aria-label="เมนูข้าง"
      className="sticky top-[var(--app-header-h,8rem)] hidden h-[calc(100dvh_-_var(--app-header-h,8rem))] w-60 shrink-0 overflow-y-auto border-r border-border bg-card px-3 py-4 lg:block"
    >
      <nav aria-label="เมนูหลัก" className="space-y-0.5">
        {mainNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/app" || item.to === "/app/sectors" }}
            activeProps={{ className: "bg-primary font-bold text-primary-foreground hover:bg-primary" }}
            className={navLink}
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        ))}
      </nav>

      <nav aria-label="ด้านต่าง ๆ" className="mt-5 space-y-4 border-t border-border pt-4">
        {SECTOR_GROUPS.map((g) => (
          <div key={g.id}>
            <p className={`px-3 text-xs font-bold ${g.text}`}>{g.label}</p>
            <ul className="mt-1 space-y-0.5">
              {g.slugs.map((slug) => (
                <li key={slug}>
                  <Link
                    to="/app/sectors/$slug"
                    params={{ slug }}
                    activeProps={{ className: `${g.bg} font-bold` }}
                    className="flex min-h-9 items-center gap-2.5 rounded-md px-3 text-sm text-foreground hover:bg-muted"
                  >
                    <SectorDot slug={slug} />
                    <span className="truncate">{sectorShort(slug)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <nav aria-label="เพิ่มเติม" className="mt-5 space-y-0.5 border-t border-border pt-4">
        {moreNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeProps={{ className: "bg-muted font-bold" }}
            className="flex min-h-9 items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <item.icon className="h-4 w-4 shrink-0" aria-hidden />
            {item.label}
          </Link>
        ))}
        <GuideButton className="flex min-h-9 w-full items-center gap-2.5 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" />
      </nav>
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const watermark = openPilotWatermark();
  // หน้าอ่านเรื่องเต็มไม่ได้ใช้ตัวกรอง จึงซ่อนแถบมุมมองเพื่อให้เนื้อหาเริ่มได้เร็ว
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isReport = pathname.startsWith("/app/reports/");
  const moreActive = moreNav.some((m) => pathname.startsWith(m.to));

  // วัดความสูงจริงของหัวที่ติดจอ ให้แถบเมนูข้างวางชิดใต้หัวพอดีทุกขนาดจอ
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const apply = () => document.documentElement.style.setProperty("--app-header-h", `${el.offsetHeight}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="min-h-dvh bg-background">
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-border bg-primary text-primary-foreground">
        <div className="flex items-center gap-3 px-4 py-1.5 sm:py-2">
          <Link to="/" className="flex min-h-11 min-w-0 shrink-0 items-center gap-2">
            <span className="text-lg font-bold tracking-tight">iForesee</span>
            <span className="text-sm font-semibold text-primary-foreground">KORAT</span>
          </Link>
          <GlobalSearch />
          <div className="ml-auto hidden items-center gap-2 sm:flex">
            <Badge className="bg-primary-foreground text-primary">{OPEN_PILOT_LABELS.badge}</Badge>
            <span className="hidden text-xs text-primary-foreground xl:block">
              {OPEN_PILOT_LABELS.readOnly}
            </span>
          </div>
        </div>
        {!isReport && <DecisionContextBar />}
      </header>

      <div className="flex">
        <SideNav />
        <main className="relative mx-auto min-w-0 max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-8 sm:pt-8 lg:pb-8">
          {/* ลายน้ำแสดงเฉพาะตอนพิมพ์ บนจอทำให้อ่านยาก (feedback ทีม) */}
          <WatermarkOverlay text={watermark} className="hidden print:block" />
          <div className="relative z-10 space-y-8">{children}</div>
          <footer className="relative z-10 mt-10">
            <DisclaimerBlock variant="full" />
          </footer>
        </main>
      </div>

      {/* มือถือ: เมนูล่างอยู่ในระยะนิ้วโป้ง ชื่อเดียวกับแถบข้างบนจอคอม */}
      <nav
        aria-label="เมนูหลัก"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {mainNav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/app" }}
            activeProps={{ className: "font-bold text-teal" }}
            inactiveProps={{ className: "font-medium text-muted-foreground" }}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs"
          >
            <item.icon className="h-5 w-5" aria-hidden />
            {item.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
            moreActive ? "font-bold text-teal" : "font-medium text-muted-foreground"
          }`}
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden />
          เพิ่มเติม
        </button>
      </nav>

      <Drawer open={moreOpen} onOpenChange={setMoreOpen} shouldScaleBackground={false}>
        <DrawerContent className="pb-[env(safe-area-inset-bottom)]">
          <DrawerHeader className="text-left">
            <DrawerTitle>เพิ่มเติม</DrawerTitle>
            <DrawerDescription>{OPEN_PILOT_LABELS.banner}</DrawerDescription>
          </DrawerHeader>
          <ul className="space-y-1 px-4 pb-4">
            {moreNav.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  activeProps={{ className: "border-teal bg-teal/10 font-bold" }}
                  className="flex min-h-12 items-center gap-3 rounded-md border border-border px-3 text-sm text-foreground"
                >
                  <item.icon className="h-5 w-5 shrink-0 text-teal" aria-hidden />
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <GuideButton
                onDone={() => setMoreOpen(false)}
                className="flex min-h-12 w-full items-center gap-3 rounded-md border border-border px-3 text-sm text-foreground [&>svg]:h-5 [&>svg]:w-5 [&>svg]:text-teal"
              />
            </li>
          </ul>
          <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {OPEN_PILOT_LABELS.landingNote}
          </p>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
