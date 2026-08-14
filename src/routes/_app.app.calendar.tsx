import { createFileRoute } from "@tanstack/react-router";
import { DisclaimerBlock, PageHeader } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";

const title = "ปฏิทินเหตุการณ์ล่วงหน้า — iForesee KORAT";
const description =
  "ปฏิทินเหตุการณ์จะเปิดใช้งานเมื่อมีชุดข้อมูลเหตุการณ์จริงที่ตรวจสอบและอ้างอิงแหล่งข้อมูลได้";

export const Route = createFileRoute("/_app/app/calendar")({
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
  component: CalendarPage,
});

function CalendarPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="ปฏิทินเหตุการณ์ล่วงหน้า"
        description="ยังไม่เปิดให้บริการ เนื่องจากระบบยังไม่มีทะเบียนเหตุการณ์จริงที่ตรวจสอบและสืบย้อนแหล่งข้อมูลได้"
      />

      <NoVerifiedData note="ปฏิทินจะแสดงเฉพาะเหตุการณ์ที่ยืนยันจากแหล่งข้อมูลที่ลงทะเบียนแล้วเท่านั้น ระหว่างนี้ระบบจะไม่แสดงรายการเหตุการณ์ใด ๆ" />

      <DisclaimerBlock variant="full" />
    </div>
  );
}
