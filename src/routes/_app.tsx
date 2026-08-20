import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "@/components/foresee/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { OPEN_PILOT } from "@/lib/open-pilot";

export const Route = createFileRoute("/_app")({
  ssr: false,
  beforeLoad: async () => {
    // Open Pilot: เปิดให้ผู้เยี่ยมชมทั่วไปเข้าอ่านได้โดยไม่ต้องเข้าสู่ระบบ
    if (OPEN_PILOT) return {};
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login" });
    return { user: data.user };
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
