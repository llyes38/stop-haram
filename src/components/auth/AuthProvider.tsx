"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cacheAccess, clearCachedAccess, NO_ACCESS, readCachedAccess, type Access } from "@/lib/access";
import { clearLocalData, hasUnsavedChanges, syncNow, syncOwner } from "@/lib/cloudSync";
import { clearPending, getPendingGift, getPendingSession } from "@/lib/pending";
import { unlinkDevice } from "@/lib/pushClient";
import { supabase } from "@/lib/supabase/client";

type AuthUser = { id: string; email?: string };

type AuthContextType = {
  user: AuthUser | null;
  access: Access;
  /** true tant que la connexion et l'accès ne sont pas connus. */
  loading: boolean;
  /** Le serveur n'a pas pu répondre et on n'a pas de copie récente de l'accès. */
  accessError: boolean;
  /** Message à montrer après la connexion (ex. cadeau déjà utilisé). */
  notice: string | null;
  /** Change quand des données arrivent d'un autre appareil : les pages se rechargent. */
  dataVersion: number;
  isAuthenticated: boolean;
  isGuest: boolean;
  refreshAccess: () => Promise<void>;
  /** Renvoie false si des changements n'ont pas pu être sauvegardés. */
  signOut: (force?: boolean) => Promise<boolean>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuthStatus(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthStatus doit être utilisé dans AuthProvider");
  return ctx;
}

const PUSH_EVERY_MS = 10_000;
const PULL_AFTER_MS = 60_000;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [access, setAccess] = useState<Access>(NO_ACCESS);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const userId = user?.id ?? null;
  const activeId = useRef<string | null>(null);
  const lastSync = useRef(0);

  const sync = useCallback(async (id: string) => {
    try {
      const changed = await syncNow(id);
      if (activeId.current !== id) return;
      lastSync.current = Date.now();
      if (changed) setDataVersion((v) => v + 1);
    } catch (e) {
      // Hors connexion : les données restent sur le téléphone, on réessaiera.
      console.warn("[sauvegarde]", e);
    }
  }, []);

  const checkAccess = useCallback(async (id: string) => {
    const sessionId = getPendingSession();
    const giftCode = getPendingGift();
    try {
      const res = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, giftCode }),
      });
      if (!res.ok) throw new Error(`access ${res.status}`);
      const data = (await res.json()) as { access: Access; notice: string | null };
      if (activeId.current !== id) return;
      // Un paiement pas encore visible reste en attente pour le prochain essai.
      if (data.access.active || (giftCode && !sessionId)) clearPending();
      cacheAccess(id, data.access);
      setAccess(data.access);
      setNotice(data.notice);
      setAccessError(false);
    } catch {
      if (activeId.current !== id) return;
      const cached = readCachedAccess(id);
      setAccess(cached ?? NO_ACCESS);
      setAccessError(!cached);
    }
  }, []);

  useEffect(() => {
    const open = async (next: AuthUser | null) => {
      if (activeId.current === (next?.id ?? null) && next) {
        setUser(next);
        return;
      }
      activeId.current = next?.id ?? null;
      if (!next) {
        setUser(null);
        setAccess(NO_ACCESS);
        setLoading(false);
        return;
      }
      setLoading(true);
      setUser(next);
      await Promise.all([checkAccess(next.id), sync(next.id)]);
      if (activeId.current === next.id) setLoading(false);
    };

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED") return;
      const next = session?.user ? { id: session.user.id, email: session.user.email } : null;
      // Hors de ce rappel : Supabase bloque si on l'utilise pendant.
      setTimeout(() => {
        const owner = syncOwner();
        if (event === "INITIAL_SESSION" && !next && owner && !navigator.onLine) {
          void open({ id: owner });
        } else {
          void open(next);
        }
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [checkAccess, sync]);

  useEffect(() => {
    if (!userId || loading) return;
    const push = () => {
      if (hasUnsavedChanges()) void sync(userId);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        push();
      } else if (Date.now() - lastSync.current > PULL_AFTER_MS) {
        void sync(userId);
        void checkAccess(userId);
      }
    };
    const timer = setInterval(push, PUSH_EVERY_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", push);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", push);
    };
  }, [userId, loading, sync, checkAccess]);

  const refreshAccess = useCallback(async () => {
    if (activeId.current) await checkAccess(activeId.current);
  }, [checkAccess]);

  const signOut = useCallback(async (force = false) => {
    const id = activeId.current;
    if (id && !force) {
      // Deux passages : le premier peut être un envoi déjà en cours.
      for (let i = 0; i < 2 && hasUnsavedChanges(); i++) await syncNow(id).catch(() => {});
      if (hasUnsavedChanges()) return false;
    }
    await unlinkDevice();
    activeId.current = null;
    await supabase.auth.signOut({ scope: "local" });
    clearLocalData();
    clearCachedAccess();
    setUser(null);
    setAccess(NO_ACCESS);
    setNotice(null);
    return true;
  }, []);

  const value = useMemo(
    () => ({
      user,
      access,
      loading,
      accessError,
      notice,
      dataVersion,
      isAuthenticated: !!user && access.active,
      isGuest: !(user && access.active),
      refreshAccess,
      signOut,
    }),
    [user, access, loading, accessError, notice, dataVersion, refreshAccess, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
