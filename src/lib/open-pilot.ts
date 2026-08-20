/**
 * แหล่งความจริงเดียวสำหรับสถานะ "Open Pilot"
 * เมื่อ OPEN_PILOT = true ระบบเปิดให้อ่านครบทั้ง 3 ระดับโดยไม่ต้องเข้าสู่ระบบ
 * ตั้งค่าเป็น false เพื่อกลับไปใช้การเข้าสู่ระบบและสิทธิ์ตามระดับสมาชิกตามเดิม
 */
export const OPEN_PILOT = true as boolean;

export type TierIdLike = "pulse" | "insight" | "strategy";

/** ระดับเนื้อหาที่ใช้กับผู้อ่านทุกคนระหว่าง Open Pilot */
export const OPEN_PILOT_TIER: TierIdLike = "strategy";

export const OPEN_PILOT_LABELS = {
  badge: "Open Pilot",
  banner: "Open Pilot — เปิดอ่านครบ 3 ระดับโดยไม่ต้องเข้าสู่ระบบ",
  short: "เปิดให้ใช้ฟรีใน Open Pilot",
  cta: "เปิดรายงานทั้งหมด",
  landingNote:
    "ระยะเริ่มต้น (Open Pilot) เปิดให้อ่านเนื้อหาทั้งระดับ Pulse, Insight และ Strategy โดยไม่ต้องสมัครสมาชิกและไม่ต้องเข้าสู่ระบบ",
  readOnly: "ผู้อ่านทุกคนเป็นสิทธิ์อ่านอย่างเดียว",
  watermarkPrefix: "iForesee KORAT · Open Pilot",
} as const;

export function openPilotWatermark(date: Date = new Date()): string {
  return `${OPEN_PILOT_LABELS.watermarkPrefix} · ${date.toLocaleString("th-TH", {
    dateStyle: "short",
    timeStyle: "short",
  })}`;
}
