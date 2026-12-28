"use client";

import { useState } from "react";
import { useAuthStatus } from "@/components/auth/AuthProvider";

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/** Abonnement du compte, avec l'accès à l'espace Stripe pour changer de carte ou résilier. */
export default function SubscriptionCard() {
  const { access } = useAuthStatus();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!access.active) return null;

  const isGift = access.source === "gift";
  const end = access.endsAt ? longDate(access.endsAt) : null;
  const detail = access.paymentIssue
    ? "Ton dernier paiement n'est pas passé. Mets à jour ta carte pour garder ton accès."
    : !end
      ? null
      : isGift
        ? `Offert jusqu'au ${end}. Rien ne sera débité.`
        : access.cancelAtPeriodEnd
          ? `Résilié. Tu gardes ton accès jusqu'au ${end}.`
          : `Prochain paiement le ${end}.`;

  const openPortal = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error);
    } catch {
      setError("Pas de connexion internet. Réessaie.");
    }
    setBusy(false);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">{isGift ? "Accès offert" : access.plan === "annual" ? "Abonnement annuel" : "Abonnement mensuel"}</h2>
          {detail && <p className={`text-xs ${access.paymentIssue ? "text-amber-200" : "text-white/70"}`}>{detail}</p>}
        </div>
        {!isGift && (
          <button type="button" disabled={busy} onClick={() => void openPortal()} className="min-h-10 shrink-0 rounded-xl bg-white/10 px-3 text-xs font-semibold disabled:opacity-60">
            {busy ? "Ouverture…" : access.cancelAtPeriodEnd ? "Gérer" : "Gérer ou résilier"}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-amber-200">{error}</p>}
    </div>
  );
}
