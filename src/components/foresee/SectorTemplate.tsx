import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  PageHeader,
  SectionHeading,
  StatusPill,
} from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { SegmentedTabs, TabPanel } from "@/components/foresee/SegmentedTabs";
import { SectorVisualSection } from "@/components/foresee/VerifiedVisualSections";
import { fetchSectorStories, fetchSectors, type StoryCard } from "@/lib/stories";

const TABS = [
  { id: "summary", label: "สรุป" },
  { id: "map", label: "แผนที่รายอำเภอ" },
  { id: "all", label: "ตัวชี้วัดทั้งหมด" },
  { id: "stories", label: "เรื่องล่าสุด" },
];

/**
 * เทมเพลตด้านเดียวที่ใช้ร่วมกันทั้ง 14 ด้าน
 * ใช้ข้อมูลจากฐานข้อมูลจริงเท่านั้น ห้ามสร้างหน้าเฉพาะรายด้านเพิ่ม
 */
export function SectorTemplate({ slug }: { slug: string }) {
  const [tab, setTab] = useState("summary");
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

  const storyList = (
    <>
      {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดเรื่องของด้านนี้…</p>}
      {error && (
        <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดข้อมูลด้านนี้ได้</p>
      )}
      {!isLoading && !error && list.length === 0 && (
        <NoVerifiedData note="ยังไม่มีเรื่องจริงที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบในด้านนี้ ระบบจะไม่แสดงตัวชี้วัด กราฟ หรือข้อเสนอแนะจนกว่าจะมีข้อมูลที่ตรวจสอบแล้ว" />
      )}
      <ul className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        {list.map((s) => (
          <SectorStoryItem key={s.id} story={s} />
        ))}
      </ul>
    </>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={sector ? `${sector.sortOrder}. ${sector.name}` : "กำลังโหลดข้อมูลด้าน…"}
        description="แสดงเฉพาะเรื่องจริงที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบในด้านนี้"
      />

      <div className="section-tint flex flex-wrap items-center gap-2 p-3 text-sm">
        <Badge variant="outline">เรื่องที่เผยแพร่แล้ว {list.length} เรื่อง</Badge>
        <Badge variant="outline">
          {latestAsOf
            ? `ข้อมูลล่าสุดที่มี ณ ${new Date(latestAsOf).toLocaleString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" })}`
            : "ยังไม่มีข้อมูลยืนยันในด้านนี้"}
        </Badge>
      </div>

      <EvidenceBoundaryCallout slug={slug} />

      <SegmentedTabs items={TABS} activeId={tab} onChange={setTab} label="มุมมองของด้านนี้" />

      <TabPanel id="summary" activeId={tab}>
        <div className="space-y-6">
          <section>
            <SectionHeading
              step={1}
              title="สำคัญตอนนี้"
              description="แสดงตัวชี้วัดที่ยืนยันแล้วซึ่งมีช่วงข้อมูลใหม่ที่สุดเพียงรายการเดียว ดูรายการที่เหลือได้ที่แท็บแผนที่รายอำเภอและตัวชี้วัดทั้งหมด"
            />
            <SectorVisualSection
              slug={slug}
              sectorName={sector?.name}
              mode="summary"
              onGoTab={setTab}
            />
          </section>

          <section>
            <SectionHeading step={2} title="เรื่องล่าสุดของด้านนี้" />
            {storyList}
          </section>
        </div>
      </TabPanel>

      <TabPanel id="map" activeId={tab}>
        <SectorVisualSection slug={slug} sectorName={sector?.name} mode="map" />
      </TabPanel>

      <TabPanel id="all" activeId={tab}>
        <SectorVisualSection slug={slug} sectorName={sector?.name} mode="all" />
      </TabPanel>

      <TabPanel id="stories" activeId={tab}>
        {storyList}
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
                  className="inline-block rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:border-teal"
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


function SectorStoryItem({ story }: { story: StoryCard }) {
  return (
    <li className="surface-panel p-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={story.statusLevel as never} />
        <Badge variant="outline">รอบ {story.slot} น.</Badge>
      </div>
      <h3 className="mt-2 text-lg font-bold leading-snug text-foreground">{story.headline}</h3>
      {story.dek && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{story.dek}</p>}
      {story.keyFigure && (
        <div className="mt-3 rounded-md border border-border p-3">
          <p className="text-2xl font-bold text-primary">{story.keyFigure}</p>
          <p className="text-xs text-muted-foreground">{story.keyFigureLabel}</p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>
          ข้อมูล ณ{" "}
          {new Date(story.asOf).toLocaleString("th-TH", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Bangkok",
          })}
        </span>
        <Link
          to="/app/reports/$reportId"
          params={{ reportId: story.id }}
          className="ml-auto text-teal underline underline-offset-2"
        >
          อ่านเรื่องเต็ม
        </Link>
      </div>
    </li>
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
