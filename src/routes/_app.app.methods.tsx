import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SuggestInput } from "@/components/foresee/SuggestInput";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AiDisclosureCard } from "@/components/foresee/cards";
import { DetailsDisclosure, PageHeader } from "@/components/foresee/primitives";

import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { MethodMetadataVisuals } from "@/components/foresee/VerifiedVisualSections";
import { fetchMethods, type MethodRecord } from "@/lib/stories";

const title = "วิธีการ แบบจำลอง และการเปิดเผย AI — iForesee KORAT";
const description =
  "Method Cards, Model Cards และการเปิดเผยการใช้ AI พร้อมวิธีทางวิชาการ ชื่ออัลกอริทึม ข้อสมมติ ข้อจำกัด เวอร์ชัน และลิงก์อ้างอิง";

export const Route = createFileRoute("/_app/app/methods")({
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
  component: MethodsPage,
});

function LiveMethodCard({ m }: { m: MethodRecord }) {
  return (
    <article id={m.code} className="surface-panel scroll-mt-24 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="font-mono text-[11px]">
          {m.code}
        </Badge>
        <Badge variant="secondary">เวอร์ชัน {m.version}</Badge>
      </div>
      <h3 className="mt-2 text-base font-bold text-foreground">{m.nameTh}</h3>
      {m.purpose && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{m.purpose}</p>}
      <DetailsDisclosure summary="ดูสูตร สมมติฐาน และข้อจำกัด">
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">วิธีทางวิชาการ</dt>
            <dd className="leading-relaxed text-foreground">{m.academicMethod}</dd>
          </div>
          {m.algorithmName && (
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">ชื่ออัลกอริทึม</dt>
              <dd className="font-mono text-xs text-foreground">{m.algorithmName}</dd>
            </div>
          )}
          {m.assumptions && (
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">ข้อสมมติ</dt>
              <dd className="leading-relaxed text-foreground">{m.assumptions}</dd>
            </div>
          )}
          {m.limitations && (
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">ข้อจำกัด</dt>
              <dd className="leading-relaxed text-foreground">{m.limitations}</dd>
            </div>
          )}
        </dl>
        {m.referenceUrl && (
          <a
            href={m.referenceUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 inline-flex items-center gap-1 text-xs text-teal underline underline-offset-2"
          >
            เอกสารอ้างอิงเชิงวิธี
            <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
        )}
      </DetailsDisclosure>
    </article>
  );
}

function MethodsPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["analysis-methods"], queryFn: fetchMethods });
  const live = data ?? [];
  const [q, setQ] = useState("");

  const methodSuggestions = useMemo(
    () => live.flatMap((m) => [m.nameTh, m.code]).filter((s): s is string => Boolean(s)),
    [live],
  );

  const needle = q.trim().toLowerCase();
  const filtered = live.filter((m) =>
    !needle
      ? true
      : [m.code, m.nameTh, m.algorithmName, m.academicMethod]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle)),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="วิธีการ แบบจำลอง และการเปิดเผย AI"
        description="ทุกการวิเคราะห์ต้องเชื่อมกับ Method Card ที่เปิดเผยข้อสมมติและข้อจำกัด ผลลัพธ์เป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่การรับประกันผล"
      />

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Method Cards ที่ใช้งานจริงในระบบ</h2>
        {live.length > 0 && (
          <div className="section-tint p-4">
            <label htmlFor="method-search" className="text-xs font-semibold text-muted-foreground">
              ค้นหารหัสวิธี ชื่อ หรืออัลกอริทึม
            </label>
            <div className="mt-1">
              <SuggestInput
                id="method-search"
                value={q}
                onChange={setQ}
                suggestions={methodSuggestions}
                placeholder="เช่น MC-SPEAR-01 หรือ spearman"
                ariaLabel="ค้นหารหัสวิธี ชื่อ หรืออัลกอริทึม"
              />
            </div>
            <p aria-live="polite" className="mt-1 text-xs text-muted-foreground">
              แสดง {filtered.length} จาก {live.length} Method Card
            </p>
          </div>
        )}
        {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลด Method Cards…</p>}
        {error && (
          <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลด Method Cards ได้</p>
        )}
        {!isLoading && !error && live.length === 0 && (
          <NoVerifiedData note="ยังไม่มี Method Card ที่เผยแพร่ในระบบ" />
        )}
        {filtered.map((m) => (
          <LiveMethodCard key={m.id} m={m} />
        ))}
      </section>


      {!isLoading && !error && live.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-foreground">สรุปเชิงวิธีวิทยา (ข้อมูลกำกับระบบ)</h2>
          <p className="text-sm text-muted-foreground">
            ภาพด้านล่างเป็นข้อมูลกำกับเชิงวิธีวิทยา ไม่ใช่ผลการวิเคราะห์เศรษฐกิจของจังหวัด
          </p>
          <MethodMetadataVisuals />
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">การเปิดเผยการใช้ AI</h2>
        <AiDisclosureCard />
      </section>
    </div>
  );
}
