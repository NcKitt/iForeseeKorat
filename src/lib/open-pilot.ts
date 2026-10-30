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
  badge: "ทดลองใช้ฟรี",
  banner: "ช่วงทดลองใช้ฟรี — อ่านได้ครบทุกเรื่อง ไม่ต้องสมัคร ไม่ต้องเข้าสู่ระบบ",
  short: "ใช้ฟรีในช่วงทดลองใช้",
  cta: "เปิดรายงานทั้งหมด",
  landingNote:
    "ช่วงทดลองใช้ฟรีนี้ เปิดให้อ่านเนื้อหาทั้งระดับ Pulse, Insight และ Strategy โดยไม่ต้องสมัครสมาชิกและไม่ต้องเข้าสู่ระบบ",
  readOnly: "อ่านได้ทันที ไม่ต้องเข้าสู่ระบบ",
  watermarkPrefix: "iForesee KORAT · ช่วงทดลองใช้",
} as const;

export function openPilotWatermark(date: Date = new Date()): string {
  return `${OPEN_PILOT_LABELS.watermarkPrefix} · ${date.toLocaleString("th-TH", {
    dateStyle: "short",
    timeStyle: "short",
  })}`;
}
