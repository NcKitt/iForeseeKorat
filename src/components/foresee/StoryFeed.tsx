import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
import { sectorLabel } from "@/components/foresee/AppliedScopeSummary";
import { SectorDot, SectorTag } from "@/components/foresee/SectorTag";
import { sectorGroup } from "@/lib/sector-groups";
import { useScope, filterBySectors } from "@/lib/scope";
import { useDemoTier } from "@/lib/demo-tier";
import { fetchFrontPage, type StoryCard } from "@/lib/stories";
import { useStoryDensity } from "@/lib/story-density";
import { tiers } from "@/lib/foresee-data";

function tierName(id: string) {
  return tiers.find((t) => t.id === id)?.name ?? id;
}

function formatAsOf(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

/** วันที่แบบสั้นสำหรับรายการ เช่น “1 ต.ค. 15:59” */
function formatShort(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const date = d.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
  const time = d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  return `${date} ${time}`;
}

/** “รอบเช้า 06:00” / “รอบบ่าย 16:00” — บอกว่าข่าวมาจากฉบับรอบไหน (มีในเวอร์ชันเก่า) */
export function slotLabel(slot: string) {
  if (slot.startsWith("06")) return "รอบเช้า 06:00";
  if (slot.startsWith("16")) return "รอบบ่าย 16:00";
  return slot ? `รอบ ${slot}` : "";
}

const isAlert = (s: StoryCard) => s.statusLevel === "watch" || s.statusLevel === "urgent";

/** เรื่องเด่น 1 เรื่อง: พาดหัวใหญ่ + ตัวเลขสำคัญ + ใครได้รับผล */
function LeadStory({ story }: { story: StoryCard }) {
  const { hasAccess } = useDemoTier();
  const allowed = hasAccess(story.minTier);

  return (
    <article className={`@container section-tint border-l-4 p-5 sm:p-6 ${sectorGroup(story.sectorSlug).borderL}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-primary text-primary-foreground">เรื่องเด่น</Badge>
        {isAlert(story) && <StatusPill status={story.statusLevel as "watch" | "urgent"} />}
        {story.sectorSlug && <SectorTag slug={story.sectorSlug} className="py-1" />}
        {story.isDemo !== false && <DataOriginBadge isDemo={story.isDemo} />}
        {!allowed && (
          <Badge className="bg-amber-bg text-amber">
            <Lock className="mr-1 h-3 w-3" aria-hidden />
            เฉพาะ{tierName(story.minTier)}
          </Badge>
        )}
      </div>

      {/* แบ่งคอลัมน์ตามความกว้างของกล่องเอง (ไม่ใช่จอ) เพราะจอคอมมีเมนูข้างและคอลัมน์ขวากินที่ */}
      <div className="mt-3 grid gap-4 @xl:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="min-w-0">
          <h3 className="text-2xl font-bold leading-snug text-foreground @2xl:text-3xl">{story.headline}</h3>
          {story.dek && <p className="mt-2 text-base leading-relaxed text-muted-foreground">{story.dek}</p>}
          {story.impactTeaser && (
            <p className="mt-3 text-sm text-foreground">
              <span className="font-semibold">กระทบใคร: </span>
              {story.impactTeaser}
            </p>
          )}
        </div>
        {story.keyFigure && (
          <div className="self-start rounded-md border border-border bg-card p-3">
            <p className="text-2xl font-bold text-primary">{story.keyFigure}</p>
            <p className="text-xs text-muted-foreground">{story.keyFigureLabel}</p>
            {story.trend && <p className="mt-1 text-sm text-foreground">{story.trend}</p>}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>
          ข้อมูล ณ {formatAsOf(story.asOf)}
          {story.slot && ` · ${slotLabel(story.slot)}`}
        </span>
        <Button asChild size="sm" className="ml-auto min-h-11">
          <Link to="/app/reports/$reportId" params={{ reportId: story.id }}>
            {allowed ? "อ่านเรื่องเต็ม" : "ดูรายละเอียดสิทธิ์"}
            <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </article>
  );
}

/** สลับรายการข่าว “ละเอียด / ย่อ” — ค่าเดียวกันทุกหน้า */
export function DensityToggle({ className = "" }: { className?: string }) {
  const { density, setDensity } = useStoryDensity();
  const opt = (id: "detail" | "compact", label: string) => (
    <button
      type="button"
      aria-pressed={density === id}
      onClick={() => setDensity(id)}
      className={`min-h-9 rounded px-3 text-xs font-semibold ${
        density === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="รูปแบบรายการข่าว" className={`inline-flex shrink-0 rounded-md border border-border bg-card p-0.5 ${className}`}>
      {opt("detail", "แบบละเอียด")}
      {opt("compact", "แบบย่อ")}
    </div>
  );
}

/**
 * แถวข่าว ใช้ร่วมกับหน้าแรก หน้าคลัง และหน้าด้าน (หน้าด้านซ่อนชื่อด้านที่ซ้ำ)
 * แบบละเอียดเพิ่มความนำ ตัวเลขสำคัญ และกระทบใคร เหมือนการ์ดในเวอร์ชันเก่า แต่ยังแตะทั้งแถวเพื่ออ่านได้
 */
export function StoryRow({ story, hideSector = false }: { story: StoryCard; hideSector?: boolean }) {
  const { density } = useStoryDensity();
  const detailed = density === "detail";
  return (
    <li className="border-b border-border last:border-b-0">
      <Link
        to="/app/reports/$reportId"
        params={{ reportId: story.id }}
        className={`flex min-h-16 gap-3 px-4 py-3 hover:bg-muted/50 ${detailed ? "items-start" : "items-center"}`}
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {story.statusLevel === "urgent" && <StatusPill status="urgent" className="px-2 py-0.5" />}
            {story.sectorSlug && !hideSector && (
              <SectorTag slug={story.sectorSlug} />
            )}
            <span>{formatShort(story.asOf)}</span>
            {story.slot && (
              <span className="rounded-full border border-border px-2 py-0.5">{slotLabel(story.slot)}</span>
            )}
          </span>
          <span className="mt-1 block font-semibold leading-snug text-foreground">{story.headline}</span>
          {detailed && (
            <>
              {story.dek && (
                <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-muted-foreground">
                  {story.dek}
                </span>
              )}
              {story.keyFigure && (
                <span className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 text-sm">
                  <span className="font-bold text-primary">{story.keyFigure}</span>
                  {story.keyFigureLabel && (
                    <span className="line-clamp-1 text-xs text-muted-foreground">{story.keyFigureLabel}</span>
                  )}
                </span>
              )}
              {story.impactTeaser && (
                <span className="mt-1 line-clamp-2 block text-sm text-foreground">
                  <span className="font-semibold">กระทบใคร: </span>
                  {story.impactTeaser}
                </span>
              )}
            </>
          )}
        </span>
        <ChevronRight className={`h-5 w-5 shrink-0 text-muted-foreground ${detailed ? "mt-1" : ""}`} aria-hidden />
      </Link>
    </li>
  );
}

export function StoryFeed() {
  const { data, isLoading, error } = useQuery({ queryKey: ["front-page"], queryFn: fetchFrontPage });
  // ขอบเขตร่วมทั้งเว็บ: ความสนใจที่เลือก + ปุ่ม "ดูทั้งหมด" ที่แถบมุมมอง
  const { sectors: chosen, showAll, setShowAll } = useScope();
  // ชิปกรองด้านเฉพาะหน้านี้ (ไม่บันทึกเป็นการตั้งค่า)
  const [chip, setChip] = useState<string | null>(null);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">กำลังโหลดข่าวเด่นล่าสุด…</p>;
  }
  if (error) {
    return (
      <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
        ไม่สามารถโหลดข่าวเด่นล่าสุดได้ กรุณาลองใหม่อีกครั้ง
      </p>
    );
  }
  const stories = data ?? [];
  if (stories.length === 0) {
    return (
      <p className="rounded-md border border-border p-4 text-sm text-muted-foreground">
        ไม่พบการเปลี่ยนแปลงที่มีนัยสำคัญในรอบล่าสุด
      </p>
    );
  }

  const matched = filterBySectors(stories, chosen);
  const overriding = chosen.length > 0 && showAll;
  const scoped = overriding ? stories : matched;

  // ชิปมาจากด้านที่มีข่าวจริงในรายการ เรียงตามจำนวนเรื่อง
  const counts = new Map<string, number>();
  for (const s of scoped) if (s.sectorSlug) counts.set(s.sectorSlug, (counts.get(s.sectorSlug) ?? 0) + 1);
  const chipSlugs = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([slug]) => slug);
  const activeChip = chip && counts.has(chip) ? chip : null;

  const shown = activeChip ? scoped.filter((s) => s.sectorSlug === activeChip) : scoped;
  const lead = shown.find((s) => s.kind === "lead") ?? shown[0];
  const rest = shown.filter((s) => s !== lead);

  return (
    <div className="space-y-4">
      {chosen.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground"
          aria-live="polite"
        >
          {overriding ? (
            <span className="rounded-sm bg-amber-bg px-1.5 py-0.5 text-amber">
              กำลังแสดงทุกเรื่อง ({stories.length}) ชั่วคราว — ไม่ได้เปลี่ยนมุมมองที่บันทึกไว้
            </span>
          ) : (
            <span>
              ตามมุมมองของคุณ: ตรง {matched.length} จาก {stories.length} เรื่อง
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAll(!overriding)}
            className="min-h-9 font-semibold text-teal underline underline-offset-2"
          >
            {overriding ? "กลับไปตามมุมมอง" : "ดูทุกเรื่อง"}
          </button>
        </div>
      )}

      {chipSlugs.length > 1 && (
        <div role="group" aria-label="กรองตามด้าน" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[null, ...chipSlugs].map((slug) => {
            const active = activeChip === slug;
            return (
              <button
                key={slug ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setChip(slug)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm ${
                  active
                    ? "border-primary bg-primary font-semibold text-primary-foreground"
                    : "border-border bg-card font-medium text-foreground hover:border-teal"
                }`}
              >
                {slug && <SectorDot slug={slug} className={active ? "ring-2 ring-primary-foreground" : ""} />}
                {slug ? `${sectorLabel(slug)} (${counts.get(slug)})` : `ทั้งหมด (${scoped.length})`}
              </button>
            );
          })}
        </div>
      )}

      {!lead ? (
        <div className="rounded-md border border-border p-4 text-sm text-muted-foreground">
          <p>ยังไม่มีข่าวล่าสุดที่ตรงกับมุมมองของคุณ</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => setShowAll(true)}>
            ดูทุกข่าวล่าสุด (ชั่วคราว ไม่บันทึก)
          </Button>
        </div>
      ) : (
        <>
          <LeadStory story={lead} />
          {rest.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-foreground">ข่าวอื่น ๆ ({rest.length})</h3>
                <DensityToggle />
              </div>
              <ul className="surface-panel overflow-hidden p-0">
                {rest.map((s) => (
                  <StoryRow key={s.id} story={s} />
                ))}
              </ul>
            </div>
          )}
          <Link
            to="/app/archive"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-teal underline underline-offset-2"
          >
            ดูข่าวทั้งหมดในคลัง
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </>
      )}
    </div>
  );
}
