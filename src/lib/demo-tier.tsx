import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { TierId } from "./foresee-data";
import { TIER_ORDER } from "./foresee-data";
import { useSession } from "./session";

type TierContextValue = {
  tier: TierId;
  /** ระดับสมาชิกจริงจากฐานข้อมูล (สิทธิ์จริงบังคับใช้ด้วย RLS บนเซิร์ฟเวอร์) */
  isAuthoritative: boolean;
  hasAccess: (minTier: TierId) => boolean;
};

const TierContext = createContext<TierContextValue | null>(null);

/**
 * ระดับสมาชิกที่ใช้แสดงผลมาจากสิทธิ์จริงในฐานข้อมูล
 * การซ่อน/แสดงบนหน้าจอเป็นเพียงการนำเสนอ สิทธิ์จริงบังคับใช้ด้วย RLS เสมอ
 */
export function DemoTierProvider({ children }: { children: ReactNode }) {
  const { profile } = useSession();
  const tier: TierId = profile?.tier ?? "pulse";

  const value = useMemo<TierContextValue>(
    () => ({
      tier,
      isAuthoritative: Boolean(profile),
      hasAccess: (minTier: TierId) => TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(minTier),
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
