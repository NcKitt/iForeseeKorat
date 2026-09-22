import { createFileRoute, redirect } from "@tanstack/react-router";

// "สรุปสำหรับฉัน" ถูกยุบรวมเข้าหน้า "ภาพรวม" แล้ว — เปลี่ยนเส้นทางเก่าไปหน้าภาพรวม
export const Route = createFileRoute("/_app/app/my-domains")({
  beforeLoad: () => {
    throw redirect({ to: "/app", replace: true });
  },
  component: () => null,
});
