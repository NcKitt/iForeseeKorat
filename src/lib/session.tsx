import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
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

const TIERS: TierId[] = ["pulse", "insight", "strategy"];

function toTier(value: unknown): TierId {
  return TIERS.includes(value as TierId) ? (value as TierId) : "pulse";
}

async function loadProfile(user: User): Promise<SessionProfile> {
  const [{ data: profile }, { data: entitlement }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("user_entitlements")
      .select("tier_id, status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  return {
    displayName: (profile?.display_name as string | null) ?? null,
    email: user.email ?? null,
    tier: toTier(entitlement?.tier_id),
    isSystemAdmin: Boolean(roles?.some((r) => (r as { role: string }).role === "system_admin")),
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<SessionProfile | null>(null);

  const applySession = async (next: Session | null) => {
    setSession(next);
    if (next?.user) {
      setProfile(await loadProfile(next.user));
    } else {
      setProfile(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      setSession(next);
      if (!next?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      void loadProfile(next.user).then((p) => {
        if (active) {
          setProfile(p);
          setLoading(false);
        }
      });
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (active) void applySession(data.session ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: SessionContextValue = {
    loading,
    session,
    user: session?.user ?? null,
    profile,
    refresh: async () => {
      const { data } = await supabase.auth.getSession();
      await applySession(data.session ?? null);
    },
    signOut: async () => {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
    },
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}
