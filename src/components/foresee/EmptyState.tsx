import { Info } from "lucide-react";

/**
 * สถานะ “ยังไม่มีข้อมูลจริงเพียงพอ” ที่ใช้ร่วมกันทุกหน้าลูกค้า
 * ห้ามแทนที่ด้วยตัวเลข กราฟ หรือข้อความจำลองใด ๆ
 */
export function NoVerifiedData({
  note,
  className = "",
}: {
  note?: string;
  className?: string;
}) {
  return (
    <div className={`surface-panel flex gap-3 p-5 ${className}`}>
      <Info className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">
          ยังไม่มีข้อมูลจริงที่ผ่านการตรวจสอบเพียงพอ
        </p>
        {note && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{note}</p>}
      </div>
    </div>
  );
}
