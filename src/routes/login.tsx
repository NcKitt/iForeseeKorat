import { createFileRoute, redirect } from "@tanstack/react-router";

const title = "ช่วงทดลองใช้ฟรี — iForesee KORAT";
const description =
  "ช่วงทดลองใช้ฟรีของ iForesee KORAT เปิดให้อ่านรายงานครบทั้งสามระดับโดยไม่ต้องเข้าสู่ระบบ";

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
  beforeLoad: () => {
    throw redirect({ to: "/app", replace: true });
  },
  component: () => null,
});
