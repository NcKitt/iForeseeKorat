import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/foresee/primitives";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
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
      </div>
      <h2 className="mt-2 text-base font-bold text-foreground">{s.name}</h2>
      <p className="text-sm text-muted-foreground">เจ้าของข้อมูล: {s.owner ?? "—"}</p>
      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">วันที่เผยแพร่ต้นทาง</dt>
          <dd className="font-medium text-foreground">{formatDate(s.publishedAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">วันที่ดึงข้อมูล</dt>
          <dd className="font-medium text-foreground">{formatDate(s.retrievedAt)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">ตรวจสอบล่าสุด</dt>
          <dd className="font-medium text-foreground">{formatDate(s.lastVerifiedAt)}</dd>
        </div>
      </dl>
      {s.accessNote && <p className="mt-3 text-xs text-muted-foreground">การเข้าถึง: {s.accessNote}</p>}
      {s.licenceNote && <p className="mt-1 text-xs text-muted-foreground">สิทธิ์การใช้งาน: {s.licenceNote}</p>}
      {s.url && (
        <a
          href={s.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex items-center gap-1 text-xs text-teal underline underline-offset-2"
        >
          {s.url}
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      )}
    </li>
  );
}

function SourcesPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["sources"], queryFn: fetchSources });
  const sources = data ?? [];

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

      <ul className="space-y-4">
        {sources.map((s) => (
          <SourceItem key={s.id ?? s.name} s={s} />
        ))}
      </ul>
    </div>
  );
}
