import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/foresee/primitives";
import { RoleDecisionBrief } from "@/components/foresee/RoleDecisionBrief";
import { AppliedScopeSummary } from "@/components/foresee/AppliedScopeSummary";

const title = "สรุปสำหรับฉัน — iForesee KORAT";
const description =
  "ติดตามเฉพาะด้านที่คุณเลือกไว้สูงสุด 3 ด้าน พร้อมเรื่องล่าสุด สถานะ และลิงก์อ่านเรื่องเต็มจากฉบับที่เผยแพร่แล้ว";

export const Route = createFileRoute("/_app/app/my-domains")({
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
  component: MyDomainsPage,
});

function MyDomainsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="สรุปตามงานของฉัน"
        description="เปลี่ยนบทบาท พื้นที่ และโดเมนได้ที่แถบด้านบนสุด โดยตัวกรองจะมีผลหลังกด “ใช้ตัวกรองนี้” ส่วนด้านล่างคือสรุปตามบทบาทของคุณ การตั้งค่านี้ไม่เปลี่ยนสิทธิ์การเข้าถึงเนื้อหา"
      />

      <AppliedScopeSummary />

      <p className="text-sm text-muted-foreground">
        หากต้องการเปลี่ยนบทบาท พื้นที่ หรือโดเมนที่สนใจ ให้แก้ที่แถบตัวกรองด้านบนสุดของหน้าจอ แล้วกด “ใช้ตัวกรองนี้”
      </p>

      <RoleDecisionBrief variant="full" />
    </div>
  );
}
