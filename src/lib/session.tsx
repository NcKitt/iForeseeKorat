import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { TierId } from "./foresee-data";

export type SessionProfile = {
  displayName: string | null;
  email: string | null;
  tier: TierId;
  isSystemAdmin: boolean;
};

type SessionContextValue = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: SessionProfile | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Open Pilot is public and login-free — the site reads from our self-hosted API,
 * not Supabase. No auth session exists here, so this provider is a static
 * anonymous context. Content visibility is handled by Open Pilot, not per-user auth.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const value = useMemo<SessionContextValue>(
    () => ({
      loading: false,
      session: null,
      user: null,
      profile: null,
      refresh: async () => {},
      signOut: async () => {},
    }),
    [],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}
