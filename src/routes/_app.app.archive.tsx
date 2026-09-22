import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SuggestInput } from "@/components/foresee/SuggestInput";
import { PageHeader } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { PublicationActivityVisual } from "@/components/foresee/VerifiedVisualSections";
import { sectorLabel } from "@/components/foresee/AppliedScopeSummary";
import { useScope } from "@/lib/scope";
import { fetchArchive, fetchSectors } from "@/lib/stories";

const title = "คลังรายงานย้อนหลัง — iForesee KORAT";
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
  component: ArchivePage,
});

function thaiDate(date: string) {
  const d = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
}

function ArchivePage() {
  const [q, setQ] = useState("");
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

  const editions = useMemo(() => {
    const term = q.trim();
    const scope = effectiveKey ? effectiveKey.split("|") : [];
    return (data ?? [])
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
  }, [data, q, sector, slot, effectiveKey]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="คลังรายงานย้อนหลัง"
        description="แสดงเฉพาะฉบับจริงที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบ ทุกฉบับเก็บเป็นเวอร์ชัน ไม่มีการเขียนทับประวัติ"
      />

      <PublicationActivityVisual />

      {scopeSectors.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-teal/40 bg-teal/5 px-3 py-2 text-sm">
          <span className="font-semibold text-foreground">
            {showAll ? "กำลังแสดงทุกด้าน (ข้ามมุมมองชั่วคราว)" : "แสดงตามมุมมองที่เลือก:"}
          </span>
          {!showAll && (
            <span className="text-muted-foreground">{effective.map(sectorLabel).join(" · ")}</span>
          )}
          <Button size="sm" variant="outline" className="ml-auto" onClick={() => setShowAll(!showAll)}>
            {showAll ? "กรองตามมุมมอง" : "ดูทั้งหมด"}
          </Button>
        </div>
      )}

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <div>
          <label htmlFor="q" className="text-xs font-medium text-muted-foreground">
            ค้นหา
          </label>
          <div className="mt-1">
            <SuggestInput
              id="q"
              value={q}
              onChange={setQ}
              suggestions={headlineSuggestions}
              placeholder="ค้นหาจากพาดหัวหรือความนำ"
              ariaLabel="ค้นหาจากพาดหัวหรือความนำ"
            />
          </div>
        </div>
        <div>
          <label htmlFor="sector" className="text-xs font-medium text-muted-foreground">
            ด้าน
          </label>
          <select
            id="sector"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">ทุกด้าน</option>
            {(sectors ?? []).map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="slot" className="text-xs font-medium text-muted-foreground">
            รอบเวลา
          </label>
          <select
            id="slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="all">ทุกรอบ</option>
            {["06:00", "16:00"].map((s) => (
              <option key={s} value={s}>
                {s} น.
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดคลังรายงาน…</p>}
      {error && (
        <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดคลังรายงานได้</p>
      )}

      {!isLoading && !error && editions.length === 0 && (
        <NoVerifiedData note="ยังไม่พบฉบับจริงที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบตามเงื่อนไขที่เลือก" />
      )}

      <div className="space-y-6">
        {editions.map((e) => (
          <section key={e.id}>
            <h2 className="text-base font-bold text-foreground">
              {thaiDate(e.editionDate)} · รอบ {e.slot} น.
            </h2>
            <p className="text-xs text-muted-foreground">{e.name}</p>
            <ul className="mt-3 space-y-3">
              {e.stories.map((s) => (
                <li key={s.id} className="surface-panel p-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">รอบ {s.slot} น.</Badge>
                    <span>
                      ข้อมูล ณ{" "}
                      {new Date(s.asOf).toLocaleString("th-TH", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Bangkok",
                      })}
                    </span>
                  </div>
                  <Link
                    to="/app/reports/$reportId"
                    params={{ reportId: s.id }}
                    className="mt-2 block font-semibold text-foreground underline-offset-2 hover:underline"
                  >
                    {s.headline}
                  </Link>
                  {s.dek && (
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.dek}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
