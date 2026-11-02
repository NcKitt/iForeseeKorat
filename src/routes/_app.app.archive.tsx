import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { SuggestInput } from "@/components/foresee/SuggestInput";
import { PageHeader } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { PublicationActivityVisual } from "@/components/foresee/VerifiedVisualSections";
import { DensityToggle, StoryRow } from "@/components/foresee/StoryFeed";
import { useScope } from "@/lib/scope";
import { fetchArchive, fetchSectors, type ArchiveEdition } from "@/lib/stories";

const title = "คลังข่าวย้อนหลัง — iForesee KORAT";
const description = "ค้นหาและกรองฉบับจริงที่เผยแพร่แล้วของ iForesee KORAT ตามด้าน รอบเวลา และคำค้น";

export const Route = createFileRoute("/_app/app/archive")({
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
  // ?q= มาจาก “ดูข่าวที่ตรงทั้งหมด” ในช่องค้นหาที่หัวเว็บ
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  component: ArchivePage,
});

function thaiDate(date: string) {
  const d = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("th-TH", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
}

const SLOTS = [
  { id: "all", label: "ทุกรอบ" },
  { id: "06:00", label: "รอบเช้า 06:00" },
  { id: "16:00", label: "รอบบ่าย 16:00" },
];

/** รวมฉบับเช้า–บ่ายของวันเดียวกันเป็นกลุ่มเดียว เรียงใหม่ไปเก่า */
function groupByDate(editions: ArchiveEdition[]) {
  const groups = new Map<string, ArchiveEdition["stories"]>();
  for (const e of [...editions].sort((a, b) =>
    `${b.editionDate} ${b.slot}`.localeCompare(`${a.editionDate} ${a.slot}`),
  )) {
    groups.set(e.editionDate, [...(groups.get(e.editionDate) ?? []), ...e.stories]);
  }
  return [...groups.entries()].map(([date, stories]) => ({ date, stories }));
}

function ArchivePage() {
  const { q: initialQ } = Route.useSearch();
  const [q, setQ] = useState(initialQ ?? "");
  // ค้นใหม่จากหัวเว็บขณะอยู่หน้านี้อยู่แล้ว → อัปเดตช่องค้นหาตาม
  useEffect(() => {
    if (initialQ !== undefined) setQ(initialQ);
  }, [initialQ]);
  const [sector, setSector] = useState("all");
  const [slot, setSlot] = useState("all");

  const { data, isLoading, error } = useQuery({ queryKey: ["archive"], queryFn: fetchArchive });
  const { data: sectors } = useQuery({ queryKey: ["sectors"], queryFn: fetchSectors });
  const { effective, showAll, setShowAll, sectors: scopeSectors } = useScope();
  const effectiveKey = effective.join("|");

  const headlineSuggestions = useMemo(
    () => (data ?? []).flatMap((e) => e.stories.map((s) => s.headline)).filter(Boolean),
    [data],
  );

  const { groups, shownCount, totalCount } = useMemo(() => {
    const term = q.trim();
    const scope = effectiveKey ? effectiveKey.split("|") : [];
    const all = data ?? [];
    const filtered = all
      .filter((e) => slot === "all" || e.slot === slot)
      .map((e) => ({
        ...e,
        stories: e.stories.filter(
          (s) =>
            (sector === "all" || s.sectorSlug === sector) &&
            (scope.length === 0 || (s.sectorSlug && scope.includes(s.sectorSlug))) &&
            (term === "" || `${s.headline} ${s.dek ?? ""}`.includes(term)),
        ),
      }))
      .filter((e) => e.stories.length > 0);
    return {
      groups: groupByDate(filtered),
      shownCount: filtered.reduce((n, e) => n + e.stories.length, 0),
      totalCount: all.reduce((n, e) => n + e.stories.length, 0),
    };
  }, [data, q, sector, slot, effectiveKey]);

  const filtering = q.trim() !== "" || sector !== "all" || slot !== "all";
  const scoped = scopeSectors.length > 0 && !showAll;

  return (
    <div className="space-y-5">
      <PageHeader
        title="คลังข่าวย้อนหลัง"
        description="ค้นหาข่าวทุกฉบับที่เผยแพร่แล้ว ฉบับเก่าเก็บไว้ครบ ไม่มีการเขียนทับ"
      />

      {/* ค้นหาก่อน — ผู้ใช้มาหน้านี้เพื่อหาเรื่องที่เคยอ่าน */}
      <div className="space-y-3">
        <SuggestInput
          id="q"
          value={q}
          onChange={setQ}
          suggestions={headlineSuggestions}
          placeholder="ค้นหาจากพาดหัวหรือความนำ"
          ariaLabel="ค้นหาจากพาดหัวหรือความนำ"
        />
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <label className="sr-only" htmlFor="sector">
            ด้าน
          </label>
          <select
            id="sector"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="h-11 min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-48"
          >
            <option value="all">ทุกด้าน</option>
            {(sectors ?? []).map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="slot">
            รอบเวลา
          </label>
          <select
            id="slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="h-11 min-w-0 rounded-md border border-input bg-background px-3 text-sm text-foreground sm:w-44"
          >
            {SLOTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {data && (
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground"
          aria-live="polite"
        >
          <span>
            พบ {shownCount} จาก {totalCount} เรื่อง
            {scoped && " · ตามมุมมองของคุณ"}
          </span>
          {scopeSectors.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="min-h-9 font-semibold text-teal underline underline-offset-2"
            >
              {showAll ? "กลับไปตามมุมมอง" : "ดูทุกด้าน"}
            </button>
          )}
          {filtering && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setSector("all");
                setSlot("all");
              }}
              className="min-h-9 font-semibold text-teal underline underline-offset-2"
            >
              ล้างตัวกรอง
            </button>
          )}
          <DensityToggle className="ml-auto" />
        </div>
      )}

      {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดคลังข่าว…</p>}
      {error && (
        <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดคลังข่าวได้</p>
      )}

      {!isLoading && !error && groups.length === 0 && (
        <NoVerifiedData note="ไม่พบข่าวที่ตรงกับคำค้นหรือตัวกรองที่เลือก" />
      )}

      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.date} aria-labelledby={`day-${g.date}`}>
            <h2
              id={`day-${g.date}`}
              className="flex items-baseline justify-between gap-2 text-sm font-bold text-foreground"
            >
              {thaiDate(g.date)}
              <span className="text-xs font-normal text-muted-foreground">{g.stories.length} เรื่อง</span>
            </h2>
            <ul className="surface-panel mt-2 overflow-hidden p-0">
              {g.stories.map((s) => (
                <StoryRow key={s.id} story={s} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* สถิติการทำงานของระบบ ไม่ใช่เนื้อหาข่าว จึงพับไว้ท้ายหน้า */}
      <details className="surface-panel group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 sm:px-5">
          <span className="text-base font-bold text-foreground">สถิติการเผยแพร่ (สำหรับผู้ตรวจสอบ)</span>
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="border-t border-border p-4 sm:p-5">
          <PublicationActivityVisual />
        </div>
      </details>
    </div>
  );
}
