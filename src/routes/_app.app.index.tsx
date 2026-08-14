import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchDataStatus, fetchSectors } from "@/lib/stories";

import {
  DetailsDisclosure,
  DisclaimerBlock,
  PageHeader,
  SectionHeading,
} from "@/components/foresee/primitives";
import { StoryFeed } from "@/components/foresee/StoryFeed";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { DataStatusPanel } from "@/components/foresee/DataStatusPanel";
import { LiveDashboardVisuals } from "@/components/foresee/LiveDashboardVisuals";
import { PreferenceOnboarding } from "@/components/foresee/PreferenceOnboarding";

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
        description="อ่าน 10 วินาทีเพื่อทราบสถานะ อ่าน 1 นาทีเพื่อเข้าใจการเปลี่ยนแปลงและผลกระทบ แล้วจึงกางรายละเอียดหลักฐานและวิธีการ"
      />

      <PreferenceOnboarding />

      {!isLoading && !hasEdition ? (
        <NoVerifiedData note="ยังไม่มีฉบับที่เผยแพร่และผ่านการตรวจสอบในระบบ หน้านี้จะแสดงเนื้อหาเมื่อมีฉบับจริงที่ตรวจทานแล้วเท่านั้น" />
      ) : (
        <>
          {/* 1. สถานะข้อมูลจริง: อัปเดตล่าสุด รอบปัจจุบัน จำนวนเรื่อง/แหล่งข้อมูล และรอบถัดไป */}
          <DataStatusPanel />

          {/* 2. หน้าหนึ่ง: เรื่องเด่นจากฉบับจริงล่าสุด */}
          <section>
            <SectionHeading
              step={1}
              title="หน้าหนึ่ง — เรื่องเด่นประจำฉบับ"
              description="แต่ละเรื่องมีพาดหัว ความนำ ตัวเลขสำคัญ ผู้ได้รับผลกระทบ และเวลาข้อมูล พร้อมลิงก์อ่านเรื่องเต็ม"
            />
            <StoryFeed />
          </section>

          <section>
            <SectionHeading
              step={2}
              title="ภาพรวมฉบับล่าสุดเป็นตัวเลขและกราฟ"
              description="ทุกกราฟในส่วนนี้คำนวณจากเรื่องที่เผยแพร่จริงและสิทธิ์การเข้าถึงของคุณ ไม่มีค่าจำลองปะปน"
            />
            <LiveDashboardVisuals />
          </section>

          <section>
            <SectionHeading step={3} title="รอบการอัปเดตประจำวัน (เวลาไทย)" />
            <div className="surface-panel p-5">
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
            </div>
          </section>

          <section>
            <SectionHeading step={4} title="ภาพรวมรายด้านของจังหวัด" />
            <DetailsDisclosure summary="เปิดดูรายการด้านทั้งหมด">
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
          </section>

          <section>
            <SectionHeading step={5} title="แหล่งข้อมูลและวิธีการ" />
            <div className="surface-panel flex flex-wrap gap-3 p-5">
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
            </div>
          </section>
        </>
      )}

      <DisclaimerBlock variant="full" />
    </>
  );
}
