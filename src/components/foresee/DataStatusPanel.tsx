import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Database, FileText, Info, ScanSearch } from "lucide-react";
import { fetchDataStatus, fetchPipelineStatus } from "@/lib/stories";

/** ป้ายกำกับที่มาของข้อมูล: จริงที่ตรวจสอบแล้ว / สาธิต / ยืนยันไม่ได้ */
export function DataOriginBadge({
  isDemo,
  className = "",
}: {
  isDemo: boolean | undefined;
  className?: string;
}) {
  if (isDemo === undefined) {
    return (
      <span
        className={`inline-flex items-center rounded-sm border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground ${className}`}
      >
        ไม่สามารถยืนยันสถานะข้อมูล
      </span>
    );
  }
  return isDemo ? (
    <span
      className={`inline-flex items-center rounded-sm border border-amber/30 bg-amber-bg px-2 py-0.5 text-[11px] font-semibold text-amber ${className}`}
    >
      ข้อมูลสาธิต
    </span>
  ) : (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border border-success/30 bg-success-bg px-2 py-0.5 text-[11px] font-semibold text-success ${className}`}
    >
      <CheckCircle2 className="h-3 w-3" aria-hidden />
      ข้อมูลจริงที่ตรวจสอบแล้ว
    </span>
  );
}

function formatThai(iso: string | null) {
  if (!iso) return "ยังไม่มีข้อมูลเวลา";
  return new Date(iso).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
}

/** วันที่ฉบับแบบไทย เช่น 13 ส.ค. 2569 */
function formatThaiDate(date: string | null) {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
}

/** เกินกี่วันจึงเตือนว่าข้อมูลอาจไม่ใช่สถานการณ์ปัจจุบัน (ปกติมีฉบับใหม่วันละ 2 รอบ) */
const STALE_AFTER_DAYS = 3;

/**
 * แถบเตือนความสดของข้อมูล — แสดงเฉพาะเมื่อฉบับล่าสุดเก่ากว่า STALE_AFTER_DAYS วัน
 * คำนวณจากวันที่และรอบของฉบับ (เวลาไทย) จึงไม่ขึ้นกับเขตเวลาของ DATETIME ในฐานข้อมูล
 */
export function FreshnessNotice({
  status,
}: {
  status: { editionDate: string | null; slot: string | null } | undefined;
}) {
  if (!status?.editionDate) return null;
  const at = new Date(`${status.editionDate}T${status.slot ?? "00:00"}:00+07:00`);
  if (Number.isNaN(at.getTime())) return null;
  const days = Math.floor((Date.now() - at.getTime()) / 86_400_000);
  if (days < STALE_AFTER_DAYS) return null;
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-md border border-amber/30 bg-amber-bg px-3 py-2 text-sm text-amber"
    >
      <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>
        <span className="font-bold">
          อัปเดตล่าสุด {formatThaiDate(status.editionDate)} · {days} วันที่แล้ว
        </span>{" "}
        — ข่าวด้านล่างอาจไม่ใช่สถานการณ์ปัจจุบัน
      </span>
    </p>
  );
}

const RUN_STATUS_TH: Record<string, string> = {
  published: "เผยแพร่ฉบับใหม่",
  no_change: "ตรวจแล้ว ไม่พบสาระสำคัญใหม่",
  failed: "รอบตรวจมีปัญหา",
};

function runStatusLabel(status: string | undefined) {
  if (!status) return "ไม่ได้บันทึกในรอบนี้";
  return RUN_STATUS_TH[status] ?? status;
}

/** ป้ายกำกับที่มาของข้อมูลจริงจากฐานข้อมูล (ไม่แสดงป้ายสาธิตเมื่ออ่านสถานะไม่ได้) */
export function LiveOriginBadge({ className = "" }: { className?: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["data-status"],
    queryFn: fetchDataStatus,
  });
  if (isLoading) return null;
  if (isError || !data) return <DataOriginBadge isDemo={undefined} className={className} />;
  return <DataOriginBadge isDemo={data.isDemo === true} className={className} />;
}

export function DataStatusPanel() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["data-status"],
    queryFn: fetchDataStatus,
  });
  const { data: run, isLoading: runLoading } = useQuery({
    queryKey: ["pipeline-status"],
    queryFn: fetchPipelineStatus,
  });
  const originState: boolean | undefined = isError || !data ? undefined : data.isDemo === true;

  // ฉบับเก่ากว่าวันที่ตรวจล่าสุด และรอบล่าสุดไม่พบสาระสำคัญใหม่
  const heldEdition =
    run?.status === "no_change" &&
    Boolean(data?.editionDate) &&
    Boolean(run?.runDate) &&
    String(data?.editionDate) < String(run?.runDate);

  const metrics = [
    {
      icon: ScanSearch,
      label: "ระบบตรวจล่าสุด",
      value: runLoading ? "…" : runStatusLabel(run?.status),
      note: run
        ? `รอบ ${run.slot} น. ประจำวันที่ ${formatThaiDate(run.runDate) ?? run.runDate} · เสร็จเมื่อ ${formatThai(run.finishedAt)}`
        : "ยังไม่มีบันทึกรอบตรวจ",
      tint: "section-tint",
    },
    {
      icon: FileText,
      label: "ฉบับเผยแพร่ล่าสุด",
      value: isLoading
        ? "…"
        : data?.editionDate
          ? `${formatThaiDate(data.editionDate)} · ${data.slot ?? "—"} น.`
          : "ยังไม่มีฉบับเผยแพร่",
      note: isLoading
        ? "กำลังโหลด"
        : `เผยแพร่เมื่อ ${formatThai(data?.editionPublishedAt ?? null)}`,
      tint: "section-tint",
    },
    {
      icon: Database,
      label: "เรื่อง / แหล่งข้อมูล",
      value: isLoading ? "…" : `${data?.reportCount ?? 0} / ${data?.sourceCount ?? 0}`,
      note: "เรื่องในฉบับล่าสุด / แหล่งข้อมูลในทะเบียน",
      tint: "section-tint",
    },
    {
      icon: Clock,
      label: "รอบตรวจถัดไป",
      value: isLoading
        ? "…"
        : `${formatThaiDate(data?.nextRunDate ?? null) ?? "—"} · ${data?.nextSlot ?? "06:00"} น.`,
      note: "ระบบตรวจวันละ 2 รอบ (06:00 และ 16:00 น. เวลาไทย)",
      tint: "section-tint-teal",
    },
  ];

  return (
    <section
      aria-label="สถานะข้อมูล"
      className="overflow-hidden rounded-md border border-border bg-card"
    >
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="flex min-w-0 shrink-0 flex-col justify-center gap-1.5 bg-primary px-4 py-3 text-primary-foreground lg:w-72">
          <div className="flex flex-wrap items-center gap-2">
            {!isLoading && <DataOriginBadge isDemo={originState} />}
          </div>
          <p className="text-xs font-semibold text-primary-foreground">ฉบับที่กำลังแสดงอยู่</p>
          <p className="text-sm font-bold text-primary-foreground">{data?.editionName ?? "—"}</p>
          <p className="text-xs text-primary-foreground">
            {data?.editionDate
              ? `${formatThaiDate(data.editionDate)} · รอบ ${data.slot ?? "—"} น.`
              : "ยังไม่มีฉบับเผยแพร่"}
          </p>
        </div>
        <dl className="grid min-w-0 flex-1 gap-2 p-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className={`min-w-0 p-3 ${m.tint}`}>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <m.icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {m.label}
              </dt>
              <dd className="mt-1 text-base font-bold text-foreground">{m.value}</dd>
              <p className="mt-0.5 text-xs text-muted-foreground">{m.note}</p>
            </div>
          ))}
        </dl>
      </div>

      {heldEdition && (
        <p className="flex gap-2 border-t border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span>
            ระบบตรวจรอบล่าสุดแล้ว แต่คงฉบับเดิมเพราะไม่พบข้อมูลใหม่ที่ผ่านเกณฑ์ ฉบับที่แสดงจึงยังเป็นวันที่{" "}
            {formatThaiDate(data?.editionDate ?? null)} รอบ {data?.slot ?? "—"} น.
          </span>
        </p>
      )}

      {run && run.warningCount > 0 && (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          รอบตรวจนี้บันทึกข้อสังเกตเชิงคุณภาพ {run.warningCount} รายการ (เช่น แหล่งข้อมูลที่ยังไม่อัปเดต)
          ไม่ใช่ข้อผิดพลาดของเนื้อหาที่เผยแพร่
        </p>
      )}
    </section>
  );
}
