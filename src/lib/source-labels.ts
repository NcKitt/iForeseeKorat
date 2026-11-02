// ป้ายภาษาไทยสำหรับระดับความน่าเชื่อถือและประเภทแหล่งข้อมูล
// Codex ส่งค่ามาเป็นรหัสอังกฤษหลายแบบ (official_forecast, official-warning ฯลฯ) หรือเป็นข้อความไทยอยู่แล้ว

const isThai = (s: string) => /[฀-๿]/.test(s);

const RELIABILITY: Record<string, string> = {
  high: "สูง",
  "medium-high": "ค่อนข้างสูง",
  medium: "ปานกลาง",
  "medium-low": "ค่อนข้างต่ำ",
  low: "ต่ำ",
};

/**
 * “สูง” / “ค่อนข้างสูง” … ข้อความไทยที่มีคำอธิบายต่อท้าย (“สูง — ไฟล์เปิดจาก…”)
 * ตัดเหลือส่วนหน้า “—” เว้นแต่ขอแบบเต็ม (หน้าทะเบียนแหล่งข้อมูล)
 */
export function reliabilityLabel(v: string | null | undefined, full = false): string | null {
  if (!v) return null;
  const t = v.trim();
  if (isThai(t)) return full ? t : (t.split("—")[0] ?? t).trim();
  return RELIABILITY[t.toLowerCase().replace(/_/g, "-")] ?? null;
}

// ตรวจคำที่เจาะจงก่อนคำกว้าง เช่น forecast ก่อน official
const TYPE_WORDS: [string, string][] = [
  ["forecast", "พยากรณ์ทางการ"],
  ["outlook", "พยากรณ์ทางการ"],
  ["warning", "ประกาศเตือนทางการ"],
  ["advisory", "คำแนะนำทางการ"],
  ["press", "ข่าวประชาสัมพันธ์หน่วยงาน"],
  ["dashboard", "แดชบอร์ดทางการ"],
  ["csv", "ข้อมูลเปิดทางการ"],
  ["open", "ข้อมูลเปิดทางการ"],
  ["statistic", "สถิติทางการ"],
  ["report", "รายงานทางการ"],
  ["social", "โซเชียลของหน่วยงาน"],
  ["policy", "แถลงนโยบาย"],
  ["announcement", "ประกาศทางการ"],
  ["notice", "ประกาศทางการ"],
  ["guidance", "แนวปฏิบัติทางการ"],
  ["corporate", "แหล่งเอกชน"],
  ["government", "หน่วยงานรัฐ"],
  ["official", "แหล่งทางการ"],
  ["news", "สื่อข่าว"],
];

/** แปลงประเภทแหล่งเป็นภาษาไทย ไม่รู้จัก = ไม่แสดง (ดีกว่าโชว์รหัสอังกฤษให้งง) */
export function sourceTypeLabel(v: string | null | undefined): string | null {
  if (!v) return null;
  const t = v.trim();
  if (isThai(t)) return t;
  const low = t.toLowerCase();
  return TYPE_WORDS.find(([w]) => low.includes(w))?.[1] ?? null;
}
