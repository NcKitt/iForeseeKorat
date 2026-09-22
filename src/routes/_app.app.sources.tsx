import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SuggestInput } from "@/components/foresee/SuggestInput";

import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
import { SourceRegisterVisuals } from "@/components/foresee/VerifiedVisualSections";
import { fetchSources, type SourceRecordRow } from "@/lib/stories";

const title = "ทะเบียนแหล่งข้อมูลและหลักฐาน — iForesee KORAT";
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

function SourceItem({ s }: { s: SourceRecordRow }) {
  return (
    <li className="surface-panel p-5">
      <div className="flex flex-wrap items-center gap-2">
        {s.code && (
          <Badge variant="outline" className="font-mono text-[11px]">
            {s.code}
          </Badge>
        )}
        <Badge variant={s.isPrimary ? "default" : "secondary"}>
          {s.isPrimary ? "ปฐมภูมิ" : "ทุติยภูมิ"}
        </Badge>
        {s.reliability && <Badge variant="outline">ความน่าเชื่อถือ: {s.reliability}</Badge>}
        {s.sourceType && <Badge variant="outline">ประเภท: {s.sourceType}</Badge>}
        <DataOriginBadge isDemo={s.isDemo !== false} />
        <FreshnessBadge lastVerifiedAt={s.lastVerifiedAt} />
      </div>
      <h2 className="mt-2 text-base font-bold text-foreground">{s.name}</h2>
      <p className="text-sm text-muted-foreground">เจ้าของข้อมูล: {s.owner ?? "—"}</p>
      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">วันที่เผยแพร่ต้นทาง</dt>
          <dd className="font-medium text-foreground">
            {s.publishedAt ? formatDate(s.publishedAt) : "แหล่งต้นทางไม่ระบุวันที่เผยแพร่"}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">วันที่ดึงข้อมูล</dt>
          <dd className="font-medium text-foreground">{formatDate(s.retrievedAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">ตรวจสอบลิงก์ล่าสุด</dt>
          <dd className="font-medium text-foreground">{formatDate(s.lastVerifiedAt)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        ป้ายความสดใหม่หมายถึงการตรวจลิงก์ในทะเบียนเท่านั้น ข้อมูลปีเก่าไม่ได้แปลว่าข้อมูลผิด
        โปรดดูวันที่เผยแพร่ของต้นทางประกอบเสมอ
      </p>
      {s.accessNote && <p className="mt-3 text-xs text-muted-foreground">การเข้าถึง: {s.accessNote}</p>}
      {s.licenceNote && <p className="mt-1 text-xs text-muted-foreground">สิทธิ์การใช้งาน: {s.licenceNote}</p>}
      {s.url && (
        <a
          href={s.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex max-w-full items-start gap-1 break-all text-xs text-teal underline underline-offset-2"
        >
          <span className="min-w-0 break-all">{s.url}</span>
          <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />

        </a>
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
        title="ทะเบียนแหล่งข้อมูลและหลักฐาน"
        description="ทุกข้อความสำคัญต้องสืบย้อนกลับไปยังระเบียนแหล่งข้อมูลได้เสมอ ข้อมูลด้านล่างอ่านจากฐานข้อมูลจริงของระบบ"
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
          <section className="section-tint flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-0 flex-1">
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
              แสดง {filtered.length} จาก {sources.length} ระเบียน
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">สรุปทะเบียนแหล่งข้อมูล (ข้อมูลกำกับระบบ)</h2>
            <p className="text-sm text-muted-foreground">
              ภาพด้านล่างสรุปคุณลักษณะของ “ทะเบียนแหล่งข้อมูล” เท่านั้น ไม่ใช่ภาวะเศรษฐกิจหรือสถานการณ์ของจังหวัด
            </p>
            <SourceRegisterVisuals />
          </section>
        </>
      )}

      <ul className="space-y-4">
        {filtered.map((s) => (
          <SourceItem key={s.id ?? s.name} s={s} />
        ))}
      </ul>
    </div>
  );
}

