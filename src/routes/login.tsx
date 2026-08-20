import { createFileRoute, redirect } from "@tanstack/react-router";

const title = "Open Pilot — iForesee KORAT";
const description =
  "ระยะ Open Pilot ของ iForesee KORAT เปิดให้อ่านรายงานครบทั้งสามระดับโดยไม่ต้องเข้าสู่ระบบ";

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
