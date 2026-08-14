import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AiDisclosureCard } from "@/components/foresee/cards";
import { PageHeader } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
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
      <dl className="mt-3 space-y-3 text-sm">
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
        {m.purpose && (
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">วัตถุประสงค์</dt>
            <dd className="leading-relaxed text-foreground">{m.purpose}</dd>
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
    </article>
  );
}

function MethodsPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["analysis-methods"], queryFn: fetchMethods });
  const live = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="วิธีการ แบบจำลอง และการเปิดเผย AI"
        description="ทุกการวิเคราะห์ต้องเชื่อมกับ Method Card ที่เปิดเผยข้อสมมติและข้อจำกัด ผลลัพธ์เป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่การรับประกันผล"
      />

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Method Cards ที่ใช้งานจริงในระบบ</h2>
        {isLoading && <p className="text-sm text-muted-foreground">กำลังโหลด Method Cards…</p>}
        {error && (
          <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลด Method Cards ได้</p>
        )}
        {!isLoading && !error && live.length === 0 && (
          <NoVerifiedData note="ยังไม่มี Method Card ที่เผยแพร่ในระบบ" />
        )}
        {live.map((m) => (
          <LiveMethodCard key={m.id} m={m} />
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">การเปิดเผยการใช้ AI</h2>
        <AiDisclosureCard />
      </section>
    </div>
  );
}
