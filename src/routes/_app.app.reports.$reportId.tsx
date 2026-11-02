import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Share2 } from "lucide-react";
import {
  DetailsDisclosure,
  PageHeader,
  StatusPill,
  TierGate,
} from "@/components/foresee/primitives";
import { fetchStoriesBySectors, fetchStory, type StoryDetail } from "@/lib/stories";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { ReportEvidenceVisual } from "@/components/foresee/VerifiedVisualSections";
import { DataOriginBadge } from "@/components/foresee/DataStatusPanel";
import { sectorLabel } from "@/components/foresee/AppliedScopeSummary";
import { reliabilityLabel, sourceTypeLabel } from "@/lib/source-labels";
import { SectorTag } from "@/components/foresee/SectorTag";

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

/** แถบบนของหน้าอ่าน: กลับไปหน้าที่มา (หรือหน้าภาพรวมถ้าเปิดลิงก์ตรง) + แชร์ลิงก์ */
function ReaderToolbar({ title }: { title?: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const back = () => {
    if (router.history.canGoBack()) router.history.back();
    else router.navigate({ to: "/app" });
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share(title ? { title, url } : { url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ผู้ใช้กดยกเลิกการแชร์ หรือเบราว์เซอร์ไม่อนุญาตคลิปบอร์ด — ไม่ต้องแจ้งอะไร
    }
  };

  return (
    <div className="-mt-4 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={back}
        className="inline-flex min-h-11 items-center gap-1 rounded-md pr-3 text-sm font-semibold text-foreground hover:text-teal"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden />
        กลับ
      </button>
      <button
        type="button"
        onClick={share}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-sm font-semibold text-foreground hover:border-teal"
      >
        <Share2 className="h-4 w-4" aria-hidden />
        <span aria-live="polite">{copied ? "คัดลอกลิงก์แล้ว" : "แชร์"}</span>
      </button>
    </div>
  );
}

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
  const checklist = data.checklist && data.checklist.length > 0 ? data.checklist : null;
  const nextSteps = data.nextSteps && data.nextSteps.length > 0 ? data.nextSteps : null;
  const corrections = data.corrections ?? [];
  const latestCorrection = corrections[0];

  return (
    <div className="space-y-6">
      <ReaderToolbar title={data.headline} />

      {/* บรรทัดเดียวก่อนพาดหัว: สถานะ (เฉพาะที่ต้องระวัง) · ด้าน · เวลา · เวลาอ่าน — รายละเอียดอื่นย้ายไป “ความโปร่งใส” */}
      <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        {(data.statusLevel === "watch" || data.statusLevel === "urgent") && (
          <StatusPill status={data.statusLevel} />
        )}
        {data.sectorSlug && (
          <Link to="/app/sectors/$slug" params={{ slug: data.sectorSlug }} className="hover:underline">
            <SectorTag slug={data.sectorSlug} className="text-sm" />
          </Link>
        )}
        <span>
          {new Date(data.asOf).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" })}
        </span>
        {data.readMinutes && (
          <>
            <span aria-hidden>·</span>
            <span>อ่าน {data.readMinutes} นาที</span>
          </>
        )}
        {data.isDemo !== false && <DataOriginBadge isDemo={data.isDemo} />}
      </div>

      <PageHeader title={data.headline} description={data.dek ?? ""} />
      </div>

      {/* เรื่องที่ถูกแก้หลังเผยแพร่ต้องบอกผู้อ่านเสมอ ไม่เขียนทับเงียบ ๆ */}
      {latestCorrection && (
        <p className="rounded-md border border-amber/40 bg-amber-bg px-3 py-2 text-sm leading-relaxed text-amber">
          <span className="font-semibold">
            แก้ไขแล้ว{" "}
            {new Date(latestCorrection.createdAt).toLocaleString("th-TH", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </span>
          {" — "}
          {latestCorrection.reason}
          {corrections.length > 1 && ` (แก้ไขทั้งหมด ${corrections.length} ครั้ง)`}
        </p>
      )}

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
          <article className="surface-panel space-y-6 p-5 sm:p-6">
            <section>
              <h2 className="text-lg font-bold text-foreground">เกิดอะไรขึ้น</h2>
              <p className="mt-2 text-base leading-relaxed text-foreground">{data.whatChanged}</p>
            </section>
            {/* มีรายการแบบโครงสร้างจาก Codex → แสดงเป็นเช็กลิสต์ และพับย่อหน้าหลักฐานเดิมไว้; ไม่มี → ย่อหน้าเดิม */}
            {checklist ? (
              <section>
                <h2 className="text-lg font-bold text-foreground">{data.checklistTitle || "ประเด็นสำคัญ"}</h2>
                <ol className="mt-3 space-y-2">
                  {checklist.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-md border border-border bg-background p-3">
                      <span
                        aria-hidden
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal/10 text-sm font-bold text-teal"
                      >
                        {i + 1}
                      </span>
                      <span className="text-base leading-relaxed text-foreground">{item}</span>
                    </li>
                  ))}
                </ol>
                {data.evidence && (
                  <div className="mt-3">
                    <DetailsDisclosure summary="หลักฐานและรายละเอียดเพิ่มเติม">
                      <p className="text-base leading-relaxed text-foreground">{data.evidence}</p>
                    </DetailsDisclosure>
                  </div>
                )}
              </section>
            ) : (
              data.evidence && (
                <section>
                  <h2 className="text-lg font-bold text-foreground">หลักฐานและรายละเอียด</h2>
                  <p className="mt-2 text-base leading-relaxed text-foreground">{data.evidence}</p>
                </section>
              )
            )}
            {data.affected && (
              <section>
                <h2 className="text-lg font-bold text-foreground">ใครได้รับผล</h2>
                <p className="mt-2 text-base leading-relaxed text-foreground">{data.affected}</p>
              </section>
            )}
            {(nextSteps || data.next) && (
              <section className="rounded-md bg-primary p-4 text-primary-foreground">
                <h2 className="text-lg font-bold">ทำอะไรต่อ</h2>
                {nextSteps ? (
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-base leading-relaxed">
                    {nextSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-base leading-relaxed">{data.next}</p>
                )}
              </section>
            )}
            {data.uncertainty && (
              <DetailsDisclosure summary="สิ่งที่ยังไม่แน่ชัด">
                <p className="text-base leading-relaxed text-foreground">{data.uncertainty}</p>
                {data.methodNote && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{data.methodNote}</p>
                )}
              </DetailsDisclosure>
            )}
            {!data.uncertainty && data.methodNote && (
              <p className="text-xs leading-relaxed text-muted-foreground">{data.methodNote}</p>
            )}
          </article>
        )}
      </TierGate>

      <SourceList sources={data.sources} />

      <RelatedStories storyId={data.id} sectorSlug={data.sectorSlug} />

      <ReportEvidenceVisual reportId={id} />

      {/* รายละเอียดการจัดทำสำหรับผู้ตรวจสอบ — พับไว้ ไม่ให้ขวางผู้อ่านทั่วไป */}
      {(data.method ||
        data.engineProvider ||
        data.confidenceNote ||
        data.validationStatus ||
        data.retrievedAt ||
        data.claimType) && (
        <details className="surface-panel group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-5 font-semibold text-foreground">
            ความโปร่งใสของการจัดทำ (สำหรับผู้ตรวจสอบ)
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <dl className="grid gap-3 border-t border-border px-5 py-4 text-sm sm:grid-cols-2">
            {data.claimType && (
              <div>
                <dt className="text-xs font-semibold text-muted-foreground">ประเภทข้อความ</dt>
                <dd className="text-foreground">{claimTypeLabel[data.claimType] ?? data.claimType}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">รอบฉบับ</dt>
              <dd className="text-foreground">
                รอบ {data.slot} น.{data.version ? ` · ฉบับแก้ไขที่ ${data.version}` : ""}
                {data.wordCount ? ` · ${data.wordCount} คำ` : ""}
              </dd>
            </div>
            {data.method && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-muted-foreground">วิธีวิเคราะห์ที่ใช้</dt>
                <dd className="text-foreground">
                  {data.method.nameTh} · {data.method.academicMethod} (เวอร์ชัน {data.method.version})
                  <Link
                    to="/app/methods"
                    hash={data.method.code}
                    className="ml-2 text-xs text-teal underline underline-offset-2"
                  >
                    ดูวิธีวิเคราะห์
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
        </details>
      )}
    </div>
  );
}

const thDate = (iso: string) => new Date(iso).toLocaleDateString("th-TH", { dateStyle: "medium" });
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * แหล่งที่มาเป็นการ์ดกดเปิดได้ — ชื่อ เจ้าของ ปฐมภูมิ/ทุติยภูมิ ความน่าเชื่อถือ ประเภท
 * วันที่เผยแพร่/ดึงข้อมูล และโดเมนปลายทาง (รายละเอียดชุดนี้มีในเวอร์ชันเก่า นำกลับมาตาม feedback ทีม)
 */
function SourceList({ sources }: { sources: StoryDetail["sources"] }) {
  return (
    <section aria-labelledby="sources-heading" className="space-y-2">
      <h2 id="sources-heading" className="text-sm font-bold text-muted-foreground">
        แหล่งที่มา
      </h2>
      {sources.length === 0 ? (
        <p className="text-sm text-muted-foreground">ยังไม่มีรายการแหล่งข้อมูลที่ยืนยันแล้วสำหรับเรื่องนี้</p>
      ) : (
        <ul className="space-y-2">
          {sources.map((s) => {
            const type = sourceTypeLabel(s.sourceType);
            const reliability = reliabilityLabel(s.reliability);
            const who = [s.owner, s.isPrimary ? "ปฐมภูมิ" : "ทุติยภูมิ", type]
              .filter(Boolean)
              .join(" · ");
            const when = [
              s.publishedAt ? `เผยแพร่ ${thDate(s.publishedAt)}` : null,
              s.retrievedAt ? `ดึงข้อมูล ${thDate(s.retrievedAt)}` : null,
              s.url ? hostOf(s.url) : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug text-foreground">{s.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span>{who}</span>
                    {reliability && (
                      <span className="rounded-full bg-success-bg px-2 py-0.5 font-semibold text-success">
                        ความน่าเชื่อถือ{reliability}
                      </span>
                    )}
                  </span>
                  {when && <span className="mt-0.5 block break-all text-xs text-muted-foreground">{when}</span>}
                </span>
                {s.url && <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />}
              </>
            );
            return (
              <li key={s.id ?? s.name}>
                {s.url ? (
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="surface-panel flex items-start gap-3 p-4 hover:border-teal"
                  >
                    {body}
                    <span className="sr-only">(เปิดในแท็บใหม่)</span>
                  </a>
                ) : (
                  <div className="surface-panel flex items-start gap-3 p-4">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">
        สรุปโดย iForesee จากแหล่งข้างต้น ตรวจสอบรายละเอียดกับหน่วยงานก่อนตัดสินใจ ·{" "}
        <Link to="/app/sources" className="text-teal underline underline-offset-2">
          ทะเบียนแหล่งข้อมูลทั้งหมด
        </Link>
      </p>
    </section>
  );
}

/** เรื่องล่าสุดในด้านเดียวกัน (ไม่รวมเรื่องนี้) สูงสุด 3 เรื่อง */
function RelatedStories({ storyId, sectorSlug }: { storyId: string; sectorSlug: string | null }) {
  const { data } = useQuery({
    queryKey: ["related-stories", sectorSlug],
    queryFn: () => fetchStoriesBySectors(sectorSlug ? [sectorSlug] : []),
    enabled: Boolean(sectorSlug),
  });
  const items = (data ?? []).filter((s) => s.id !== storyId).slice(0, 3);
  if (!sectorSlug || items.length === 0) return null;
  return (
    <section aria-labelledby="related-heading" className="space-y-2">
      <h2 id="related-heading" className="text-lg font-bold text-foreground">
        เรื่องอื่นในด้าน{sectorLabel(sectorSlug)}
      </h2>
      <ul className="surface-panel overflow-hidden">
        {items.map((s) => (
          <li key={s.id} className="border-b border-border last:border-b-0">
            <Link
              to="/app/reports/$reportId"
              params={{ reportId: s.id }}
              className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-muted/50"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted-foreground">
                  {new Date(s.asOf).toLocaleDateString("th-TH", { dateStyle: "medium" })}
                </span>
                <span className="mt-0.5 block font-semibold leading-snug text-foreground">{s.headline}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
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
