import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ClipboardList } from "lucide-react";
import { fetchDataStatus } from "@/lib/stories";

import { PageHeader, SectionHeading } from "@/components/foresee/primitives";
import { StoryFeed } from "@/components/foresee/StoryFeed";
import { MyDistrictCard, OverviewRail } from "@/components/foresee/OverviewRail";
import { UpcomingEvents } from "@/components/foresee/UpcomingEvents";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { FreshnessNotice } from "@/components/foresee/DataStatusPanel";
import { FeedbackBox } from "@/components/foresee/FeedbackBox";
import { WelcomeGuide } from "@/components/foresee/WelcomeGuide";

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

/**
 * หน้าแรกเหลือ 3 อย่าง: ข่าว · เร็ว ๆ นี้ · อำเภอของฉัน
 * สรุปตามบทบาท ตัวเลข และสถานะข้อมูล ย้ายไปหน้า “สรุปสำหรับฉัน” (/app/my-domains)
 */
function AppHome() {
  const { data: status, isLoading } = useQuery({ queryKey: ["data-status"], queryFn: fetchDataStatus });
  const hasEdition = Boolean(status?.editionDate);

  return (
    <>
      <PageHeader
        title="ข่าวโคราชวันนี้"
        description="แต่ละเรื่องบอกว่าเกิดอะไรขึ้น ใครได้รับผล และควรทำอะไรต่อ"
      />

      <WelcomeGuide />
      <FreshnessNotice status={status} />

      {!isLoading && !hasEdition ? (
        <NoVerifiedData note="ยังไม่มีฉบับที่เผยแพร่แล้วในระบบ หน้านี้จะแสดงเนื้อหาเมื่อมีฉบับจริงที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบเท่านั้น" />
      ) : (
        <>
          {/* จอคอม: ข่าวคอลัมน์หลัก + คอลัมน์ขวา (อำเภอของฉัน · เร็ว ๆ นี้ · สถานะ) */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
            <section className="min-w-0">
              <SectionHeading title="ข่าวเด่นล่าสุด" description="แตะเรื่องที่สนใจเพื่ออ่านเต็ม พร้อมแหล่งที่มา" />
              <StoryFeed />
              {/* มือถือไม่มีคอลัมน์ขวา จึงแสดงกล่องเสริมใต้ข่าว (เฉพาะเมื่อมีเนื้อหา) */}
              <div className="mt-6 space-y-4 lg:hidden">
                <UpcomingEvents hideWhenEmpty />
                <MyDistrictCard hideWhenEmpty />
              </div>
            </section>
            <OverviewRail />
          </div>

          <Link
            to="/app/my-domains"
            className="surface-panel flex min-h-14 items-center gap-3 p-4 transition-colors hover:border-teal"
          >
            <ClipboardList className="h-5 w-5 shrink-0 text-teal" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-foreground">สรุปสำหรับฉัน</span>
              <span className="block text-sm text-muted-foreground">
                คำถามสำคัญตามบทบาท ตัวเลขภาพรวม และสถานะข้อมูล
              </span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>

          <FeedbackBox />
        </>
      )}
    </>
  );
}
