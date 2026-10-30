import { sectorLabel } from "@/components/foresee/AppliedScopeSummary";
import { sectorGroup } from "@/lib/sector-groups";

/** ป้ายชื่อด้านพร้อมสีกลุ่ม ใช้ทุกที่ที่แสดงด้านของข่าว เพื่อให้แยกกลุ่มได้ด้วยตา */
export function SectorTag({ slug, className = "" }: { slug: string; className?: string }) {
  const g = sectorGroup(slug);
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${g.bg} ${g.text} ${className}`}
    >
      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${g.dot}`} />
      <span className="truncate">{sectorLabel(slug)}</span>
    </span>
  );
}

/** จุดสีกลุ่มอย่างเดียว สำหรับเมนูและชิปที่มีชื่ออยู่แล้ว */
export function SectorDot({ slug, className = "" }: { slug: string; className?: string }) {
  return <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${sectorGroup(slug).dot} ${className}`} />;
}
