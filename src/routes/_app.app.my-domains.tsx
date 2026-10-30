import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchDataStatus } from "@/lib/stories";
import { DetailsDisclosure, PageHeader, SectionHeading } from "@/components/foresee/primitives";
import { DataStatusPanel } from "@/components/foresee/DataStatusPanel";
import { DecisionStrip } from "@/components/foresee/DecisionStrip";
import { LiveDashboardVisuals } from "@/components/foresee/LiveDashboardVisuals";
import { DistrictSituationSection } from "@/components/foresee/VerifiedVisualSections";
import { RoleDecisionBrief } from "@/components/foresee/RoleDecisionBrief";

const title = "สรุปสำหรับฉัน — iForesee KORAT";
const description =
  "คำถามสำคัญ ข้อมูลที่พร้อมใช้ สิ่งที่ยังขาด และภาพรวมตัวเลขของฉบับล่าสุด จัดตามบทบาทที่เลือก";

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
  component: MyBrief,
});

const EDITION_SLOTS = [
  { time: "06:00", name: "สรุปข่าวเช้าสำหรับผู้บริหาร" },
  { time: "16:00", name: "สถานการณ์บ่ายและเรื่องที่ต้องเฝ้าดู" },
];

/** ย้ายมาจากหน้าแรก เพื่อให้หน้าแรกเหลือแค่ข่าว + เร็ว ๆ นี้ + อำเภอของฉัน */
function MyBrief() {
  const { data: status } = useQuery({ queryKey: ["data-status"], queryFn: fetchDataStatus });

  return (
    <>
      <PageHeader
        title="สรุปสำหรับฉัน"
        description="จัดตามบทบาทที่เลือกในแถบ “มุมมองของฉัน” ด้านบน เปลี่ยนบทบาทแล้วหน้านี้จะเปลี่ยนตาม"
      />

      <section>
        <RoleDecisionBrief variant="full" showStories={false} />
      </section>

      <section aria-label="มุมตัดสินใจ">
        <DecisionStrip />
      </section>

      <section>
        <SectionHeading title="ตัวเลขและสถานะข้อมูล" description="เปิดดูเมื่อต้องการรายละเอียด" />
        <div className="space-y-3">
          <DetailsDisclosure summary="ภาพรวมฉบับล่าสุดเป็นตัวเลขและกราฟ">
            <LiveDashboardVisuals />
          </DetailsDisclosure>

          <DetailsDisclosure summary="สถานการณ์รายอำเภอ (ค่าที่ยืนยันแล้วเท่านั้น)">
            <DistrictSituationSection />
          </DetailsDisclosure>

          <DetailsDisclosure summary="ข่าวอัปเดตวันละ 2 รอบ (เวลาไทย)">
            <ul className="grid gap-2 sm:grid-cols-2">
              {EDITION_SLOTS.map((e) => (
                <li key={e.time} className="rounded-md border border-border p-3">
                  <p className="text-sm font-bold text-foreground">{e.time} น.</p>
                  <p className="mt-0.5 text-sm text-foreground">{e.name}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              ฉบับล่าสุดในระบบ: {status?.editionName ?? "—"} · รอบ {status?.slot ?? "—"} น.
            </p>
          </DetailsDisclosure>
        </div>
      </section>

      <DataStatusPanel />
    </>
  );
}
