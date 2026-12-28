"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useNav } from "@/lib/nav";
import GiftLink from "@/components/GiftLink";
import StopHaramLogo from "@/components/brand/StopHaramLogo";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import { appEntry } from "@/lib/authState";
import { setPendingSession } from "@/lib/pending";

type State =
  | { step: "checking" }
  | { step: "gift"; url: string }
  | { step: "problem"; message: string };

function SuccessContent() {
  const router = useRouter();
  const nav = useNav();
  const sessionId = useSearchParams().get("session_id") ?? "";
  const { user, loading, refreshAccess } = useAuthStatus();
  const [state, setState] = useState<State>({ step: "checking" });
  const isSignedIn = !!user;

  const check = useCallback(async () => {
    setState({ step: "checking" });
    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (!res.ok) return setState({ step: "problem", message: data.error });
      if (!data.paid) {
        return setState({ step: "problem", message: "Le paiement n'est pas encore confirmé. Réessaie dans une minute." });
      }
      if (data.type === "gift") return setState({ step: "gift", url: data.url });

      setPendingSession(sessionId);
      if (isSignedIn) {
        await refreshAccess();
        nav.enter(appEntry());
      } else {
        router.replace(`/login?paiement=ok${data.email ? `&email=${encodeURIComponent(data.email)}` : ""}`);
      }
    } catch {
      setState({ step: "problem", message: "Pas de connexion internet. Réessaie." });
    }
  }, [sessionId, isSignedIn, refreshAccess, router, nav]);

  useEffect(() => {
    if (!loading) void check();
  }, [loading, check]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a1f12] to-[#0a1c2e] text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col items-center justify-center px-6 py-12">
        <StopHaramLogo size={120} variant="dark" className="block mb-6" />
        {state.step === "checking" && <p className="text-white/70 text-sm">Vérification du paiement…</p>}
        {state.step === "gift" && (
          <>
            <h1 className="text-xl font-bold mb-3">Paiement confirmé ✅</h1>
            <GiftLink url={state.url} />
            <button type="button" onClick={() => router.replace("/home")} className="mt-6 text-white/70 text-sm underline">
              Retour à l&apos;app
            </button>
          </>
        )}
        {state.step === "problem" && (
          <>
            <p className="text-amber-200 text-sm text-center mb-4">{state.message}</p>
            <button type="button" onClick={() => void check()} className="w-full rounded-xl bg-white py-3 text-gray-900 font-semibold text-sm">
              Réessayer
            </button>
            <a href="mailto:contact.stopharam@gmail.com" className="mt-4 text-white/70 text-sm underline">
              Nous écrire
            </a>
          </>
        )}
      </div>
    </main>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={null}>
      <SuccessContent />
    </Suspense>
  );
}
