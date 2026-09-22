import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";

const SHOW_ALL_KEY = ["scope-show-all"] as const;

/**
 * ขอบเขตการแสดงเนื้อหาใช้ร่วมทั้งเว็บ (site-wide) จาก "ความสนใจ" ที่ผู้ใช้เลือกไว้
 * - effective = โดเมนที่ใช้กรองจริง (ว่าง = แสดงทุกด้าน)
 * - showAll = ปุ่ม "ดูทั้งหมด" กดชั่วคราวเพื่อข้ามตัวกรอง โดยไม่ลบความสนใจที่บันทึกไว้
 * เก็บ showAll ไว้ใน React Query cache เพื่อให้ทุกหน้าอ่านค่าเดียวกันและ re-render พร้อมกัน
 */
export function useScope() {
  const { data: prefs } = usePreferences();
  const qc = useQueryClient();
  const { data: showAll = false } = useQuery({
    queryKey: SHOW_ALL_KEY,
    queryFn: () => false,
    initialData: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const sectors = prefs?.preferredSectors ?? [];
  const effective = showAll ? [] : sectors;

  const setShowAll = (on: boolean) => qc.setQueryData(SHOW_ALL_KEY, on);

  return {
    /** ความสนใจที่บันทึกไว้ (ทั้งหมด) */
    sectors,
    /** โดเมนที่ใช้กรองจริงตอนนี้ (ว่าง = ไม่กรอง) */
    effective,
    /** มีตัวกรองทำงานอยู่จริงหรือไม่ */
    active: !showAll && sectors.length > 0,
    showAll,
    setShowAll,
  };
}

/** กรองรายการที่มี sectorSlug ตามขอบเขต (ว่าง = คืนทั้งหมด) */
export function filterBySectors<T extends { sectorSlug: string | null }>(
  items: T[],
  sectors: string[],
): T[] {
  if (sectors.length === 0) return items;
  return items.filter((it) => it.sectorSlug && sectors.includes(it.sectorSlug));
}
