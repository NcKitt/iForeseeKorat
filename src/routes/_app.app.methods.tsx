import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SuggestInput } from "@/components/foresee/SuggestInput";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AiDisclosureCard } from "@/components/foresee/cards";
import { DetailsDisclosure, PageHeader } from "@/components/foresee/primitives";

import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { MethodMetadataVisuals } from "@/components/foresee/VerifiedVisualSections";
import { fetchMethods, type MethodRecord } from "@/lib/stories";

const title = "เราทำงานอย่างไร — iForesee KORAT";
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
        title="เราทำงานอย่างไร"
        description="วิธีที่ iForesee สรุปข่าวและวิเคราะห์ข้อมูล รวมถึงการใช้ AI และข้อจำกัด"
      />

      {/* สรุปภาษาคนก่อน รายละเอียดเชิงวิธีอยู่ด้านล่างสำหรับผู้ที่ต้องการตรวจสอบ */}
      <section aria-labelledby="how-short" className="surface-panel p-4 sm:p-5">
        <h2 id="how-short" className="text-base font-bold text-foreground">
          สรุปสั้น ๆ
        </h2>
        <ol className="mt-3 space-y-3 text-sm leading-relaxed text-foreground">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              1
            </span>
            <span>
              ระบบอ่านข่าวและประกาศจากหน่วยงานราชการและแหล่งข้อมูลที่ขึ้นทะเบียนไว้ วันละ 2 รอบ (06:00 และ 16:00 น.)
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              2
            </span>
            <span>
              AI ช่วยสรุปเป็นภาษาง่าย ทุกเรื่องต้องมีลิงก์แหล่งที่มา และผ่านการตรวจตามเกณฑ์ก่อนเผยแพร่
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              3
            </span>
            <span>
              ตัวเลขรายอำเภอคำนวณด้วยสูตรตายตัวจากข้อมูลราชการที่ยืนยันแล้ว ไม่ใช้ AI และไม่เติมค่าที่ไม่มีข้อมูล
            </span>
          </li>
        </ol>
        <p className="mt-3 rounded-md bg-amber-bg px-3 py-2 text-sm font-semibold text-amber">
          ใช้ประกอบการตัดสินใจเท่านั้น ตรวจสอบกับหน่วยงานต้นทางก่อนตัดสินใจเรื่องสำคัญ
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">การเปิดเผยการใช้ AI</h2>
        <AiDisclosureCard />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">วิธีวิเคราะห์ที่ใช้ (Method Cards)</h2>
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
        <details className="surface-panel group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 sm:px-5">
            <span className="text-base font-bold text-foreground">สรุปเชิงวิธีวิทยา (สำหรับผู้ตรวจสอบ)</span>
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-4 border-t border-border p-4 sm:p-5">
            <p className="text-sm text-muted-foreground">
              ข้อมูลกำกับเชิงวิธีวิทยา ไม่ใช่ผลการวิเคราะห์เศรษฐกิจของจังหวัด
            </p>
            <MethodMetadataVisuals />
          </div>
        </details>
      )}
    </div>
  );
}
