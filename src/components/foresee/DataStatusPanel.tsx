import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Database, FileText } from "lucide-react";
import { fetchDataStatus } from "@/lib/stories";

/** ป้ายกำกับที่มาของข้อมูล: สาธิต หรือ Pilot ที่ตรวจสอบแล้ว */
export function DataOriginBadge({ isDemo, className = "" }: { isDemo: boolean; className?: string }) {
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
  if (!iso) return "ยังไม่มีการอัปเดต";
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


/** ป้ายกำกับที่มาของข้อมูลจริงจากฐานข้อมูล (ไม่แสดงป้ายสาธิตแบบไม่มีเงื่อนไข) */
export function LiveOriginBadge({ className = "" }: { className?: string }) {
  const { data, isLoading } = useQuery({ queryKey: ["data-status"], queryFn: fetchDataStatus });
  if (isLoading) return null;
  return <DataOriginBadge isDemo={data?.isDemo !== false} className={className} />;
}

export function DataStatusPanel() {
  const { data, isLoading } = useQuery({ queryKey: ["data-status"], queryFn: fetchDataStatus });
  const isDemo = data?.isDemo !== false;

  const metrics = [
    {
      icon: FileText,
      label: "รอบปัจจุบัน",
      value: isLoading ? "…" : data?.slot ? `${data.slot} น.` : "—",
      note: data?.editionDate ? `ประจำวันที่ ${formatThaiDate(data.editionDate)}` : "เวลาประเทศไทย",
      tint: "section-tint",
    },
    {
      icon: Database,
      label: "เรื่อง / แหล่งข้อมูล",
      value: isLoading ? "…" : `${data?.reportCount ?? 0} / ${data?.sourceCount ?? 0}`,
      note: "เผยแพร่ในรอบนี้ / ในทะเบียน",
      tint: "section-tint",
    },
    {
      icon: Clock,
      label: "รอบถัดไป",
      value: isLoading ? "…" : `${data?.nextSlot ?? "06:00"} น.`,
      note: "อัปเดตวันละ 2 รอบ (06:00 และ 16:00 น.)",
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
            {!isLoading && <DataOriginBadge isDemo={isDemo} />}
          </div>
          <p className="text-xs font-semibold text-primary-foreground">อัปเดตล่าสุด</p>
          <p className="text-sm font-bold text-primary-foreground">
            {isLoading ? "…" : formatThai(data?.lastUpdated ?? null)}
          </p>
          <p className="text-xs text-primary-foreground">{data?.editionName ?? "—"}</p>
        </div>
        <dl className="grid min-w-0 flex-1 gap-2 p-3 sm:grid-cols-3">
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
    </section>
  );
}

