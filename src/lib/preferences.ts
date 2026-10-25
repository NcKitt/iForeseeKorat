import { ROLE_PROFILES, type AudienceRole } from "@/lib/role-profiles";

export type { AudienceRole };

export type ReadingMode = "quick" | "analysis" | "strategy";

export type UserPreferences = {
  audienceRole: AudienceRole | null;
  preferredSectors: string[];
  preferredDistrict: string | null;
  readingMode: ReadingMode | null;
  onboardingCompleted: boolean;
};

/** มาจากไฟล์โปรไฟล์บทบาทเพียงแหล่งเดียว */
export const AUDIENCE_ROLES: { id: AudienceRole; label: string; hint: string }[] = ROLE_PROFILES.map(
  ({ id, label, hint }) => ({ id, label, hint }),
);


export const READING_MODES: { id: ReadingMode; label: string; hint: string }[] = [
  { id: "quick", label: "อ่านเร็ว", hint: "สรุปสั้น 10 วินาที เน้นพาดหัวและสถานะ" },
  { id: "analysis", label: "อ่านวิเคราะห์", hint: "ดูหลักฐาน ตัวเลข และกราฟประกอบ" },
  { id: "strategy", label: "อ่านเชิงกลยุทธ์", hint: "เน้นสิ่งที่ต้องเฝ้าติดตามและทางเลือกเชิงนโยบาย" },
];

// ครบ 32 อำเภอ เรียงตามรหัสทางการ (ตรงกับ districts.sort_order ในฐานข้อมูล)
export const KORAT_DISTRICTS = [
  "ทั้งจังหวัด",
  "เมืองนครราชสีมา",
  "ครบุรี",
  "เสิงสาง",
  "คง",
  "บ้านเหลื่อม",
  "จักราช",
  "โชคชัย",
  "ด่านขุนทด",
  "โนนไทย",
  "โนนสูง",
  "ขามสะแกแสง",
  "บัวใหญ่",
  "ประทาย",
  "ปักธงชัย",
  "พิมาย",
  "ห้วยแถลง",
  "ชุมพวง",
  "สูงเนิน",
  "ขามทะเลสอ",
  "สีคิ้ว",
  "ปากช่อง",
  "หนองบุญมาก",
  "แก้งสนามนาง",
  "โนนแดง",
  "วังน้ำเขียว",
  "เทพารักษ์",
  "เมืองยาง",
  "พระทองคำ",
  "ลำทะเมนชัย",
  "บัวลาย",
  "สีดา",
  "เฉลิมพระเกียรติ",
];

// เดิมจำกัด 3 ด้าน; ปลดเป็น 14 (ครบทุกสาขา) เพื่อให้เลือกมุมมองแล้วเลือกความสนใจทั้งหมดของมุมมองนั้นได้
export const MAX_PREFERRED_SECTORS = 14;

export const emptyPreferences: UserPreferences = {
  audienceRole: null,
  preferredSectors: [],
  preferredDistrict: null,
  readingMode: null,
  onboardingCompleted: false,
};

type PrefRow = {
  audience_role: string | null;
  preferred_sectors: string[] | null;
  preferred_district: string | null;
  reading_mode: string | null;
  onboarding_completed: boolean | null;
};

const LOCAL_KEY = "iforesee.preferences.v1";

function sanitize(raw: unknown, validSectorSlugs?: string[]): UserPreferences {
  const value = (raw ?? {}) as Partial<UserPreferences>;
  const roleIds = ROLE_PROFILES.map((r) => r.id) as string[];
  const sectors = Array.isArray(value.preferredSectors)
    ? value.preferredSectors
        .filter((s): s is string => typeof s === "string")
        .filter((s) => (validSectorSlugs ? validSectorSlugs.includes(s) : true))
        .slice(0, MAX_PREFERRED_SECTORS)
    : [];
  const mode = value.readingMode;
  return {
    audienceRole:
      typeof value.audienceRole === "string" && roleIds.includes(value.audienceRole)
        ? (value.audienceRole as AudienceRole)
        : null,
    preferredSectors: sectors,
    preferredDistrict: typeof value.preferredDistrict === "string" ? value.preferredDistrict : null,
    readingMode:
      mode === "quick" || mode === "analysis" || mode === "strategy" ? mode : null,
    onboardingCompleted: Boolean(value.onboardingCompleted),
  };
}

function readLocalPreferences(): UserPreferences {
  if (typeof window === "undefined") return emptyPreferences;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return emptyPreferences;
    return sanitize(JSON.parse(raw));
  } catch {
    return emptyPreferences;
  }
}

function writeLocalPreferences(next: UserPreferences) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota/private-mode failures */
  }
}

// Open Pilot is public and login-free: preferences live only in the visitor's browser.
export async function fetchPreferences(): Promise<UserPreferences | null> {
  return readLocalPreferences();
}

export async function savePreferences(
  next: Partial<UserPreferences>,
  validSectorSlugs: string[],
): Promise<UserPreferences> {
  const clean = sanitize(next, validSectorSlugs);
  writeLocalPreferences(clean);
  return clean;
}

