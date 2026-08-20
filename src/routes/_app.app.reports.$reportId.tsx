import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  DisclaimerBlock,
  IntervalNote,
  PageHeader,
  StatusPill,
  TierGate,
} from "@/components/foresee/primitives";
import { fetchStory } from "@/lib/stories";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { ReportEvidenceVisual } from "@/components/foresee/VerifiedVisualSections";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_app/app/reports/$reportId")({
  head: () => {
    const title = "เรื่องเต็ม — iForesee KORAT";
    const description =
      "อ่านเรื่องเต็มพร้อมหลักฐาน แหล่งข้อมูล วิธีวิเคราะห์ และความไม่แน่นอน ในระบบ iForesee KORAT";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: ReportPage,
});

const claimTypeLabel: Record<string, string> = {
  fact: "ข้อเท็จจริงที่ยืนยันแล้ว",
  calculation: "ค่าที่คำนวณ",
  signal: "สัญญาณเบื้องต้น",
  estimate: "ค่าประมาณ/ฉากทัศน์",
  inference: "การอนุมาน",
  recommendation: "ข้อเสนอแนะจาก AI",
};

function StoryDetailView({ id }: { id: string }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["story", id],
    queryFn: () => fetchStory(id),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">กำลังโหลดเรื่องเต็ม…</p>;
  if (error)
    return (
      <p className="rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">ไม่สามารถโหลดเรื่องนี้ได้</p>
    );
  if (!data)
    return (
      <div className="space-y-3">
        <PageHeader title="ไม่พบเรื่องที่ระบุ" description="เรื่องนี้อาจถูกถอน หรือยังไม่มีฉบับที่เผยแพร่และตรวจสอบแล้ว" />
        <Link to="/app" className="text-sm text-teal underline underline-offset-2">
          กลับหน้าหลัก
        </Link>
      </div>
    );

  const gated = !data.whatChanged;

  return (
    <div className="space-y-6">
      <PageHeader title={data.headline} description={data.dek ?? ""}>
        <DataOriginBadge isDemo={data.isDemo} />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <StatusPill status={data.statusLevel as never} />
        <Badge variant="outline">รอบ {data.slot} น.</Badge>
        <span>ข้อมูล ณ {new Date(data.asOf).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}</span>
        {data.version && <Badge variant="secondary">ฉบับที่ {data.version}</Badge>}
        {data.claimType && <Badge variant="outline">{claimTypeLabel[data.claimType] ?? data.claimType}</Badge>}
        {data.wordCount && <span>{data.wordCount} คำ · อ่าน {data.readMinutes ?? 1} นาที</span>}
      </div>

      {data.keyFigure && (
        <div className="surface-panel p-5">
          <p className="text-3xl font-bold text-primary">{data.keyFigure}</p>
          <p className="text-xs text-muted-foreground">{data.keyFigureLabel}</p>
          {data.trend && <p className="mt-1 text-sm text-foreground">{data.trend}</p>}
        </div>
      )}

      <TierGate minTier={data.minTier} title="เนื้อหาเรื่องเต็มสำหรับสมาชิกระดับ">
        {gated ? (
          <p className="text-sm text-muted-foreground">
            เนื้อหาฉบับเต็มของเรื่องนี้ยังไม่พร้อมเผยแพร่ในขณะนี้
          </p>
        ) : (
          <article className="surface-panel space-y-5 p-5">
            <section>
              <h2 className="font-semibold text-foreground">เกิดอะไรขึ้น</h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">{data.whatChanged}</p>
            </section>
            <section>
              <h2 className="font-semibold text-foreground">หลักฐานและการเปรียบเทียบ</h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">{data.evidence}</p>
            </section>
            <section>
              <h2 className="font-semibold text-foreground">ใครได้รับผลกระทบ</h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">{data.affected}</p>
            </section>
            <section>
              <h2 className="font-semibold text-foreground">สิ่งที่จะเกิดขึ้นต่อไป</h2>
              <p className="mt-2 text-sm leading-relaxed text-foreground">{data.next}</p>
            </section>
            {data.uncertainty && <IntervalNote text={data.uncertainty} />}
            {data.methodNote && (
              <p className="text-xs leading-relaxed text-muted-foreground">{data.methodNote}</p>
            )}
          </article>
        )}
      </TierGate>

      <ReportEvidenceVisual reportId={id} />

      {(data.method ||
        data.engineProvider ||
        data.confidenceNote ||
        data.validationStatus ||
        data.retrievedAt) && (
        <section className="surface-panel p-5">
          <h2 className="font-semibold text-foreground">ความโปร่งใสของการจัดทำ</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {data.method && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-muted-foreground">วิธีการวิเคราะห์ (Method Card)</dt>
                <dd className="text-foreground">
                  {data.method.nameTh} · {data.method.academicMethod} (เวอร์ชัน {data.method.version})
                  <Link
                    to="/app/methods"
                    hash={data.method.code}
                    className="ml-2 text-xs text-teal underline underline-offset-2"
                  >
                    ดู Method Card
                  </Link>
                </dd>
              </div>
            )}
            {data.method?.limitations && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-muted-foreground">ข้อจำกัดของวิธีการ</dt>
                <dd className="leading-relaxed text-foreground">{data.method.limitations}</dd>
              </div>
            )}
            {(data.engineProvider || data.engineModel) && (
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">เครื่องมือ/แบบจำลองที่ใช้</dt>
                <dd className="text-foreground">
                  {[data.engineProvider, data.engineModel].filter(Boolean).join(" · ")}
                </dd>
              </div>
            )}
            {(data.promptVersion || data.schemaVersion) && (
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">เวอร์ชันคำสั่ง / สคีมา</dt>
                <dd className="font-mono text-xs text-foreground">
                  {[data.promptVersion, data.schemaVersion].filter(Boolean).join(" / ")}
                </dd>
              </div>
            )}
            {data.validationStatus && (
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">สถานะการตรวจสอบ</dt>
                <dd className="text-foreground">{data.validationStatus}</dd>
              </div>
            )}
            {data.retrievedAt && (
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">เวลาที่ดึงข้อมูลต้นทาง</dt>
                <dd className="text-foreground">
                  {new Date(data.retrievedAt).toLocaleString("th-TH", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Bangkok",
                  })}
                </dd>
              </div>
            )}
            {data.publishedAt && (
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">เวลาที่เผยแพร่</dt>
                <dd className="text-foreground">
                  {new Date(data.publishedAt).toLocaleString("th-TH", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Bangkok",
                  })}
                </dd>
              </div>
            )}
            {data.confidenceNote && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-muted-foreground">ความเชื่อมั่นและความไม่แน่นอน</dt>
                <dd className="leading-relaxed text-foreground">{data.confidenceNote}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <section className="surface-panel p-5">
        <h2 className="font-semibold text-foreground">แหล่งข้อมูลที่อ้างอิง</h2>
        {data.sources.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            ยังไม่มีรายการแหล่งข้อมูลที่ยืนยันแล้วสำหรับเรื่องนี้
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {data.sources.map((s) => (
              <li key={s.id ?? s.name} className="text-sm">
                <p className="font-medium text-foreground">{s.name}</p>
                <p className="text-xs text-muted-foreground">
                  {[s.owner, s.sourceType, s.isPrimary ? "ปฐมภูมิ" : "ทุติยภูมิ", s.reliability ? `ความน่าเชื่อถือ: ${s.reliability}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {(s.publishedAt || s.retrievedAt) && (
                  <p className="text-xs text-muted-foreground">
                    เผยแพร่ต้นทาง: {s.publishedAt ? new Date(s.publishedAt).toLocaleDateString("th-TH") : "—"} · ดึงข้อมูล:{" "}
                    {s.retrievedAt ? new Date(s.retrievedAt).toLocaleDateString("th-TH") : "—"}
                  </p>
                )}
                {s.url && (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-xs text-teal underline underline-offset-2"
                  >
                    {s.url}
                    <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        <Link to="/app/sources" className="mt-3 inline-block text-xs text-teal underline underline-offset-2">
          ดูทะเบียนแหล่งข้อมูลทั้งหมด
        </Link>
      </section>

      <DisclaimerBlock variant="full" />
    </div>
  );
}

function ReportPage() {
  const { reportId } = Route.useParams();

  if (!UUID_RE.test(reportId)) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="ไม่พบเรื่องที่ระบุ"
          description="ลิงก์นี้ไม่ตรงกับเรื่องจริงที่เผยแพร่ในระบบ"
        />
        <NoVerifiedData note="ระบบแสดงเฉพาะเรื่องที่เผยแพร่แล้วและผ่านเกณฑ์ตรวจสอบของระบบ ในฉบับจริงเท่านั้น" />
        <Link to="/app" className="text-sm text-teal underline underline-offset-2">
          กลับหน้าหลัก
        </Link>
      </div>
    );
  }

  return <StoryDetailView id={reportId} />;
}
