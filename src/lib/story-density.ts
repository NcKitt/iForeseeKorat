import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

/**
 * รายการข่าวแบบ “ละเอียด” (ความนำ ตัวเลขสำคัญ กระทบใคร — แบบเวอร์ชันเก่า) หรือ “ย่อ” (พาดหัวอย่างเดียว)
 * ใช้ค่าเดียวกันทุกหน้า (หน้าแรก คลังข่าว หน้าด้าน) และจำไว้ในเบราว์เซอร์
 */
export type StoryDensity = "detail" | "compact";

const KEY = ["story-density"] as const;
const STORE = "iforesee-story-density";

export function useStoryDensity() {
  const qc = useQueryClient();
  const { data: density = "detail" } = useQuery<StoryDensity>({
    queryKey: KEY,
    queryFn: () => "detail",
    initialData: "detail",
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // อ่านค่าที่จำไว้หลัง mount เท่านั้น เพื่อไม่ให้ HTML ฝั่งเซิร์ฟเวอร์กับเบราว์เซอร์ไม่ตรงกัน
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved === "compact" || saved === "detail") qc.setQueryData(KEY, saved);
    } catch {
      /* ไม่มี storage = ใช้ค่าเริ่มต้น */
    }
  }, [qc]);

  const setDensity = (next: StoryDensity) => {
    qc.setQueryData(KEY, next);
    try {
      localStorage.setItem(STORE, next);
    } catch {
      /* จำไม่ได้ก็ยังสลับได้ในหน้านี้ */
    }
  };

  return { density, setDensity };
}
