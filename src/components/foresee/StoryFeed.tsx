import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { sectorLabel } from "@/components/foresee/AppliedScopeSummary";
import { MAX_PREFERRED_SECTORS } from "@/lib/preferences";
import { useDemoTier } from "@/lib/demo-tier";
import { fetchFrontPage, type StoryCard } from "@/lib/stories";
import { tiers } from "@/lib/foresee-data";


function tierName(id: string) {
  return tiers.find((t) => t.id === id)?.name ?? id;
}

function formatAsOf(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

function StoryItem({ story, lead }: { story: StoryCard; lead?: boolean }) {
  const { hasAccess } = useDemoTier();
  const allowed = hasAccess(story.minTier);

  return (
    <article className={lead ? "section-tint p-6 lg:col-span-2" : "surface-panel p-5"}>
      <div className="flex flex-wrap items-center gap-2">
        {lead && (
          <Badge className="bg-primary text-primary-foreground">เรื่องเด่นประจำฉบับ</Badge>
        )}
        <StatusPill status={story.statusLevel as never} />
        <Badge variant="outline">รอบ {story.slot} น.</Badge>
        <DataOriginBadge isDemo={story.isDemo} />
        {!allowed && (
          <Badge className="bg-amber-bg text-amber">
            <Lock className="mr-1 h-3 w-3" aria-hidden />
            เฉพาะ{tierName(story.minTier)}
          </Badge>
        )}
      </div>

      <h3 className={`mt-3 font-bold leading-snug text-foreground ${lead ? "text-2xl lg:text-3xl" : "text-lg"}`}>
        {story.headline}
      </h3>
      {story.dek && (
        <p className={`mt-2 leading-relaxed text-muted-foreground ${lead ? "text-base" : "text-sm"}`}>{story.dek}</p>
      )}


      {story.keyFigure && (
        <div className="mt-4 rounded-md border border-border p-3">
          <p className="text-2xl font-bold text-primary">{story.keyFigure}</p>
          <p className="text-xs text-muted-foreground">{story.keyFigureLabel}</p>
          {story.trend && <p className="mt-1 text-sm text-foreground">{story.trend}</p>}
        </div>
      )}

      {story.impactTeaser && (
        <p className="mt-3 text-sm text-foreground">
          <span className="font-semibold">ผู้ได้รับผล: </span>
          {story.impactTeaser}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>ข้อมูล ณ {formatAsOf(story.asOf)}</span>
        <Button asChild size="sm" variant={lead ? "default" : "outline"} className="ml-auto">
          <Link to="/app/reports/$reportId" params={{ reportId: story.id }}>
            {allowed ? "อ่านเรื่องเต็ม" : "ดูรายละเอียดสิทธิ์"}
            <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
          </Link>
        </Button>
      </div>
    </article>
  );
}

/**
 * เก็บสถานะ “ดูทุกเรื่องชั่วคราว” ไว้นอกวงจร render (เฉพาะหน้าจอนี้ ไม่บันทึกลงฐานข้อมูลหรือ localStorage)
 * เพื่อไม่ให้ถูกล้างเมื่อคอมโพเนนต์ถูก remount หรือ query รีเฟรชโดยที่โดเมนที่ใช้จริงไม่ได้เปลี่ยน
 */
const overrideState: { key: string | null; on: boolean } = { key: null, on: false };

export function StoryFeed() {
  const { data, isLoading, error } = useQuery({ queryKey: ["front-page"], queryFn: fetchFrontPage });
  const { data: prefs } = usePreferences();
  const resolvedPrefs = prefs !== undefined;
  const chosen = (prefs?.preferredSectors ?? []).slice(0, MAX_PREFERRED_SECTORS);
  const appliedKey = chosen.join("|");

  const [showAll, setShowAll] = useState(() => overrideState.key === appliedKey && overrideState.on);

  // รีเซ็ตเฉพาะเมื่อชุดโดเมนที่ “ใช้แล้ว” เปลี่ยนจริง ไม่ใช่เพราะ rerender/refetch/remount
  useEffect(() => {
    if (!resolvedPrefs) return;
    if (overrideState.key !== appliedKey) {
      overrideState.key = appliedKey;
      overrideState.on = false;
      setShowAll(false);
    } else if (overrideState.on !== showAll) {
      setShowAll(overrideState.on);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedPrefs, appliedKey]);

  const enableOverride = (on: boolean) => {
    overrideState.key = appliedKey;
    overrideState.on = on;
    setShowAll(on);
  };

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">กำลังโหลดฉบับล่าสุด…</p>;
  }
  if (error) {
    return (
      <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
        ไม่สามารถโหลดฉบับล่าสุดได้ กรุณาลองใหม่อีกครั้ง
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

  const scoped =
    chosen.length > 0 ? stories.filter((s) => s.sectorSlug && chosen.includes(s.sectorSlug)) : stories;
  const overriding = chosen.length > 0 && showAll;
  const shown = overriding ? stories : scoped;

  return (
    <div className="space-y-3">
      {chosen.length === 0 ? (
        <p className="text-xs font-semibold text-muted-foreground">
          ยังไม่ได้จำกัดด้วยโดเมน — แสดงทุกเรื่องของฉบับล่าสุด ({stories.length} เรื่อง)
        </p>
      ) : (
        <p className="text-xs font-semibold text-muted-foreground" aria-live="polite">
          กำลังแสดงฉบับล่าสุดตาม {chosen.length} โดเมนที่เลือก: {chosen.map(sectorLabel).join(" · ")} ·
          ตรงกับโดเมนที่เลือก {scoped.length} จาก {stories.length} เรื่อง
          {overriding && (
            <span className="ml-1 rounded-sm bg-amber-bg px-1.5 py-0.5 text-amber">
              กำลังแสดงทุกเรื่องของฉบับล่าสุดชั่วคราว ({stories.length} เรื่อง) — เฉพาะหน้าจอนี้ ไม่ได้เปลี่ยนการตั้งค่าที่บันทึกไว้
            </span>
          )}
        </p>
      )}

      {overriding && (
        <Button size="sm" variant="outline" onClick={() => enableOverride(false)}>
          กลับไปใช้โดเมนที่เลือก
        </Button>
      )}

      {shown.length === 0 ? (
        <div className="rounded-md border border-border p-4 text-sm text-muted-foreground">
          <p>ฉบับล่าสุดยังไม่มีเรื่องที่ตรงกับโดเมนที่เลือก</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => enableOverride(true)}>
            ดูทุกเรื่องของฉบับนี้ (เฉพาะหน้าจอนี้ ไม่บันทึก)
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          {shown.map((s) => (
            <StoryItem key={s.id} story={s} lead={s.kind === "lead"} />
          ))}
        </div>
      )}
    </div>
  );
}


