import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CircleHelp, ClipboardList, Compass, TriangleAlert, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StatusPill } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { getRoleProfile } from "@/lib/role-profiles";
import { fetchStoriesBySectors, type StoryCard } from "@/lib/stories";
import { sectors } from "@/lib/foresee-data";

function sectorName(slug: string) {
  return sectors.find((s) => s.slug === slug)?.name ?? slug;
}

function formatAsOf(iso: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

type Coverage = { slug: string; covered: boolean; latestAsOf: string | null };

function buildCoverage(prioritySectors: string[], stories: StoryCard[]): Coverage[] {
  return prioritySectors.map((slug) => {
    const items = stories.filter((s) => s.sectorSlug === slug);
    const latest = items.reduce<string | null>(
      (acc, s) => (!acc || (s.asOf && s.asOf > acc) ? (s.asOf ?? acc) : acc),
      null,
    );
    return { slug, covered: items.length > 0, latestAsOf: latest };
  });
}

function StoryLine({ story }: { story: StoryCard }) {
  return (
    <li className="rounded-md border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={story.statusLevel as never} />
        {story.sectorSlug && <Badge variant="outline">{sectorName(story.sectorSlug)}</Badge>}
        <Badge variant="outline">รอบ {story.slot} น.</Badge>
      </div>
      <h4 className="mt-2 font-bold leading-snug text-foreground">{story.headline}</h4>
      {story.dek && (
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{story.dek}</p>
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
  );
}

function BriefCard({
  title,
  icon,
  tint,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  tint: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${tint} min-w-0 p-4`} aria-label={title}>
      <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        {icon}
        {title}
      </h3>
      <div className="mt-2 text-sm leading-relaxed text-foreground">{children}</div>
    </section>
  );
}

/**
 * สรุปตามบทบาท 4 หัวข้อ + รายการเรื่องที่เกี่ยวข้อง
 * ดึงเรื่องจริงจากทุกสาขาเสมอ แล้วจึงกรองตามบทบาท/ความสนใจ
 * ถ้าสาขาของบทบาทยังไม่มีเรื่องเผยแพร่ จะสำรองด้วยเรื่องล่าสุดทั้งหมด เพื่อไม่ให้ข่าวหายไปทั้งหมด
 */
export function RoleDecisionBrief({
  variant = "full",
  showStories = true,
}: {
  variant?: "compact" | "full";
  /** ปิดได้เมื่อหน้าเดียวกันแสดงรายการข่าวอยู่แล้ว (เช่นหน้าภาพรวม) เพื่อไม่ให้ข่าวซ้ำ */
  showStories?: boolean;
}) {
  const { data: prefs, isLoading: prefsLoading } = usePreferences();
  const profile = getRoleProfile(prefs?.audienceRole ?? null);
  const chosen = prefs?.preferredSectors ?? [];
  const prioritySectors = profile?.prioritySectors ?? [];
  const allSlugs = sectors.map((s) => s.slug);
  const scopeSlugs = Array.from(new Set([...prioritySectors, ...chosen]));

  // ดึงเรื่องล่าสุดจากทุกสาขาเสมอ แล้วค่อยกรอง/สำรองในหน่วยความจำ
  const { data, isLoading, error } = useQuery({
    queryKey: ["role-brief-stories-all"],
    queryFn: () => fetchStoriesBySectors(allSlugs),
  });

  if (prefsLoading) return <p className="text-sm text-muted-foreground">กำลังโหลดการตั้งค่า…</p>;

  const stories = [...(data ?? [])].sort((a, b) => (b.asOf ?? "").localeCompare(a.asOf ?? ""));
  const inScope =
    scopeSlugs.length > 0 ? stories.filter((s) => s.sectorSlug && scopeSlugs.includes(s.sectorSlug)) : stories;
  const usingFallback = scopeSlugs.length > 0 && inScope.length === 0 && stories.length > 0;
  const relevant = usingFallback ? stories : inScope;
  const shown = relevant.slice(0, profile ? (variant === "compact" ? 3 : 8) : 12);

  const coverage = buildCoverage(prioritySectors, stories);
  const covered = coverage.filter((c) => c.covered);
  const uncovered = coverage.filter((c) => !c.covered);

  const gridTitle = profile
    ? usingFallback
      ? "เรื่องล่าสุดทั้งหมด (ยังไม่มีเรื่องในด้านของบทบาทนี้)"
      : "เรื่องที่เกี่ยวกับงานของคุณ"
    : "เรื่องล่าสุดจากทุกสาขา";

  return (
    <section className="space-y-4" aria-label="สรุปตามบทบาทของฉัน">
      {profile ? (
        <>
          <div className="surface-panel flex flex-wrap items-center gap-2 p-3">
            <UserRound className="h-5 w-5 shrink-0 text-teal" aria-hidden />
            <p className="text-sm font-bold text-foreground">บทบาทของคุณ: {profile.label}</p>
            <Badge variant="outline">{profile.hint}</Badge>
            <Badge variant="outline" className="ml-auto">
              ความครอบคลุม {covered.length}/{coverage.length} ด้านที่จำเป็น
            </Badge>
          </div>

          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-4 [&>*]:min-w-0">
            <BriefCard
              title="คำถามสำคัญ"
              tint="section-tint"
              icon={<CircleHelp className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
            >
              <ul className="list-disc space-y-1 pl-4">
                {profile.decisionQuestions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </BriefCard>

            <BriefCard
              title="ข้อมูลพร้อมใช้"
              tint="section-tint-green"
              icon={<ClipboardList className="h-4 w-4 shrink-0 text-success" aria-hidden />}
            >
              {isLoading ? (
                <p className="text-muted-foreground">กำลังโหลด…</p>
              ) : covered.length === 0 ? (
                <p className="text-muted-foreground">
                  ยังไม่มีด้านใดในบทบาทนี้ที่มีเรื่องเผยแพร่แล้วในระบบ
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {covered.map((c) => (
                    <li key={c.slug}>
                      <Link
                        to="/app/sectors/$slug"
                        params={{ slug: c.slug }}
                        className="font-semibold text-teal underline underline-offset-2"
                      >
                        {sectorName(c.slug)}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        ข้อมูลล่าสุด ณ {formatAsOf(c.latestAsOf ?? "")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </BriefCard>

            <BriefCard
              title="สิ่งที่ยังขาด"
              tint="section-tint-amber"
              icon={<TriangleAlert className="h-4 w-4 shrink-0 text-amber" aria-hidden />}
            >
              {uncovered.length === 0 ? (
                <p className="text-muted-foreground">ครบทุกด้านที่จำเป็นของบทบาทนี้ในรอบข้อมูลปัจจุบัน</p>
              ) : (
                <>
                  <ul className="flex flex-wrap gap-1.5">
                    {uncovered.map((c) => (
                      <li key={c.slug}>
                        <Badge variant="outline">{sectorName(c.slug)}</Badge>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-muted-foreground">
                    ด้านเหล่านี้ยังไม่มีเรื่องที่เผยแพร่แล้ว จึงยังสรุปหรือคาดการณ์ไม่ได้ และไม่ได้แปลว่าค่าเป็นศูนย์หรือปลอดภัย
                  </p>
                </>
              )}
            </BriefCard>

            <BriefCard
              title="ทางลัดที่เกี่ยวข้อง"
              tint="section-tint-navy"
              icon={<Compass className="h-4 w-4 shrink-0 text-navy" aria-hidden />}
            >
              <ul className="space-y-1.5">
                {prioritySectors.slice(0, 3).map((slug) => (
                  <li key={slug}>
                    <Link
                      to="/app/sectors/$slug"
                      params={{ slug }}
                      className="font-semibold text-teal underline underline-offset-2"
                    >
                      ด้าน{sectorName(slug)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/app/forecast" className="font-semibold text-teal underline underline-offset-2">
                    ยุทธศาสตร์จากข้อมูลรายอำเภอ
                  </Link>
                </li>
                <li>
                  <Link to="/app/sources" className="font-semibold text-teal underline underline-offset-2">
                    ทะเบียนแหล่งข้อมูล
                  </Link>
                  {" · "}
                  <Link to="/app/methods" className="font-semibold text-teal underline underline-offset-2">
                    วิธีวิเคราะห์
                  </Link>
                </li>
              </ul>
            </BriefCard>
          </div>
        </>
      ) : (
        <div className="section-tint-teal p-4">
          <h3 className="text-base font-bold text-foreground">เลือกบทบาทเพื่อจัดลำดับให้ตรงงานของคุณ</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            เลือกบทบาทของคุณที่แถบมุมมองด้านบนสุด ระบบจะเลือกความสนใจให้อัตโนมัติและจัดลำดับให้ตรงงานของคุณ
            {showStories && " · ด้านล่างนี้คือเรื่องล่าสุดจากทุกสาขา"}
          </p>
        </div>
      )}

      {showStories && (
      <div>
        <h3 className="text-base font-bold text-foreground">{gridTitle}</h3>
        {error ? (
          <p className="mt-2 rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
            ไม่สามารถโหลดเรื่องที่เกี่ยวข้องได้ กรุณาลองใหม่อีกครั้ง
          </p>
        ) : isLoading ? (
          <p className="mt-2 text-sm text-muted-foreground">กำลังโหลดเรื่องที่เกี่ยวข้อง…</p>
        ) : shown.length === 0 ? (
          <NoVerifiedData
            className="mt-2"
            note="ยังไม่มีเรื่องที่เผยแพร่แล้วในระบบ ระบบจะไม่แสดงตัวเลขหรือข้อสรุปแทนข้อมูลที่ยังไม่มี"
          />
        ) : (
          <ul className="mt-3 grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            {shown.map((s) => (
              <StoryLine key={s.id} story={s} />
            ))}
          </ul>
        )}
      </div>
      )}

      {profile && variant === "full" && (
        <div className="surface-panel p-4">
          <h3 className="text-sm font-bold text-foreground">ข้อมูลที่บทบาทนี้ควรได้รับ</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {profile.outputs.map((o) => (
              <li key={o}>
                <Badge variant="outline">{o}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
