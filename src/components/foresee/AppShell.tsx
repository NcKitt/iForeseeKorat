import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Archive,
  Database,
  FlaskConical,

  LayoutGrid,
  LogOut,
  Menu,
  Newspaper,
  UserCircle,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DisclaimerBlock, WatermarkOverlay } from "@/components/foresee/primitives";
import { useDemoTier } from "@/lib/demo-tier";
import { useSession } from "@/lib/session";
import { tiers } from "@/lib/foresee-data";

const nav = [
  { to: "/app", label: "ภาพรวม", icon: Newspaper },
  { to: "/app/my-domains", label: "โดเมนของฉัน", icon: LayoutGrid },
  { to: "/app/archive", label: "คลังรายงาน", icon: Archive },
  { to: "/app/sources", label: "แหล่งข้อมูล", icon: Database },
  { to: "/app/methods", label: "วิธีวิเคราะห์", icon: FlaskConical },
  { to: "/app/account", label: "บัญชี", icon: UserCircle },
] as const satisfies ReadonlyArray<{ to: string; label: string; icon: LucideIcon }>;





function maskEmail(email: string | null | undefined) {
  if (!email) return "ผู้ใช้";
  const [name = "", domain] = email.split("@");
  if (!domain) return email;
  const head = name.slice(0, 2);
  return `${head}${"•".repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { tier } = useDemoTier();
  const { profile, user, signOut } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const masked = maskEmail(profile?.email ?? user?.email ?? null);
  const tierName = tiers.find((t) => t.id === tier)?.name ?? tier;
  const watermark = `${masked} · ${tierName} · ${new Date().toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}`;

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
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
            <Badge className="bg-primary-foreground text-primary">{tierName}</Badge>
            <span className="hidden text-xs text-primary-foreground sm:block">{masked}</span>
            <Link
              to="/app/account"
              aria-label="บัญชีของฉัน"
              title="บัญชีของฉัน"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-primary-foreground hover:bg-primary-foreground/15"
            >
              <UserCircle className="h-5 w-5" aria-hidden />
            </Link>
            <Button
              size="sm"
              variant="ghost"
              className="min-h-9 text-primary-foreground hover:bg-primary-foreground/15"
              onClick={async () => {
                await signOut();
                navigate({ to: "/login", replace: true });
              }}
            >
              <LogOut className="mr-1 h-4 w-4" aria-hidden />
              ออกจากระบบ
            </Button>
          </div>
        </div>
        <p className="border-t border-primary-foreground/20 px-4 py-1.5 text-center text-xs text-primary-foreground">
          บัญชีเป็นแบบระบุตัวบุคคล สิทธิ์การเข้าถึงเนื้อหาบังคับใช้ที่ฐานข้อมูล ไม่ใช่การซ่อนบนหน้าจอ
        </p>
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside
          className={`${
            open ? "block" : "hidden"
          } w-full shrink-0 border-b border-border bg-primary p-3 text-primary-foreground lg:block lg:w-64 lg:border-b-0 lg:border-r`}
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
          <div className="mt-4 border-t border-primary-foreground/20 pt-3">
            <Link
              to="/app/account"
              onClick={() => setOpen(false)}
              activeProps={{ className: "bg-teal text-teal-foreground font-bold" }}
              className="flex min-h-11 items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary-foreground/15"
            >
              <UserCircle className="h-4 w-4 shrink-0" aria-hidden />
              บัญชีของฉัน
            </Link>
            <button
              type="button"
              onClick={async () => {
                setOpen(false);
                await signOut();
                navigate({ to: "/login", replace: true });
              }}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm font-medium text-primary-foreground hover:bg-primary-foreground/15"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden />
              ออกจากระบบ
            </button>
          </div>
        </aside>


        <main className="relative min-w-0 flex-1 px-4 py-8 sm:px-8">
          <WatermarkOverlay text={watermark} />
          <div className="relative z-10 space-y-10">{children}</div>
          <div className="relative z-10 mt-10">
            <DisclaimerBlock variant="short" />
          </div>
        </main>
      </div>
    </div>
  );
}
