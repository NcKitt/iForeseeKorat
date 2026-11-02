import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, SectionHeading } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { SegmentedTabs, TabPanel } from "@/components/foresee/SegmentedTabs";
import { SectorVisualSection } from "@/components/foresee/VerifiedVisualSections";
import { DensityToggle, StoryRow } from "@/components/foresee/StoryFeed";
import { fetchSectorStories, fetchSectors } from "@/lib/stories";
import { sectorGroup } from "@/lib/sector-groups";

const TABS = [
  { id: "news", label: "ข่าว" },
  { id: "map", label: "แผนที่รายอำเภอ" },
  { id: "all", label: "ตัวชี้วัดทั้งหมด" },
];

/** จำนวนข่าวที่แสดงก่อนกด “ดูทั้งหมด” */
const STORY_PREVIEW = 6;

/**
 * เทมเพลตด้านเดียวที่ใช้ร่วมกันทั้ง 14 ด้าน
 * ใช้ข้อมูลจากฐานข้อมูลจริงเท่านั้น ห้ามสร้างหน้าเฉพาะรายด้านเพิ่ม
 */
export function SectorTemplate({ slug }: { slug: string }) {
  const [tab, setTab] = useState("news");
  const [showAllStories, setShowAllStories] = useState(false);
  const { data: sectors, isLoading: sectorsLoading } = useQuery({
    queryKey: ["sectors"],
    queryFn: fetchSectors,
  });
  const { data: stories, isLoading, error } = useQuery({
    queryKey: ["sector-stories", slug],
    queryFn: () => fetchSectorStories(slug),
  });

  const sector = (sectors ?? []).find((s) => s.slug === slug);
  const list = stories ?? [];
  const latestAsOf = [...list].map((s) => s.asOf).sort().at(-1) ?? null;

  if (!sectorsLoading && sectors && !sector) return <SectorNotFound slug={slug} />;

  const shown = showAllStories ? list : list.slice(0, STORY_PREVIEW);
  const group = sectorGroup(slug);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {/* บอกกลุ่มของด้านด้วยสี และพากลับไปหน้ารวมทุกด้าน */}
        <Link
          to="/app/sectors"
          className={`inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs font-bold ${group.bg} ${group.text}`}
        >
          <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${group.dot}`} />
          {group.label}
          <span aria-hidden>· ดูทุกด้าน</span>
        </Link>
        <PageHeader title={sector ? `ด้าน${sector.name}` : "กำลังโหลดข้อมูลด้าน…"} />
        <p className="text-sm text-muted-foreground">
          {list.length > 0
            ? `${list.length} เรื่องที่เผยแพร่แล้ว${latestAsOf ? ` · ล่าสุด ${new Date(latestAsOf).toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" })}` : ""}`
            : !isLoading && "ยังไม่มีเรื่องที่เผยแพร่ในด้านนี้"}
        </p>
      </div>

      <SegmentedTabs items={TABS} activeId={tab} onChange={setTab} label="มุมมองของด้านนี้" />

      <TabPanel id="news" activeId={tab}>
        <div className="space-y-8">
          <section aria-labelledby="sector-news">
            <h2 id="sector-news" className="sr-only">
              ข่าวของด้านนี้
            </h2>
            {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดเรื่องของด้านนี้…</p>}
            {error && (
              <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดข้อมูลด้านนี้ได้</p>
            )}
            {!isLoading && !error && list.length === 0 && (
              <NoVerifiedData note="ยังไม่มีเรื่องจริงที่เผยแพร่แล้วในด้านนี้" />
            )}
            {shown.length > 0 && (
              <div className="mb-2 flex justify-end">
                <DensityToggle />
              </div>
            )}
            {shown.length > 0 && (
              <ul className="surface-panel overflow-hidden p-0">
                {shown.map((s) => (
                  <StoryRow key={s.id} story={s} hideSector />
                ))}
              </ul>
            )}
            {list.length > STORY_PREVIEW && (
              <button
                type="button"
                onClick={() => setShowAllStories(!showAllStories)}
                className="mt-2 min-h-11 text-sm font-semibold text-teal underline underline-offset-2"
              >
                {showAllStories ? "แสดงน้อยลง" : `ดูทั้งหมด ${list.length} เรื่อง`}
              </button>
            )}
          </section>

          <section>
            <SectionHeading
              title="ตัวเลขสำคัญของด้านนี้"
              description="ตัวชี้วัดที่ยืนยันแล้วซึ่งมีข้อมูลใหม่ที่สุด ดูรายการอื่นได้ที่แท็บแผนที่รายอำเภอและตัวชี้วัดทั้งหมด"
            />
            <EvidenceBoundaryCallout slug={slug} />
            <SectorVisualSection
              slug={slug}
              sectorName={sector?.name}
              mode="summary"
              onGoTab={setTab}
            />
          </section>
        </div>
      </TabPanel>

      <TabPanel id="map" activeId={tab}>
        <SectorVisualSection slug={slug} sectorName={sector?.name} mode="map" />
      </TabPanel>

      <TabPanel id="all" activeId={tab}>
        <SectorVisualSection slug={slug} sectorName={sector?.name} mode="all" />
      </TabPanel>

      <section>
        <h2 className="text-sm font-semibold text-foreground">ไปยังด้านอื่น</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {(sectors ?? [])
            .filter((s) => s.slug !== slug)
            .map((s) => (
              <li key={s.slug}>
                <Link
                  to="/app/sectors/$slug"
                  params={{ slug: s.slug }}
                  className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium text-foreground hover:border-teal"
                >
                  {s.shortName ?? s.name}
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}

export function SectorNotFound({ slug }: { slug: string }) {
  return (
    <div className="space-y-3">
      <PageHeader title="ไม่พบด้านที่ระบุ" description={`ไม่พบด้าน “${slug}” ในทะเบียนของระบบ`} />
      <Link to="/app" className="text-sm text-teal underline underline-offset-2">
        กลับหน้าหลัก
      </Link>
    </div>
  );
}

/**
 * ขอบเขตของหลักฐานเฉพาะบางด้าน — อธิบายว่าข้อมูลรายอำเภอที่มีอยู่ตอนนี้ “ไม่ใช่” อะไร
 * ใช้ข้อความคงที่เชิงขอบเขตเท่านั้น ไม่สร้างข้อกล่าวอ้างใหม่และไม่อ้างตัวเลขใด ๆ
 */
function EvidenceBoundaryCallout({ slug }: { slug: string }) {
  if (slug === "logistics") {
    return (
      <p className="rounded-md border border-amber bg-amber-bg px-3 py-2 text-sm leading-relaxed text-amber">
        ขอบเขตหลักฐาน: ข้อมูลรายอำเภอที่ยืนยันแล้วในหน้านี้เป็นข้อมูลความปลอดภัยทางถนน
        ไม่ใช่ปริมาณการขนส่งสินค้า ต้นทุนโลจิสติกส์ กระแสการเคลื่อนย้ายสินค้า หรือขีดความสามารถของโครงสร้างพื้นฐาน
        ตัวชี้วัดโลจิสติกส์ที่แท้จริงยังคงเป็นช่องว่างข้อมูล จนกว่าจะมีเนื้อหาที่เผยแพร่และตรวจสอบแล้วระบุไว้เป็นอย่างอื่น
      </p>
    );
  }
  if (slug === "health-society") {
    return (
      <p className="rounded-md border border-teal bg-neutral-status-bg px-3 py-2 text-sm leading-relaxed text-foreground">
        ขอบเขตหลักฐาน: ข้อมูลที่ยืนยันแล้วในหน้านี้เป็นโครงสร้างประชากรและที่ตั้งของหน่วยบริการ
        ไม่ใช่ภาระโรค กำลังคนด้านสุขภาพ จำนวนเตียง/ขีดความสามารถของบริการ หรือผลลัพธ์ของบริการ
        ตัวชี้วัดทั้งสี่กลุ่มนี้ยังคงเป็นช่องว่างข้อมูล จนกว่าจะมีเนื้อหาที่ตรวจสอบแล้วในระบบ
      </p>
    );
  }
  return null;
}
