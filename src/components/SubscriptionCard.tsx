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
    <div>
      <h2 className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-3">Mon abonnement</h2>
      <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-4">
        <p className="font-medium text-white/90 text-sm">
          {isGift ? "Cadeau" : access.plan === "annual" ? "Abonnement annuel" : "Abonnement mensuel"}
        </p>
        {detail && <p className={`mt-1 text-sm ${access.paymentIssue ? "text-amber-200" : "text-white/70"}`}>{detail}</p>}
        {!isGift && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void openPortal()}
            className="mt-3 w-full rounded-xl bg-white/10 border border-white/20 py-2.5 text-sm font-medium hover:bg-white/15 disabled:opacity-60"
          >
            {busy ? "Ouverture…" : access.cancelAtPeriodEnd ? "Gérer mon abonnement" : "Gérer ou résilier"}
          </button>
        )}
        {error && <p role="alert" className="mt-2 text-amber-200 text-sm">{error}</p>}
      </div>
    </div>
  );
}
