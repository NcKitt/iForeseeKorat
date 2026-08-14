import { createFileRoute } from "@tanstack/react-router";
import { DisclaimerBlock, PageHeader } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";

const title = "การคาดการณ์และฉากทัศน์ — iForesee KORAT";
const description =
  "หน้าการคาดการณ์จะเปิดใช้งานเมื่อมีข้อมูลอนุกรมเวลาที่ตรวจสอบแล้วและผ่านการประเมินแบบจำลอง";

export const Route = createFileRoute("/_app/app/forecast")({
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
  component: ForecastPage,
});

function ForecastPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="การคาดการณ์และฉากทัศน์"
        description="ยังไม่เปิดให้บริการ เนื่องจากระบบยังไม่มีชุดข้อมูลอนุกรมเวลาและผลการประเมินแบบจำลองที่ตรวจสอบแล้ว"
      />

      <NoVerifiedData note="ระบบจะแสดงการคาดการณ์ ฉากทัศน์ และช่วงความไม่แน่นอน ก็ต่อเมื่อมีข้อมูลจริงเพียงพอ ผ่านการตรวจสอบคุณภาพ และมีการประเมินแบบจำลอง (backtesting) ที่บันทึกไว้ในระบบแล้วเท่านั้น ระหว่างนี้ระบบจะไม่แสดงค่าคาดการณ์ใด ๆ" />

      <DisclaimerBlock variant="full" />
    </div>
  );
}
