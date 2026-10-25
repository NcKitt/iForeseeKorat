import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Archive,
  Compass,
  Database,
  FlaskConical,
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
import { OPEN_PILOT_LABELS, openPilotWatermark } from "@/lib/open-pilot";

const nav = [
  { to: "/app", label: "ภาพรวม", icon: Newspaper },
  { to: "/app/forecast", label: "ยุทธศาสตร์จากข้อมูล", icon: Compass },
  { to: "/app/archive", label: "คลังรายงาน", icon: Archive },
  { to: "/app/sources", label: "แหล่งข้อมูล", icon: Database },
  { to: "/app/methods", label: "วิธีวิเคราะห์", icon: FlaskConical },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;

// เมนูล่างบนมือถือ: 3 ปลายทางที่ใช้บ่อย + “เพิ่มเติม” สำหรับหน้าความโปร่งใส
const bottomNav = [
  { to: "/app", label: "ข่าว", icon: Newspaper },
  { to: "/app/forecast", label: "อำเภอ", icon: MapPin },
  { to: "/app/archive", label: "คลัง", icon: Archive },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;

const moreNav = [
  { to: "/app/sources", label: "ทะเบียนแหล่งข้อมูล", icon: Database },
  { to: "/app/methods", label: "วิธีวิเคราะห์และความโปร่งใส", icon: FlaskConical },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;

export function AppShell({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const watermark = openPilotWatermark();
  // หน้าอ่านเรื่องเต็มไม่ได้ใช้ตัวกรอง จึงซ่อนแถบมุมมองเพื่อให้เนื้อหาเริ่มได้เร็ว
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isReport = pathname.startsWith("/app/reports/");
  const moreActive = moreNav.some((m) => pathname.startsWith(m.to));

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-1.5 sm:py-2">
          <Link to="/" className="flex min-h-11 min-w-0 shrink-0 items-center gap-2">
            <span className="text-lg font-bold tracking-tight">iForesee</span>
            <span className="text-sm font-semibold text-primary-foreground">KORAT</span>
          </Link>

          {/* จอคอม: เมนูหลักอยู่บนแถบหัว (แทนแถบข้างเดิม) เพื่อคืนความกว้างให้เนื้อหา */}
          <nav aria-label="เมนูหลัก" className="ml-4 hidden items-center gap-1 lg:flex">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/app" }}
                activeProps={{ className: "border-teal-foreground font-bold text-primary-foreground" }}
                inactiveProps={{ className: "border-transparent text-primary-foreground/80" }}
                className="flex min-h-11 items-center border-b-[3px] px-3 text-sm hover:text-primary-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Badge className="bg-primary-foreground text-primary">{OPEN_PILOT_LABELS.badge}</Badge>
            <span className="hidden text-xs text-primary-foreground xl:block">
              {OPEN_PILOT_LABELS.readOnly}
            </span>
          </div>
        </div>
        {!isReport && <DecisionContextBar />}
      </header>

      <main className="relative mx-auto min-w-0 max-w-7xl px-4 pb-24 pt-5 sm:px-8 sm:pt-8 lg:pb-8">
        <WatermarkOverlay text={watermark} />
        <div className="relative z-10 space-y-8">{children}</div>
        <footer className="relative z-10 mt-10">
          <DisclaimerBlock variant="full" />
        </footer>
      </main>

      <nav
        aria-label="เมนูหลัก"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {bottomNav.map((item) => (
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
          </ul>
          <p className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            {OPEN_PILOT_LABELS.landingNote}
          </p>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
