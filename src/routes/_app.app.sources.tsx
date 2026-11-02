import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SuggestInput } from "@/components/foresee/SuggestInput";
import { ChevronDown, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
import { SourceRegisterVisuals } from "@/components/foresee/VerifiedVisualSections";
import { fetchSources, type SourceRecordRow } from "@/lib/stories";
import { reliabilityLabel, sourceTypeLabel } from "@/lib/source-labels";

const title = "แหล่งข้อมูล — iForesee KORAT";
const description =
  "ทะเบียนแหล่งข้อมูล เจ้าของข้อมูล ประเภท วันที่เผยแพร่/ดึงข้อมูล/ตรวจสอบ ความน่าเชื่อถือ และสถานะปฐมภูมิของ iForesee KORAT";

export const Route = createFileRoute("/_app/app/sources")({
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
  component: SourcesPage,
});

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });
}

/** ป้ายความสดใหม่ของ “การตรวจลิงก์ในทะเบียน” คำนวณจาก last_verified_at เท่านั้น */
function FreshnessBadge({ lastVerifiedAt }: { lastVerifiedAt?: string | null | undefined }) {
  if (!lastVerifiedAt) {
    return <Badge variant="outline">ยังไม่บันทึกการตรวจลิงก์</Badge>;
  }
  const days = Math.floor((Date.now() - new Date(lastVerifiedAt).getTime()) / 86_400_000);
  if (days <= 2) {
    return (
      <span className="inline-flex items-center rounded-sm border border-success/30 bg-success-bg px-2 py-0.5 text-[11px] font-semibold text-success">
        ตรวจลิงก์ล่าสุด
      </span>
    );
  }
  if (days <= 7) {
    return (
      <span className="inline-flex items-center rounded-sm border border-amber/30 bg-amber-bg px-2 py-0.5 text-[11px] font-semibold text-amber">
        ควรตรวจซ้ำก่อนตัดสินใจ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-sm border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
      ข้อมูลทะเบียนเก่า—ดูวันที่ต้นทาง
    </span>
  );
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function SourceItem({ s }: { s: SourceRecordRow }) {
  const meta = [
    s.isPrimary ? "ปฐมภูมิ" : "ทุติยภูมิ",
    s.publishedAt ? `เผยแพร่ ${formatDate(s.publishedAt)}` : null,
    `ดึงข้อมูล ${formatDate(s.retrievedAt)}`,
  ].filter(Boolean);
  return (
    <li className="border-b border-border px-4 py-4 last:border-b-0 sm:px-5">
      <h2 className="text-base font-bold leading-snug text-foreground">{s.name}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{s.owner ?? "ไม่ระบุเจ้าของข้อมูล"}</p>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {meta.join(" · ")}
        <FreshnessBadge lastVerifiedAt={s.lastVerifiedAt} />
        {s.isDemo !== false && <DataOriginBadge isDemo />}
      </p>
      {s.url && (
        <a
          href={s.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex min-h-9 max-w-full items-center gap-1 text-sm font-semibold text-teal underline underline-offset-2"
        >
          <span className="min-w-0 truncate">เปิดที่ {hostOf(s.url)}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="sr-only">(เปิดในแท็บใหม่)</span>
        </a>
      )}
      {(s.code || s.reliability || s.sourceType || s.accessNote || s.licenceNote) && (
        <details className="group mt-1">
          <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 text-xs font-semibold text-muted-foreground">
            รายละเอียดทะเบียน
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <dl className="mt-1 grid gap-1 break-all text-xs text-muted-foreground">
            {s.code && (
              <div>
                <dt className="inline">รหัส: </dt>
                <dd className="inline font-mono">{s.code}</dd>
              </div>
            )}
            {s.sourceType && (
              <div>
                <dt className="inline">ประเภท: </dt>
                <dd className="inline">{sourceTypeLabel(s.sourceType) ?? s.sourceType}</dd>
              </div>
            )}
            {s.reliability && (
              <div>
                <dt className="inline">ความน่าเชื่อถือ: </dt>
                <dd className="inline">{reliabilityLabel(s.reliability, true) ?? s.reliability}</dd>
              </div>
            )}
            <div>
              <dt className="inline">ตรวจลิงก์ล่าสุด: </dt>
              <dd className="inline">{formatDate(s.lastVerifiedAt)}</dd>
            </div>
            {s.accessNote && (
              <div>
                <dt className="inline">การเข้าถึง: </dt>
                <dd className="inline">{s.accessNote}</dd>
              </div>
            )}
            {s.licenceNote && (
              <div>
                <dt className="inline">สิทธิ์การใช้งาน: </dt>
                <dd className="inline">{s.licenceNote}</dd>
              </div>
            )}
          </dl>
        </details>
      )}
    </li>
  );
}

function SourcesPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["sources"], queryFn: fetchSources });
  const sources = data ?? [];
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "primary" | "secondary">("all");
  const sourceSuggestions = useMemo(
    () => sources.flatMap((s) => [s.name, s.owner, s.code]).filter((v): v is string => Boolean(v)),
    [sources],
  );

  const needle = q.trim().toLowerCase();
  const filtered = sources.filter((s) => {
    if (kind === "primary" && !s.isPrimary) return false;
    if (kind === "secondary" && s.isPrimary) return false;
    if (!needle) return true;
    return [s.code, s.name, s.owner, s.sourceType]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(needle));
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="แหล่งข้อมูล"
        description="ทุกข่าวสืบย้อนไปยังแหล่งต้นทางในรายการนี้ได้ กดเพื่อเปิดดูที่หน่วยงานเจ้าของข้อมูล"
      />

      {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลดทะเบียนแหล่งข้อมูล…</p>}
      {error && (
        <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
          ไม่สามารถโหลดทะเบียนแหล่งข้อมูลได้
        </p>
      )}
      {!isLoading && !error && sources.length === 0 && (
        <p className="rounded-md border border-border p-4 text-sm text-muted-foreground">
          ยังไม่มีระเบียนแหล่งข้อมูลในระบบ
        </p>
      )}

      {!isLoading && !error && sources.length > 0 && (
        <>
          <section className="section-tint grid gap-3 p-4 sm:flex sm:flex-wrap sm:items-end">
            <div className="min-w-0 sm:flex-1">
              <label htmlFor="source-search" className="text-xs font-semibold text-muted-foreground">
                ค้นหา รหัส ชื่อ หรือเจ้าของข้อมูล
              </label>
              <div className="mt-1">
                <SuggestInput
                  id="source-search"
                  value={q}
                  onChange={setQ}
                  suggestions={sourceSuggestions}
                  placeholder="เช่น กรมอุตุนิยมวิทยา"
                  ariaLabel="ค้นหา รหัส ชื่อ หรือเจ้าของข้อมูล"
                />
              </div>
            </div>
            <div>
              <span className="text-xs font-semibold text-muted-foreground">ประเภทแหล่งข้อมูล</span>
              <div className="mt-1 flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: "ทั้งหมด" },
                    { id: "primary", label: "ปฐมภูมิ" },
                    { id: "secondary", label: "ทุติยภูมิ" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={kind === o.id}
                    onClick={() => setKind(o.id)}
                    className={`min-h-11 rounded-md border px-3 text-sm font-semibold ${
                      kind === o.id
                        ? "border-teal bg-teal text-teal-foreground"
                        : "border-border bg-card text-foreground hover:border-teal"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <p aria-live="polite" className="text-xs text-muted-foreground">
              แสดง {filtered.length} จาก {sources.length} แหล่ง
            </p>
          </section>
          <p className="text-xs leading-relaxed text-muted-foreground">
            ป้ายความสดหมายถึงการตรวจลิงก์ในทะเบียนเท่านั้น ข้อมูลปีเก่าไม่ได้แปลว่าข้อมูลผิด
            ดูวันที่เผยแพร่ของต้นทางประกอบเสมอ
          </p>
        </>
      )}

      {filtered.length > 0 && (
        <ul className="surface-panel overflow-hidden p-0">
          {filtered.map((s) => (
            <SourceItem key={s.id ?? s.name} s={s} />
          ))}
        </ul>
      )}

      {!isLoading && !error && sources.length > 0 && (
        <details className="surface-panel group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 sm:px-5">
            <span className="text-base font-bold text-foreground">สรุปทะเบียนแหล่งข้อมูล (สำหรับผู้ตรวจสอบ)</span>
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-4 border-t border-border p-4 sm:p-5">
            <p className="text-sm text-muted-foreground">
              สรุปคุณลักษณะของทะเบียนแหล่งข้อมูลเท่านั้น ไม่ใช่ภาวะเศรษฐกิจหรือสถานการณ์ของจังหวัด
            </p>
            <SourceRegisterVisuals />
          </div>
        </details>
      )}
    </div>
  );
}

