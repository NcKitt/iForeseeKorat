import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/app/account")({
  beforeLoad: () => {
    // Open Pilot: ไม่มีบัญชีผู้ใช้ในเส้นทางลูกค้า ส่งไปหน้าการตั้งค่าการอ่านแทน
    throw redirect({ to: "/app/my-domains", replace: true });
  },
  component: () => null,
});
