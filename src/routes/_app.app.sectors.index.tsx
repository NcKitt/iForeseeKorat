import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/foresee/primitives";
import { SectorDot } from "@/components/foresee/SectorTag";
import { sectors } from "@/lib/foresee-data";
import { SECTOR_GROUPS } from "@/lib/sector-groups";
import { fetchArchive } from "@/lib/stories";

const title = "ด้านทั้งหมด — iForesee KORAT";
const description = "14 ด้านของจังหวัดนครราชสีมา จัดเป็น 5 กลุ่ม พร้อมจำนวนข่าวและข่าวล่าสุดของแต่ละด้าน";

export const Route = createFileRoute("/_app/app/sectors/")({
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
  component: SectorsIndexPage,
});

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short" });
}

function SectorsIndexPage() {
  // นับข่าวและหาเรื่องล่าสุดของแต่ละด้านจากคลัง (คำขอเดียว แทนการเรียกทีละด้าน)
  const { data } = useQuery({ queryKey: ["archive"], queryFn: fetchArchive });
  const stats = useMemo(() => {
    const m = new Map<string, { count: number; latest: { id: string; headline: string; asOf: string } | null }>();
    for (const e of data ?? []) {
      for (const s of e.stories) {
        if (!s.sectorSlug) continue;
        const cur = m.get(s.sectorSlug) ?? { count: 0, latest: null };
        cur.count += 1;
        if (!cur.latest || s.asOf > cur.latest.asOf) cur.latest = { id: s.id, headline: s.headline, asOf: s.asOf };
        m.set(s.sectorSlug, cur);
      }
    }
    return m;
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeader title="ด้านทั้งหมด" description="เลือกด้านที่สนใจเพื่อดูข่าวและตัวเลขสำคัญ สีบอกกลุ่มของด้าน" />

      {SECTOR_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`grp-${g.id}`}>
          <h2 id={`grp-${g.id}`} className={`flex items-center gap-2 text-base font-bold ${g.text}`}>
            <span aria-hidden className={`h-3 w-3 rounded-full ${g.dot}`} />
            {g.label}
          </h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {g.slugs.map((slug) => {
              const sec = sectors.find((s) => s.slug === slug);
              const st = stats.get(slug);
              return (
                <li key={slug} className="min-w-0">
                  <Link
                    to="/app/sectors/$slug"
                    params={{ slug }}
                    className={`flex h-full items-start gap-3 rounded-lg border border-l-4 border-border ${g.borderL} bg-card p-3 hover:bg-muted/50`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-bold text-foreground">
                        <SectorDot slug={slug} />
                        {sec?.short ?? slug}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{sec?.focus}</span>
                      <span className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                        {st ? (
                          <>
                            <span className="font-semibold text-foreground">{st.count} เรื่อง</span>
                            {st.latest && ` · ล่าสุด ${shortDate(st.latest.asOf)}: ${st.latest.headline}`}
                          </>
                        ) : data ? (
                          "ยังไม่มีข่าว"
                        ) : (
                          " "
                        )}
                      </span>
                    </span>
                    <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
