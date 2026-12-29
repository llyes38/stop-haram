"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useNav } from "@/lib/nav";
import { updateLastRoute } from "@/lib/authState";
import { ANNUAL_PRICE, MONTHLY_PRICE, formatPrice } from "@/lib/pricing";
import { getUser, saveUser } from "@/lib/storage";
import Etape, { Question } from "@/components/Etape";
import Icon from "@/components/Icon";
import { BTN } from "@/components/ui";
import StopHaramLogo from "@/components/brand/StopHaramLogo";

const MONTHLY_EQUIVALENT = Math.floor((ANNUAL_PRICE / 12) * 100) / 100;

type Plan = "monthly" | "annual";

const AVANTAGES = [
  { icon: "🤝", title: "Trouve ta communauté", text: "Un espace bienveillant pour avancer." },
  { icon: "🎯", title: "Suis tes progrès", text: "Visualise ta progression au quotidien." },
  { icon: "🔥", title: "Garde ta série", text: "Chaque jour compte. Ne lâche rien." },
  { icon: "🔔", title: "Tout en un lieu", text: "Rappels, invocations, suivi. Une seule app." },
];

function CheckoutContent() {
  const router = useRouter();
  const nav = useNav();
  const searchParams = useSearchParams();
  const isOffrir = searchParams.get("mode") === "offrir";
  const [plan, setPlan] = useState<Plan>("annual");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    updateLastRoute("/checkout");
  }, []);

  const handlePay = async () => {
    setCheckoutError(null);
    setLoading(true);
    const forfait: "mensuel" | "annuel" = plan === "annual" ? "annuel" : "mensuel";
    if (!isOffrir) {
      const u = getUser();
      if (u) saveUser({ ...u, profileInfo: { ...u.profileInfo, forfait } });
    }
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: plan === "annual" ? "annual" : "monthly",
          ...(isOffrir && { mode: "offrir" }),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.alreadyActive) {
        router.replace("/home");
        return;
      }
      setCheckoutError(data.error ?? "Le paiement n'a pas pu s'ouvrir. Réessaie.");
      setLoading(false);
    } catch {
      setCheckoutError("Erreur réseau. Réessaie.");
      setLoading(false);
    }
  };

  const offres = isOffrir
    ? ([
        ["annual", "Offre annuelle", "12 mois pour ton proche", formatPrice(ANNUAL_PRICE), ""],
        ["monthly", "1 mois", "1 mois pour ton proche", formatPrice(MONTHLY_PRICE), ""],
      ] as const)
    : ([
        ["annual", "Annuel", `12 mois · ${formatPrice(ANNUAL_PRICE)}`, formatPrice(MONTHLY_EQUIVALENT), "-50 %"],
        ["monthly", "Mensuel", "Résiliable à tout moment", formatPrice(MONTHLY_PRICE), ""],
      ] as const);

  return (
    <Etape
      id="paiement"
      footer={
        <>
          {checkoutError && <p role="alert" className="mb-3 text-center text-sm text-amber-200">{checkoutError}</p>}
          <button type="button" onClick={handlePay} disabled={loading} className={BTN}>
            {loading
              ? "Redirection…"
              : isOffrir
                ? plan === "annual"
                  ? "Offrir l'offre annuelle"
                  : "Offrir 1 mois"
                : plan === "annual"
                  ? "Profiter de l'offre annuelle"
                  : "S'abonner mensuellement"}
          </button>
          <p className="mt-2 text-center text-xs text-white/70">
            {isOffrir ? "Paiement unique · Paiement sécurisé" : "Renouvelé automatiquement · Annulable à tout moment"}
          </p>
          <Link href="/login" className="flex min-h-11 items-center justify-center text-sm text-white/70">
            J&apos;ai déjà un abonnement
          </Link>
        </>
      }
    >
      <div className="mb-5 flex items-center justify-between">
        <StopHaramLogo size={130} variant="dark" />
        <button
          type="button"
          onClick={() => nav.back(isOffrir ? "/parcours" : "/plan")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/90"
          aria-label="Fermer"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
      </div>

      <Question
        title={isOffrir ? "Offre StopHaram à un proche" : "Commence ton parcours"}
        note={isOffrir ? "Celui qui participe à une bonne œuvre aura la même récompense." : undefined}
      />

      <ul className="mb-6 space-y-3.5">
        {AVANTAGES.map((a) => (
          <li key={a.title} className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-card text-moon"><Icon e={a.icon} /></span>
            <span>
              <span className="block text-[15px] font-semibold">{a.title}</span>
              <span className="block text-sm text-white/70">{a.text}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="space-y-3">
        {offres.map(([id, name, note, price, badge]) => (
          <button
            key={id}
            type="button"
            aria-pressed={plan === id}
            onClick={() => setPlan(id)}
            className={`flex min-h-[72px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition active:scale-[0.985] ${plan === id ? "bg-raised ring-2 ring-moon" : "bg-card"}`}
          >
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${plan === id ? "bg-moon" : "border-2 border-white/25"}`}>
              {plan === id && <span className="h-2 w-2 rounded-full bg-ink" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-base font-semibold">
                {name}
                {badge && <span className="rounded-full bg-moon px-2 py-0.5 text-xs font-semibold text-ink">{badge}</span>}
              </span>
              <span className="block text-xs text-white/65">{note}</span>
            </span>
            <span className="shrink-0 text-xl font-bold">
              {price}
              {!isOffrir && <span className="text-sm font-normal text-white/75">/mois</span>}
            </span>
          </button>
        ))}
      </div>
    </Etape>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutContent />
    </Suspense>
  );
}
