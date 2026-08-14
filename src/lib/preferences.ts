import { supabase } from "@/integrations/supabase/client";

export type AudienceRole =
  | "provincial_executive"
  | "analyst"
  | "business"
  | "education_skills"
  | "public_media";

export type ReadingMode = "quick" | "analysis" | "strategy";

export type UserPreferences = {
  audienceRole: AudienceRole | null;
  preferredSectors: string[];
  preferredDistrict: string | null;
  readingMode: ReadingMode | null;
  onboardingCompleted: boolean;
};

export const AUDIENCE_ROLES: { id: AudienceRole; label: string; hint: string }[] = [
  {
    id: "provincial_executive",
    label: "ผู้บริหารจังหวัด / ท้องถิ่น",
    hint: "ต้องการภาพรวมเร็ว ผลกระทบ และสิ่งที่ต้องตัดสินใจ",
  },
  {
    id: "analyst",
    label: "เจ้าหน้าที่ / นักวิเคราะห์",
    hint: "ต้องการหลักฐาน วิธีการ และรายละเอียดตัวเลข",
  },
  {
    id: "business",
    label: "ผู้ประกอบการ SME / เกษตรกร / ผู้ค้า / นักลงทุน",
    hint: "ต้องการต้นทุน ราคา ตลาด และโอกาสทางธุรกิจ",
  },
  {
    id: "education_skills",
    label: "มหาวิทยาลัย / โรงเรียน / องค์กรพัฒนาทักษะ",
    hint: "ต้องการทักษะ แรงงาน และทุนมนุษย์",
  },
  {
    id: "public_media",
    label: "ประชาชน / สื่อ / ภาคประชาสังคม",
    hint: "ต้องการภาษาที่เข้าใจง่ายและผลกระทบต่อชีวิตประจำวัน",
  },
];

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

export async function fetchPreferences(): Promise<UserPreferences | null> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return null;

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
): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("ไม่พบเซสชันผู้ใช้");

  const sectors = (next.preferredSectors ?? [])
    .filter((s) => validSectorSlugs.includes(s))
    .slice(0, MAX_PREFERRED_SECTORS);

  const payload = {
    user_id: userId,
    audience_role: next.audienceRole ?? null,
    preferred_sectors: sectors,
    preferred_district: next.preferredDistrict ?? null,
    reading_mode: next.readingMode ?? null,
    onboarding_completed: next.onboardingCompleted ?? false,
  };

  const { error } = await supabase.from("user_preferences").upsert(payload, { onConflict: "user_id" });
  if (error) throw error;
}
