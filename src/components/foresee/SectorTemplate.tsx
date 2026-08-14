import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  DisclaimerBlock,
  PageHeader,
  SectionHeading,
  StatusPill,
} from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { fetchSectorStories, fetchSectors, type StoryCard } from "@/lib/stories";

/**
 * เทมเพลตด้านเดียวที่ใช้ร่วมกันทั้ง 14 ด้าน
 * ใช้ข้อมูลจากฐานข้อมูลจริงเท่านั้น ห้ามสร้างหน้าเฉพาะรายด้านเพิ่ม
 */
export function SectorTemplate({ slug }: { slug: string }) {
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

  if (!sectorsLoading && sectors && !sector) return <SectorNotFound slug={slug} />;

  return (
    <div className="space-y-8">
      <PageHeader
        title={sector ? `${sector.sortOrder}. ${sector.name}` : "กำลังโหลดข้อมูลด้าน…"}
        description="แสดงเฉพาะเรื่องจริงที่เผยแพร่และผ่านการตรวจทานแล้วของด้านนี้"
      />

      <section>
        <SectionHeading
          step={1}
          title="เรื่องล่าสุดของด้านนี้"
          description="ทุกเรื่องสืบย้อนไปยังแหล่งข้อมูลและวิธีวิเคราะห์ที่ลงทะเบียนไว้ในระบบ"
        />
        {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดเรื่องของด้านนี้…</p>}
        {error && (
          <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดข้อมูลด้านนี้ได้</p>
        )}
        {!isLoading && !error && list.length === 0 && (
          <NoVerifiedData note="ยังไม่มีเรื่องจริงที่เผยแพร่และผ่านการตรวจทานของด้านนี้ ระบบจะไม่แสดงตัวชี้วัด กราฟ หรือข้อเสนอแนะจนกว่าจะมีข้อมูลที่ตรวจสอบแล้ว" />
        )}
        <ul className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          {list.map((s) => (
            <SectorStoryItem key={s.id} story={s} />
          ))}
        </ul>
      </section>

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

      <DisclaimerBlock variant="full" />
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
