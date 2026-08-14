import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionHeading, StatusPill } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
import { PreferenceForm, usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { emptyPreferences } from "@/lib/preferences";
import { fetchStoriesBySectors } from "@/lib/stories";
import { sectors } from "@/lib/foresee-data";

const title = "โดเมนของฉัน — iForesee KORAT";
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

function formatAsOf(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

function DomainStories({ slugs }: { slugs: string[] }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["stories-by-sector", slugs.join(",")],
    queryFn: () => fetchStoriesBySectors(slugs),
    enabled: slugs.length > 0,
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">กำลังโหลดเรื่องในโดเมนของคุณ…</p>;
  if (error)
    return (
      <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
        ไม่สามารถโหลดเรื่องในโดเมนของคุณได้ กรุณาลองใหม่อีกครั้ง
      </p>
    );

  const stories = data ?? [];

  return (
    <div className="space-y-6">
      {slugs.map((slug) => {
        const sector = sectors.find((s) => s.slug === slug);
        const items = stories.filter((s) => s.sectorSlug === slug).slice(0, 4);
        return (
          <section key={slug} className="section-tint p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">{sector?.name ?? slug}</h2>
              <Link
                to="/app/sectors/$slug"
                params={{ slug }}
                className="ml-auto text-sm font-semibold text-teal underline"
              >
                ดูหน้าด้านนี้ทั้งหมด
              </Link>
            </div>
            {items.length === 0 ? (
              <p className="mt-3 rounded-md border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
                ไม่พบการเปลี่ยนแปลงที่มีนัยสำคัญในด้านนี้จากฉบับที่เผยแพร่แล้ว
              </p>
            ) : (
              <ul className="mt-3 grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
                {items.map((story) => (
                  <li key={story.id} className="rounded-md border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={story.statusLevel as never} />
                      <Badge variant="outline">รอบ {story.slot} น.</Badge>
                      <DataOriginBadge isDemo={story.isDemo} />
                    </div>
                    <h3 className="mt-2 font-bold leading-snug text-foreground">{story.headline}</h3>
                    {story.dek && (
                      <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{story.dek}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
                      <span>ข้อมูล ณ {formatAsOf(story.asOf)}</span>
                      <Link
                        to="/app/reports/$reportId"
                        params={{ reportId: story.id }}
                        className="ml-auto font-semibold text-teal underline"
                      >
                        อ่านเรื่องเต็ม
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function MyDomainsPage() {
  const { data: prefs, isLoading } = usePreferences();
  const slugs = prefs?.preferredSectors ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="3 โดเมนของฉัน"
        description="เลือกด้านที่เกี่ยวข้องกับงานของคุณสูงสุด 3 ด้าน ระบบจะรวมเรื่องล่าสุดของด้านเหล่านั้นไว้ที่นี่ การตั้งค่านี้ไม่เปลี่ยนสิทธิ์การเข้าถึงเนื้อหา"
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">กำลังโหลดการตั้งค่า…</p>
      ) : slugs.length === 0 ? (
        <section className="section-tint-teal p-5">
          <h2 className="text-base font-bold text-foreground">ยังไม่ได้เลือกโดเมน</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            เลือกด้านที่สนใจด้านล่างเพื่อเริ่มติดตาม หรือดูภาพรวมทั้งจังหวัดที่หน้า “วันนี้”
          </p>
          <Button asChild variant="outline" className="mt-3 min-h-11">
            <Link to="/app">กลับไปหน้าวันนี้</Link>
          </Button>
        </section>
      ) : (
        <DomainStories slugs={slugs} />
      )}

      <section>
        <SectionHeading step={0} title="ปรับโดเมนและการตั้งค่าการอ่าน" />
        <div className="surface-panel p-5">
          <PreferenceForm initial={prefs ?? emptyPreferences} submitLabel="บันทึกโดเมนของฉัน" />
        </div>
      </section>
    </div>
  );
}
