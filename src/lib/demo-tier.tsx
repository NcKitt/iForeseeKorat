import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { TierId } from "./foresee-data";
import { TIER_ORDER } from "./foresee-data";
import { useSession } from "./session";
import { OPEN_PILOT, OPEN_PILOT_TIER } from "./open-pilot";

type TierContextValue = {
  tier: TierId;
  /** ระดับสมาชิกจริงจากฐานข้อมูล (สิทธิ์จริงบังคับใช้ด้วย RLS บนเซิร์ฟเวอร์) */
  isAuthoritative: boolean;
  hasAccess: (minTier: TierId) => boolean;
};

const TierContext = createContext<TierContextValue | null>(null);

/**
 * Open Pilot: ผู้อ่านทุกคนเห็นเนื้อหาครบทั้งสามระดับ
 * เมื่อ OPEN_PILOT = false ระบบจะกลับไปใช้สิทธิ์จริงจากฐานข้อมูลตามเดิม
 * การซ่อน/แสดงบนหน้าจอเป็นเพียงการนำเสนอ สิทธิ์จริงบังคับใช้ด้วย RLS เสมอ
 */
export function DemoTierProvider({ children }: { children: ReactNode }) {
  const { profile } = useSession();
  const entitlementTier: TierId = profile?.tier ?? "pulse";
  const tier: TierId = OPEN_PILOT ? (OPEN_PILOT_TIER as TierId) : entitlementTier;

  const value = useMemo<TierContextValue>(
    () => ({
      tier,
      isAuthoritative: OPEN_PILOT ? true : Boolean(profile),
      hasAccess: (minTier: TierId) =>
        OPEN_PILOT ? true : TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(minTier),
    }),
    [tier, profile],
  );

  return <TierContext.Provider value={value}>{children}</TierContext.Provider>;
}

export function useDemoTier() {
  const ctx = useContext(TierContext);
  if (!ctx) {
    throw new Error("useDemoTier must be used within DemoTierProvider");
  }
  return ctx;
}
