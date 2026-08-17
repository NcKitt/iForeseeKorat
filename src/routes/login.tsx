import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DisclaimerBlock } from "@/components/foresee/primitives";
import { DemoButton } from "@/components/foresee/DemoButton";
import { supabase } from "@/integrations/supabase/client";

const title = "เข้าสู่ระบบ — iForesee KORAT";
const description = "หน้าเข้าสู่ระบบสำหรับสมาชิก iForesee KORAT ระบบข่าวกรองจังหวัดนครราชสีมา";

export const Route = createFileRoute("/login")({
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
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (signInError) {
      setError("เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่านอีกครั้ง");
      return;
    }
    navigate({ to: "/app", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center gap-2">
          <span className="font-semibold tracking-tight text-primary">iForesee</span>
          <span className="text-sm text-teal">KORAT</span>
        </Link>

        <div className="surface-panel mt-5 p-6">
          <h1 className="text-xl font-bold text-foreground">เข้าสู่ระบบ</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            บัญชีเป็นแบบระบุตัวบุคคล ไม่อนุญาตให้ใช้ร่วมกัน
          </p>

          <div role="status" className="mt-4 flex gap-2 rounded-md border border-amber/40 bg-amber/10 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden />
            <p className="text-xs font-medium leading-relaxed text-foreground">
              ระบบอยู่ระหว่างการทดลองใช้งาน “Pilot 14 วัน” บัญชีลูกค้าทุกระดับเป็นสิทธิ์อ่านอย่างเดียว
              และยังไม่เปิดให้สมัครสมาชิกด้วยตนเอง
            </p>
          </div>

          <form className="mt-5 space-y-4" onSubmit={onSubmit} aria-describedby="login-status">
            <div className="space-y-1.5">
              <Label htmlFor="email">อีเมล</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.org"
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">รหัสผ่าน</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-md bg-risk-bg px-3 py-2 text-sm font-medium text-risk">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
            </Button>
            <p id="login-status" className="text-xs text-muted-foreground">
              การจำกัดอุปกรณ์ การจำกัดเซสชัน และการยืนยันหลายปัจจัยจะเปิดใช้งานในเฟสถัดไป
            </p>
          </form>

          <div className="my-5 flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">หรือ</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <DemoButton className="w-full" />
          <p className="mt-2 text-center text-xs text-muted-foreground">
            เข้าชมระบบทันทีด้วยบัญชีทดลอง (สิทธิ์อ่านระดับสูงสุด) ไม่ต้องกรอกข้อมูล
          </p>
        </div>

        <div className="mt-5">
          <DisclaimerBlock variant="short" />
        </div>
      </div>
    </div>
  );
}
