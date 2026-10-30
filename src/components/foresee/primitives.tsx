import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ExternalLink,
  FileText,
  Info,
  Lock,
  Minus,
  OctagonAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Link } from "@tanstack/react-router";
import { BulletBar, Sparkline } from "@/components/foresee/charts";
import { useDemoTier } from "@/lib/demo-tier";
import {
  DEMO_LABEL,
  FULL_DISCLAIMER,
  SHORT_DISCLAIMER,
  claimKindLabel,
  getClaim,
  latestEdition,
  sourceRecords,
  statusLabel,
  tiers,
  type ClaimKind,
  type InterpretationCardData,
  type StatusLevel,
  type TierId,
} from "@/lib/foresee-data";

/* ---------- DemoBadge ---------- */

export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border border-amber/30 bg-amber-bg px-2 py-0.5 text-[11px] font-semibold text-amber ${className}`}
    >
      {DEMO_LABEL}
    </span>
  );
}

/* ---------- StatusPill: สี + ไอคอน + ข้อความไทย ---------- */

const statusStyle: Record<StatusLevel, { cls: string; Icon: typeof CheckCircle2 }> = {
  good: { cls: "bg-success-bg text-success border-success/25", Icon: CheckCircle2 },
  steady: { cls: "bg-neutral-status-bg text-neutral-status border-neutral-status/25", Icon: Minus },
  watch: { cls: "bg-amber-bg text-amber border-amber/30", Icon: CircleAlert },
  urgent: { cls: "bg-risk-bg text-risk border-risk/30", Icon: OctagonAlert },
};

export function StatusPill({ status, className = "" }: { status: StatusLevel; className?: string }) {
  const { cls, Icon } = statusStyle[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cls} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {statusLabel[status]}
    </span>
  );
}

/* ---------- EvidenceBadge ---------- */

const kindStyle: Record<ClaimKind, string> = {
  fact: "border-teal/30 bg-teal/10 text-teal",
  calculation: "border-primary/25 bg-primary/8 text-primary",
  signal: "border-amber/30 bg-amber-bg text-amber",
  forecast: "border-neutral-status/25 bg-neutral-status-bg text-neutral-status",
  recommendation: "border-risk/30 bg-risk-bg text-risk",
};

export function EvidenceBadge({ kind }: { kind: ClaimKind }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-semibold ${kindStyle[kind]}`}
    >
      {claimKindLabel[kind]}
    </span>
  );
}

/* ---------- DetailsDisclosure: ชั้นข้อมูลที่สาม ---------- */

export function DetailsDisclosure({
  summary,
  children,
}: {
  summary: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-md border border-border bg-background">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-semibold text-foreground">
        {summary}
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-border px-3 py-3">{children}</div>
    </details>
  );
}

/* ---------- ClaimPopover ---------- */

export function ClaimPopover({ claimId, children }: { claimId: string; children?: ReactNode }) {
  const claim = getClaim(claimId);
  if (!claim) return null;
  const source = sourceRecords.find((s) => s.sourceId === claim.sourceId);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-sm text-xs font-semibold text-teal underline underline-offset-2"
        >
          {children ?? "ดูหลักฐาน"}
          <Info className="h-3.5 w-3.5" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[22rem] max-w-[92vw] text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <EvidenceBadge kind={claim.kind} />
          <span className="font-mono text-[11px] text-muted-foreground">{claim.claimId}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-foreground">{claim.statement}</p>
        <dl className="mt-3 space-y-1.5">
          <Row label="พื้นที่" value={claim.geography} />
          <Row label="วันที่สังเกต" value={claim.observedAt} />
          <Row label="ข้อมูล ณ วันที่" value={claim.asOf} />
          <Row label="วันที่เผยแพร่ / ดึงข้อมูล" value={`${claim.publishedAt} / ${claim.retrievedAt}`} />
          <Row label="การแปลงข้อมูล" value={claim.transformation} />
          {claim.methodId && <Row label="วิธีวิเคราะห์" value={claim.methodId} />}
          {claim.modelRunId && <Row label="Model run" value={claim.modelRunId} />}
          {claim.interval && <Row label="ช่วงความไม่แน่นอน" value={claim.interval} />}
          <Row label="ข้อจำกัด" value={claim.limitations} />
          <Row label="สถานะการตรวจทาน" value={claim.reviewStatus} />
        </dl>
        {source && (
          <div className="mt-3 border-t border-border pt-3">
            <p className="font-semibold text-foreground">แหล่งข้อมูล: {source.owner}</p>
            <p className="text-muted-foreground">{source.urlNote}</p>
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-1 inline-flex items-center gap-1 font-medium text-teal underline underline-offset-2"
            >
              {source.url}
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </div>
        )}
        <div className="mt-3">
          <DemoBadge />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-foreground">{value}</dd>
    </div>
  );
}

/* ---------- SignalCard ---------- */

export function SignalCard({
  rank,
  title,
  detail,
  direction,
  status,
  adverseWhenUp = false,
  impact,
  spark,
  claimId,
  sectorSlug,
}: {
  rank: number;
  title: string;
  detail: string;
  direction: "up" | "down" | "flat";
  status: StatusLevel;
  adverseWhenUp?: boolean;
  impact?: string;
  spark?: number[];
  claimId: string;
  sectorSlug: string;
}) {
  const Icon = direction === "down" ? ArrowDownRight : direction === "up" ? ArrowUpRight : ArrowRight;
  const directionText =
    direction === "up" ? "ทิศทาง: เพิ่มขึ้น" : direction === "down" ? "ทิศทาง: ลดลง" : "ทิศทาง: ทรงตัว";
  const adverse = direction === "up" ? adverseWhenUp : direction === "down" ? !adverseWhenUp : false;

  return (
    <article className="surface-panel flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold text-muted-foreground">สัญญาณที่ {rank}</span>
        <StatusPill status={status} />
      </div>
      <h3 className="mt-3 text-base font-bold leading-snug text-foreground">{title}</h3>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
        <Icon className={`h-4 w-4 shrink-0 ${adverse ? "text-risk" : "text-teal"}`} aria-hidden />
        {directionText}
        {adverse ? " (เป็นผลลบ)" : ""}
      </p>
      {spark && (
        <div className="mt-3">
          <Sparkline values={spark} adverse={adverse} ariaLabel={`แนวโน้มย่อของ ${title}`} />
        </div>
      )}
      <p className="mt-3 text-sm leading-relaxed text-foreground">{detail}</p>
      {impact && (
        <p className="mt-3 rounded-md bg-muted p-3 text-sm leading-relaxed text-foreground">
          <span className="font-semibold">กระทบใคร/อย่างไร: </span>
          {impact}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <EvidenceBadge kind="signal" />
        <DemoBadge />
        <ClaimPopover claimId={claimId} />
        <Link
          to="/app/sectors/$slug"
          params={{ slug: sectorSlug }}
          className="text-xs font-semibold text-teal underline underline-offset-2"
        >
          ไปยังสาขา
        </Link>
      </div>
    </article>
  );
}

/* ---------- InterpretationCard: ไม่แสดงตัวเลขโดดเดี่ยว ---------- */

export function InterpretationCard({ data }: { data: InterpretationCardData }) {
  const source = sourceRecords.find((s) => s.sourceId === data.sourceId);
  const rising = data.changeAbs.trim().startsWith("+");
  const adverse = rising ? data.adverseWhenUp : !data.adverseWhenUp && data.changeAbs.trim().startsWith("-");
  const Icon = rising ? ArrowUpRight : data.changeAbs.trim().startsWith("-") ? ArrowDownRight : ArrowRight;

  return (
    <article className="surface-panel flex h-full flex-col p-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={data.status} />
        <EvidenceBadge kind={data.kind} />
      </div>

      <h3 className="mt-3 text-base font-bold leading-snug text-foreground">{data.headline}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{data.label}</p>

      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-foreground">{data.value}</span>
        <span className="text-sm font-medium text-muted-foreground">{data.unit}</span>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
        <Icon className={`h-4 w-4 shrink-0 ${adverse ? "text-risk" : "text-teal"}`} aria-hidden />
        {data.changeAbs} ({data.changePct}) {data.comparison}
        {adverse ? " — เป็นผลลบ" : ""}
      </p>

      {data.benchmark && (
        <p className="mt-1 text-sm text-muted-foreground">เทียบค่าอ้างอิง: {data.benchmark}</p>
      )}

      <div className="mt-4">
        {data.target ? (
          <BulletBar
            current={data.target.current}
            target={data.target.target}
            max={data.target.max}
            unit={data.target.unit}
            adverse={adverse}
          />
        ) : (
          <Sparkline values={data.spark} adverse={adverse} ariaLabel={`แนวโน้มย่อของ ${data.label}`} />
        )}
      </div>

      <p className="mt-4 rounded-md bg-muted p-3 text-sm leading-relaxed text-foreground">
        <span className="font-semibold">กระทบใคร/อย่างไร: </span>
        {data.impact}
      </p>

      <dl className="mt-4 space-y-1 text-xs text-muted-foreground">
        <div>
          <dt className="inline font-semibold">ข้อมูล ณ วันที่: </dt>
          <dd className="inline">{data.asOf}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">แหล่งข้อมูล: </dt>
          <dd className="inline">{source?.owner ?? data.sourceId}</dd>
        </div>
      </dl>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <DemoBadge />
        <ClaimPopover claimId={data.claimId} />
      </div>
    </article>
  );
}

/* ---------- IndicatorTile (ตัวชี้วัดย่อยพร้อมบริบทเสมอ) ---------- */

export function IndicatorTile({
  label,
  value,
  unit,
  delta,
  comparison = "เทียบรอบก่อนหน้า",
  adverseWhenUp = false,
  kind = "calculation",
  claimId,
}: {
  label: string;
  value: string;
  unit: string;
  delta?: string;
  comparison?: string;
  adverseWhenUp?: boolean;
  kind?: ClaimKind;
  claimId?: string;
}) {
  const rising = delta?.trim().startsWith("+");
  const falling = delta?.trim().startsWith("-");
  const adverse = rising ? adverseWhenUp : falling ? !adverseWhenUp : false;
  return (
    <div className="surface-panel p-5">
      <p className="text-sm font-semibold text-foreground">{label}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-foreground">{value}</span>
        <span className="text-xs font-medium text-muted-foreground">{unit}</span>
      </div>
      {delta && (
        <p className={`mt-1.5 text-xs font-semibold ${adverse ? "text-risk" : "text-foreground"}`}>
          {delta} · {comparison}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <EvidenceBadge kind={kind} />
        <DemoBadge />
        {claimId && <ClaimPopover claimId={claimId} />}
      </div>
    </div>
  );
}

/* ---------- EditionStatusBar ---------- */

export function EditionStatusBar() {
  const stateText =
    latestEdition.state === "unchanged"
      ? "ไม่พบการเปลี่ยนแปลงที่มีนัยสำคัญ"
      : latestEdition.state === "delayed"
        ? "ข้อมูลบางส่วนล่าช้า"
        : "เผยแพร่ฉบับล่าสุดแล้ว";

  return (
    <div className="surface-panel flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-teal p-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground">ข้อมูลล่าสุด ณ</p>
        <p className="mt-0.5 text-base font-bold text-foreground">{latestEdition.timestamp}</p>
        <p className="mt-0.5 text-sm text-foreground">
          ฉบับ: {latestEdition.name} · {stateText}
        </p>
      </div>
      <DemoBadge className="shrink-0" />
    </div>
  );
}

/* ---------- TierGate ---------- */

export function TierGate({
  minTier,
  title,
  children,
}: {
  minTier: TierId;
  title?: string;
  children: ReactNode;
}) {
  const { hasAccess } = useDemoTier();
  if (hasAccess(minTier)) return <>{children}</>;

  const tierName = tiers.find((t) => t.id === minTier)?.name ?? minTier;

  return (
    <div className="surface-panel overflow-hidden">
      <div className="p-6 text-center">
        <Lock className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden />
        <p className="mt-2 text-base font-bold text-foreground">
          {title ?? "เนื้อหานี้สำหรับสมาชิกระดับ"} {tierName}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          ตัวอย่างการแสดงผลเมื่อสิทธิ์ไม่เพียงพอ สิทธิ์จริงจะบังคับใช้ที่เซิร์ฟเวอร์ในเฟสถัดไป
        </p>
        <Button asChild size="sm" variant="outline" className="mt-4">
          <Link to="/">ดูรายละเอียดระดับสมาชิก</Link>
        </Button>
      </div>
    </div>
  );
}

/* ---------- WatermarkOverlay ---------- */

export function WatermarkOverlay({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={`watermark-tile pointer-events-none absolute inset-0 z-0 select-none overflow-hidden ${className}`}
    >
      <div className="flex h-full w-full flex-wrap content-start gap-x-16 gap-y-24 p-10 opacity-[0.05]">
        {Array.from({ length: 24 }).map((_, i) => (
          <span key={i} className="-rotate-30 whitespace-nowrap text-xs font-semibold">
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- DisclaimerBlock ---------- */

export function DisclaimerBlock({ variant = "short" }: { variant?: "short" | "full" }) {
  return (
    <div className="rounded-md border border-amber/30 bg-amber-bg p-4">
      <div className="flex gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden />
        <div>
          <p className="text-sm font-bold text-amber">คำชี้แจงการใช้งาน</p>
          <p className="mt-1 text-sm leading-relaxed text-foreground">
            {variant === "full" ? FULL_DISCLAIMER : SHORT_DISCLAIMER}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- IntervalNote ---------- */

export function IntervalNote({ text }: { text: string }) {
  return (
    <p className="mt-3 flex items-start gap-1.5 text-sm leading-relaxed text-muted-foreground">
      <FileText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{text}</span>
    </p>
  );
}

/* ---------- PageHeader ---------- */

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
        {description && (
          <p className="mt-2 max-w-3xl text-base leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </header>
  );
}

/* ---------- SectionHeading ---------- */

export function SectionHeading({
  step,
  title,
  description,
  children,
}: {
  step?: number;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
          {step != null && (
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {step}
            </span>
          )}
          {title}
        </h2>
        {description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
