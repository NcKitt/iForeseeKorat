import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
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

export function StoryFeed() {
  const { data, isLoading, error } = useQuery({ queryKey: ["front-page"], queryFn: fetchFrontPage });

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

  return (
    <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      {stories.map((s) => (
        <StoryItem key={s.id} story={s} lead={s.kind === "lead"} />
      ))}
    </div>
  );
}
