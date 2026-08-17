import { supabase } from "@/integrations/supabase/client";

/**
 * บัญชี demo สาธารณะระดับสูงสุด (Strategy) สำหรับปุ่ม "ทดลองใช้งาน"
 * เป็นบัญชีอ่านอย่างเดียวที่ตั้งใจให้ใช้ร่วมกัน — จึงฝัง credential ไว้ใน client โดยเจตนา
 * สิทธิ์จริงยังบังคับด้วย RLS บนเซิร์ฟเวอร์ตามระดับของบัญชีนี้เสมอ
 */
export const DEMO_EMAIL = "demo@iforesee4you.com";
export const DEMO_PASSWORD = "Pilot@iForesee2026";

export async function signInDemo(): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
  if (error) {
    return { error: "ยังเปิดโหมดทดลองใช้งานไม่ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" };
  }
  return { error: null };
}
