import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, FileText, MapPin, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SectorDot } from "@/components/foresee/SectorTag";
import { fetchArchive, type StoryCard } from "@/lib/stories";
import { fetchCalendar, dateRange, type CalendarEvent } from "@/lib/calendar";
import { sectors } from "@/lib/foresee-data";
import { KORAT_DISTRICTS } from "@/lib/preferences";

/** หน้าในเว็บที่ค้นเจอได้ด้วยคำที่คนทั่วไปใช้ */
const PAGES = [
  { to: "/app", label: "ข่าววันนี้", words: "ข่าว หน้าแรก วันนี้ ล่าสุด" },
  { to: "/app/sectors", label: "ด้านทั้งหมด (14 ด้าน)", words: "ด้าน หมวด กลุ่ม" },
  { to: "/app/forecast", label: "อำเภอ — เทียบ 32 อำเภอ", words: "อำเภอ อันดับ เปรียบเทียบ พื้นที่" },
  { to: "/app/archive", label: "คลังข่าวย้อนหลัง", words: "คลัง ย้อนหลัง เก่า" },
  { to: "/app/my-domains", label: "สรุปสำหรับฉัน", words: "สรุป บทบาท ตัวเลข กราฟ สถานะ" },
  { to: "/app/calendar", label: "ปฏิทินล่วงหน้า", words: "ปฏิทิน กำหนดการ วันที่ เหตุการณ์ เทศกาล" },
  { to: "/app/sources", label: "แหล่งข้อมูล", words: "แหล่ง ที่มา อ้างอิง" },
  { to: "/app/methods", label: "เราทำงานอย่างไร", words: "วิธี วิเคราะห์ ai โมเดล" },
] as const;

type PageTo = (typeof PAGES)[number]["to"];

const TRY_WORDS = ["ฝน", "ท่องเที่ยว", "ปากช่อง", "ราคา", "โรงงาน"];

// ภาษาไทยไม่เว้นวรรคระหว่างคำ จึงตัดช่องว่างทิ้งทั้งสองฝั่งก่อนเทียบ
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");

type Hit =
  | { kind: "page"; key: string; to: PageTo; label: string }
  | { kind: "sector"; key: string; slug: string; label: string }
  | { kind: "district"; key: string; name: string }
  | { kind: "story"; key: string; story: StoryCard }
  | { kind: "event"; key: string; ev: CalendarEvent };

function useSearchHits(term: string, enabled: boolean) {
  // โหลดเมื่อเปิดหน้าต่างค้นหาครั้งแรกเท่านั้น
  const { data: archive, isLoading } = useQuery({ queryKey: ["archive"], queryFn: fetchArchive, enabled });
  const { data: cal } = useQuery({ queryKey: ["calendar", 400, ""], queryFn: () => fetchCalendar(400), enabled });

  const stories = useMemo(() => {
    const seen = new Map<string, StoryCard>();
    for (const e of archive ?? []) for (const s of e.stories) if (!seen.has(s.id)) seen.set(s.id, s);
    return [...seen.values()].sort((a, b) => b.asOf.localeCompare(a.asOf));
  }, [archive]);

  return useMemo(() => {
    const t = norm(term);
    if (!t) return { groups: [] as { title: string; hits: Hit[] }[], storyTotal: 0, isLoading };
    const has = (...parts: (string | null | undefined)[]) => norm(parts.filter(Boolean).join(" ")).includes(t);

    const pages: Hit[] = PAGES.filter((p) => has(p.label, p.words)).map((p) => ({
      kind: "page", key: `p-${p.to}`, to: p.to, label: p.label,
    }));
    const secs: Hit[] = sectors
      .filter((s) => has(s.name, s.short))
      .map((s) => ({ kind: "sector", key: `s-${s.slug}`, slug: s.slug, label: s.name }));
    const dists: Hit[] = KORAT_DISTRICTS.filter((d) => d !== "ทั้งจังหวัด" && has(d)).map((d) => ({
      kind: "district", key: `d-${d}`, name: d,
    }));
    const storyHits = stories.filter((s) => has(s.headline, s.dek));
    const events: Hit[] = (cal?.events ?? [])
      .filter((e) => has(e.title, e.summary))
      .slice(0, 4)
      .map((e) => ({ kind: "event", key: `e-${e.id}`, ev: e }));

    // ชื่ออำเภอ/ด้านที่ตรงคำค้นมักเป็นสิ่งที่ผู้ใช้ตั้งใจหา จึงขึ้นก่อนข่าว
    const groups = [
      { title: "อำเภอ", hits: dists.slice(0, 4) },
      { title: "ด้าน", hits: secs.slice(0, 4) },
      { title: "ข่าว", hits: storyHits.slice(0, 6).map((s): Hit => ({ kind: "story", key: `r-${s.id}`, story: s })) },
      { title: "ปฏิทิน", hits: events },
      { title: "หน้าในเว็บ", hits: pages },
    ].filter((g) => g.hits.length > 0);
    return { groups, storyTotal: storyHits.length, isLoading };
  }, [term, stories, cal, isLoading]);
}

const shortDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" }) : "";

/** ปุ่มค้นหาที่หัวเว็บ + หน้าต่างค้นหาข่าว ด้าน อำเภอ ปฏิทิน และหน้าในเว็บ (กด / หรือ Ctrl+K ได้) */
export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { groups, storyTotal, isLoading } = useSearchHits(term, open);
  const first = groups[0]?.hits[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (hit: Hit) => {
    setOpen(false);
    setTerm("");
    switch (hit.kind) {
      case "page":
        return navigate({ to: hit.to });
      case "sector":
        return navigate({ to: "/app/sectors/$slug", params: { slug: hit.slug } });
      case "district":
        return navigate({ to: "/app/forecast", search: { district: hit.name } });
      case "story":
        return navigate({ to: "/app/reports/$reportId", params: { reportId: hit.story.id } });
      case "event":
        return navigate({ to: "/app/calendar" });
    }
  };

  const seeAll = () => {
    setOpen(false);
    const q = term.trim();
    setTerm("");
    navigate({ to: "/app/archive", search: { q } });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md bg-primary-foreground/10 px-3 text-sm text-primary-foreground/80 ring-1 ring-primary-foreground/20 hover:bg-primary-foreground/15 sm:max-w-md"
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <span className="truncate">ค้นหา<span className="hidden sm:inline">ข่าว ด้าน อำเภอ</span></span>
        <kbd className="ml-auto hidden rounded border border-primary-foreground/30 px-1.5 text-xs lg:inline">Ctrl K</kbd>
      </button>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) setTerm("");
        }}
      >
        <DialogContent
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className="top-0 flex h-dvh max-w-xl translate-y-0 flex-col gap-0 p-0 sm:top-[8vh] sm:h-auto sm:max-h-[80vh] [&>button:last-child]:hidden"
        >
          <DialogTitle className="sr-only">ค้นหา</DialogTitle>
          <DialogDescription className="sr-only">ค้นหาข่าว ด้าน อำเภอ เหตุการณ์ในปฏิทิน และหน้าในเว็บ</DialogDescription>
          <form
            className="flex items-center gap-2 border-b border-border px-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (first) go(first);
            }}
          >
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="พิมพ์คำค้น เช่น ฝน, ปากช่อง, ท่องเที่ยว"
              aria-label="คำค้น"
              enterKeyHint="search"
              className="min-h-14 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden />
              ปิด
            </button>
          </form>

          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3" aria-live="polite">
            {term.trim() === "" ? (
              <div className="px-2">
                <p className="text-xs font-semibold text-muted-foreground">ลองค้นคำเหล่านี้</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TRY_WORDS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setTerm(w)}
                      className="min-h-10 rounded-full border border-border bg-card px-4 text-sm text-foreground hover:border-teal"
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  ค้นได้ทั้งพาดหัวข่าวทุกฉบับ ชื่อด้าน ชื่ออำเภอ และเหตุการณ์ในปฏิทิน
                </p>
              </div>
            ) : groups.length === 0 ? (
              <p className="px-2 text-sm text-muted-foreground">
                {isLoading ? "กำลังค้นหา…" : `ไม่พบ “${term.trim()}” ลองใช้คำที่สั้นลง เช่น ชื่ออำเภอหรือชื่อด้าน`}
              </p>
            ) : (
              <div className="space-y-4">
                {groups.map((g) => (
                  <section key={g.title} aria-label={g.title}>
                    <h3 className="px-2 text-xs font-bold text-muted-foreground">{g.title}</h3>
                    <ul className="mt-1">
                      {g.hits.map((h) => (
                        <li key={h.key}>
                          <button
                            type="button"
                            onClick={() => go(h)}
                            className={`flex min-h-11 w-full items-start gap-2.5 rounded-md px-2 py-2 text-left hover:bg-muted ${
                              h === first ? "bg-muted/60" : ""
                            }`}
                          >
                            <HitRow hit={h} />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {g.title === "ข่าว" && storyTotal > g.hits.length && (
                      <button
                        type="button"
                        onClick={seeAll}
                        className="ml-2 mt-1 min-h-9 text-sm font-semibold text-teal underline underline-offset-2"
                      >
                        ดูข่าวที่ตรงทั้งหมด {storyTotal} เรื่องในคลังข่าว
                      </button>
                    )}
                  </section>
                ))}
              </div>
            )}
          </div>
          <p className="hidden border-t border-border px-4 py-2 text-xs text-muted-foreground sm:block">
            Enter = เปิดรายการแรก · Esc = ปิด
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}

function HitRow({ hit }: { hit: Hit }) {
  switch (hit.kind) {
    case "story":
      return (
        <>
          {hit.story.sectorSlug ? (
            <SectorDot slug={hit.story.sectorSlug} className="mt-1.5 shrink-0" />
          ) : (
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-snug text-foreground">{hit.story.headline}</span>
            <span className="block text-xs text-muted-foreground">{shortDate(hit.story.asOf)}</span>
          </span>
        </>
      );
    case "district":
      return (
        <>
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
          <span className="text-sm text-foreground">
            อ.{hit.name} <span className="text-muted-foreground">— ดูอันดับเทียบ 32 อำเภอ</span>
          </span>
        </>
      );
    case "sector":
      return (
        <>
          <SectorDot slug={hit.slug} className="mt-1.5 shrink-0" />
          <span className="text-sm text-foreground">{hit.label}</span>
        </>
      );
    case "event":
      return (
        <>
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-snug text-foreground">{hit.ev.title}</span>
            <span className="block text-xs text-muted-foreground">{dateRange(hit.ev)}</span>
          </span>
        </>
      );
    case "page":
      return (
        <>
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="text-sm text-foreground">{hit.label}</span>
        </>
      );
  }
}
