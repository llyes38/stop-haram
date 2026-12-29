"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useNav } from "@/lib/nav";
import Link from "next/link";
import { updateLastRoute } from "@/lib/authState";
import { hasLocalAccess } from "@/lib/access";
import { ANNUAL_PRICE, MONTHLY_PRICE, formatPrice } from "@/lib/pricing";
import Etape, { Question } from "@/components/Etape";
import Moon from "@/components/Moon";
import { BTN } from "@/components/ui";
import StopHaramLogo from "@/components/brand/StopHaramLogo";

const YEARLY_FULL = MONTHLY_PRICE * 12;
const MONTHLY_EQUIVALENT = Math.floor((ANNUAL_PRICE / 12) * 100) / 100;
const DISCOUNT_PERCENT = Math.round((1 - ANNUAL_PRICE / YEARLY_FULL) * 100);

export default function OfferPage() {
  const router = useRouter();
  const nav = useNav();
  const [alreadyPaid, setAlreadyPaid] = useState(false);

  useEffect(() => {
    updateLastRoute("/offer");
    if (hasLocalAccess()) {
      setAlreadyPaid(true);
    }
  }, []);

  const handleClaim = async () => {
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "annual" }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.url) {
        window.location.href = data.url;
        return;
      }
    } catch {
      // La page suivante permet de réessayer et affiche l'erreur.
    }
    router.push("/checkout");
  };

  const handleClose = () => {
    nav.back("/plan");
  };

  return (
    <Etape
      id="offre"
      footer={
        alreadyPaid ? (
          <Link href="/home" className={`${BTN} flex items-center justify-center`}>Aller à l&apos;app</Link>
        ) : (
          <>
            <button type="button" onClick={handleClaim} className={BTN}>Profiter de l&apos;offre</button>
            <p className="mt-2 text-center text-xs text-white/70">Annulable à tout moment · Reprends le contrôle</p>
            <Link href="/login" className="flex min-h-11 items-center justify-center text-sm text-white/70">J&apos;ai déjà un abonnement</Link>
          </>
        )
      }
    >
      <div className="mb-5 flex items-center justify-between">
        <StopHaramLogo size={130} variant="dark" />
        <button type="button" onClick={handleClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/90" aria-label="Fermer">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
      </div>

      {alreadyPaid ? (
        <Question title="Tu as déjà accès" />
      ) : (
        <div className="flex flex-1 flex-col justify-center text-center">
          <div className="relative mx-auto mb-7 flex h-52 w-52 items-center justify-center">
            <Moon part={1} className="moon-rise absolute inset-0 h-full w-full drop-shadow-[0_0_54px_rgba(247,232,192,0.4)]" />
            <p className="relative text-ink">
              <span className="block text-5xl font-bold">-{DISCOUNT_PERCENT} %</span>
              <span className="text-sm font-semibold">de réduction</span>
            </p>
          </div>
          <h1 className="text-[26px] font-bold">Offre annuelle</h1>
          <p className="mb-6 mt-1 text-white/75">Donne-toi une année pour changer.</p>
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-raised px-4 py-4 text-left ring-2 ring-moon">
            <div>
              <p className="font-semibold">Annuel</p>
              <p className="text-sm text-white/65">{formatPrice(ANNUAL_PRICE)} au lieu de <s>{formatPrice(YEARLY_FULL)}</s></p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">{formatPrice(MONTHLY_EQUIVALENT)}<span className="text-sm font-normal text-white/75">/mois</span></p>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/65">Par rapport à 12 mois payés au mois.</p>
        </div>
      )}
    </Etape>
  );
}
