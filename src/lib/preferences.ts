import { supabase } from "@/integrations/supabase/client";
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

export const KORAT_DISTRICTS = [
  "ทั้งจังหวัด",
  "เมืองนครราชสีมา",
  "ปากช่อง",
  "สีคิ้ว",
  "สูงเนิน",
  "โชคชัย",
  "พิมาย",
  "ด่านขุนทด",
  "บัวใหญ่",
  "ครบุรี",
  "โนนสูง",
  "ปักธงชัย",
];

export const MAX_PREFERRED_SECTORS = 3;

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

export async function fetchPreferences(): Promise<UserPreferences | null> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  // ผู้เยี่ยมชมแบบไม่ล็อกอิน (Open Pilot) เก็บการตั้งค่าไว้ในเครื่องเท่านั้น
  if (!userId) return readLocalPreferences();

  const { data, error } = await supabase
    .from("user_preferences")
    .select("audience_role, preferred_sectors, preferred_district, reading_mode, onboarding_completed")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return emptyPreferences;

  const row = data as PrefRow;
  return {
    audienceRole: (row.audience_role as AudienceRole | null) ?? null,
    preferredSectors: (row.preferred_sectors ?? []).slice(0, MAX_PREFERRED_SECTORS),
    preferredDistrict: row.preferred_district,
    readingMode: (row.reading_mode as ReadingMode | null) ?? null,
    onboardingCompleted: Boolean(row.onboarding_completed),
  };
}

/** บันทึกการตั้งค่าของผู้ใช้ปัจจุบันเท่านั้น (RLS บังคับใช้ที่ฐานข้อมูล) */
export async function savePreferences(
  next: Partial<UserPreferences>,
  validSectorSlugs: string[],
): Promise<UserPreferences> {
  const clean = sanitize(next, validSectorSlugs);

  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) {
    // ไม่เขียนลงฐานข้อมูลเมื่อไม่มีเซสชัน
    writeLocalPreferences(clean);
    return clean;
  }

  const payload = {
    user_id: userId,
    audience_role: clean.audienceRole,
    preferred_sectors: clean.preferredSectors,
    preferred_district: clean.preferredDistrict,
    reading_mode: clean.readingMode,
    onboarding_completed: clean.onboardingCompleted,
  };

  const { error } = await supabase.from("user_preferences").upsert(payload, { onConflict: "user_id" });
  if (error) throw error;
  return clean;
}

