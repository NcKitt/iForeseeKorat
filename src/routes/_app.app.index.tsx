import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchDataStatus, fetchSectors } from "@/lib/stories";

import {
  DetailsDisclosure,
  PageHeader,
  SectionHeading,
} from "@/components/foresee/primitives";
import { StoryFeed } from "@/components/foresee/StoryFeed";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { DataStatusPanel } from "@/components/foresee/DataStatusPanel";
import { DecisionStrip } from "@/components/foresee/DecisionStrip";
import { LiveDashboardVisuals } from "@/components/foresee/LiveDashboardVisuals";
import { DistrictSituationSection } from "@/components/foresee/VerifiedVisualSections";
import { RoleDecisionBrief } from "@/components/foresee/RoleDecisionBrief";
import { AppliedScopeSummary } from "@/components/foresee/AppliedScopeSummary";
import { FeedbackBox } from "@/components/foresee/FeedbackBox";

const title = "หน้าหลักผู้บริหาร — iForesee KORAT";
const description =
  "สรุปเรื่องเด่นจากฉบับจริงล่าสุดของจังหวัดนครราชสีมา พร้อมหลักฐาน แหล่งข้อมูล และวิธีวิเคราะห์";

export const Route = createFileRoute("/_app/app/")({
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
  component: AppHome,
});

const EDITION_SLOTS = [
  { time: "06:00", name: "สรุปผู้บริหารเช้า (Morning Executive Brief)" },
  { time: "16:00", name: "สถานการณ์และการเฝ้าระวังบ่าย (Afternoon Situation & Forward Watch)" },
];

function AppHome() {
  const { data: status, isLoading } = useQuery({ queryKey: ["data-status"], queryFn: fetchDataStatus });
  const { data: sectors } = useQuery({ queryKey: ["sectors"], queryFn: fetchSectors });
  const hasEdition = Boolean(status?.editionDate);

  return (
    <>
      <PageHeader
        title="ภาพรวมจังหวัดนครราชสีมา"
        description="อ่านสามช่องด้านล่างภายใน 10 วินาที เพื่อทราบว่าอะไรสำคัญตอนนี้ ใครหรือพื้นที่ใดได้รับผล และควรตรวจอะไรต่อ"
      />

      <AppliedScopeSummary />

      {!isLoading && !hasEdition ? (
        <NoVerifiedData note="ยังไม่มีฉบับที่เผยแพร่แล้วในระบบ หน้านี้จะแสดงเนื้อหาเมื่อมีฉบับจริงที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบเท่านั้น" />
      ) : (
        <>
          {/* ผู้ใช้อยากเห็นข่าวก่อน: หน้าหนึ่งเต็มขึ้นบนสุด (กล่องสถานะย้ายไปล่างสุด) */}
          <section>
            <SectionHeading
              step={1}
              title="หน้าหนึ่ง — ข่าวเด่นล่าสุด"
              description="รวมเรื่องเด่นล่าสุดจากหลายฉบับ แต่ละเรื่องมีพาดหัว ความนำ ตัวเลขสำคัญ ผู้ได้รับผลกระทบ และเวลาข้อมูล พร้อมลิงก์อ่านเรื่องเต็ม"
            />
            <StoryFeed />
          </section>

          <section>
            <SectionHeading
              step={2}
              title="สรุปสำหรับฉัน (ตามบทบาทที่เลือก)"
              description="คำถามสำคัญ ข้อมูลที่พร้อมใช้ สิ่งที่ยังขาด ทางลัด และเรื่องที่เกี่ยวกับงานของคุณ"
            />
            <RoleDecisionBrief variant="full" />
          </section>

          <section>
            <SectionHeading
              step={3}
              title="รายละเอียดเพิ่มเติม (เปิดเมื่อต้องการ)"
              description="ภาพรวมเชิงตัวเลข สถานการณ์รายอำเภอ รอบการอัปเดต และรายการด้านทั้งหมด"
            />
            <div className="space-y-3">
              <DetailsDisclosure summary="ภาพรวมฉบับล่าสุดเป็นตัวเลขและกราฟ">
                <LiveDashboardVisuals />
              </DetailsDisclosure>

              <DetailsDisclosure summary="สถานการณ์รายอำเภอ (ค่าที่ยืนยันแล้วเท่านั้น)">
                <DistrictSituationSection />
              </DetailsDisclosure>

              <DetailsDisclosure summary="รอบการอัปเดตประจำวัน (เวลาไทย)">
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

              <DetailsDisclosure summary="ภาพรวมรายด้านของจังหวัด (14 ด้าน)">
                {(sectors ?? []).length === 0 ? (
                  <NoVerifiedData note="ยังไม่พบทะเบียนด้านในฐานข้อมูล" />
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(sectors ?? []).map((s) => (
                      <li key={s.slug}>
                        <Link
                          to="/app/sectors/$slug"
                          params={{ slug: s.slug }}
                          className="surface-panel block h-full p-4 transition-colors hover:border-teal"
                        >
                          <p className="text-xs font-semibold text-muted-foreground">ด้านที่ {s.sortOrder}</p>
                          <p className="mt-1 font-bold text-foreground">{s.name}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </DetailsDisclosure>
            </div>
          </section>

          {/* กล่องสถานะ/แถบตัดสินใจ ย้ายมาไว้ล่างสุด (ตาม feedback ให้เห็นข่าวก่อน) */}
          <section aria-label="สถานะข้อมูลและมุมตัดสินใจ" className="space-y-3">
            <DataStatusPanel />
            <DecisionStrip />
          </section>

          <nav aria-label="ความโปร่งใส" className="flex flex-wrap gap-3">
            <Link
              to="/app/sources"
              className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-teal"
            >
              ทะเบียนแหล่งข้อมูล
            </Link>
            <Link
              to="/app/methods"
              className="rounded-md border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-teal"
            >
              วิธีวิเคราะห์ (Method Cards)
            </Link>
          </nav>

          <FeedbackBox />
        </>
      )}
    </>
  );
}
