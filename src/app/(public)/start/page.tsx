"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clearQuizDraft } from "@/lib/quizDraft";
import Etape from "@/components/Etape";
import { BTN } from "@/components/ui";
import Moon from "@/components/Moon";
import StopHaramLogo from "@/components/brand/StopHaramLogo";
import { setState } from "@/lib/authState";
import { clearDecouverteSeen } from "@/lib/decouverteStorage";
import { resetTemptationStats } from "@/lib/temptationStats";
import { clearDefiDaysStatus } from "@/lib/defiDaysStatus";
import { setPendingGift } from "@/lib/pending";
import { useAuthStatus } from "@/components/auth/AuthProvider";

type OfferStatus = "none" | "checking" | "valid" | "invalid" | "error";

function StartScreen() {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuthStatus();
  const searchParams = useSearchParams();
  const [giftPlan, setGiftPlan] = useState<"monthly" | "annual" | null>(null);
  const [offerStatus, setOfferStatus] = useState<OfferStatus>("checking");

  useEffect(() => {
    const code = searchParams.get("offer")?.trim();
    if (!code) {
      setOfferStatus("none");
      return;
    }
    setOfferStatus("checking");
    fetch("/api/gift/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { valid: boolean; plan?: "monthly" | "annual" };
        if (data.valid && data.plan) {
          setPendingGift(code);
          setGiftPlan(data.plan);
          setOfferStatus("valid");
        } else {
          setOfferStatus("invalid");
        }
      })
      .catch(() => setOfferStatus("error"));
  }, [searchParams]);

  const handleCommencer = () => {
    // Déjà abonné(e) avec un cadeau en main : il s'ajoute au compte.
    if (isAuthenticated) {
      window.location.href = "/login";
      return;
    }
    clearQuizDraft();
    clearDecouverteSeen();
    resetTemptationStats();
    clearDefiDaysStatus();
    setState({
      onboardingComplete: false,
      lastRoute: undefined,
      startDate: undefined,
      dayCount: 0,
      relapse: undefined,
    });
    router.push("/profile");
  };

  if (loading || offerStatus === "checking") {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center sky text-white px-6">
        <StopHaramLogo size={140} variant="dark" className="block mb-6" />
        <p className="text-white/70 text-sm">Chargement…</p>
      </div>
    );
  }

  return (
    <Etape
      id="accueil"
      center
      footer={
        <>
          <button type="button" onClick={handleCommencer} className={BTN}>
            {isAuthenticated ? "Activer mon cadeau" : "Commencer le quiz"}
          </button>
          <Link href="/login" className="mt-1 flex min-h-11 items-center justify-center text-sm text-white/80">
            J&apos;ai déjà un compte
          </Link>
        </>
      }
    >
      <div className="flex flex-col items-center text-center">
        <Moon part={0.12} className="moon-rise mb-9 h-44 w-44 drop-shadow-[0_0_54px_rgba(247,232,192,0.3)]" />
        <StopHaramLogo size={230} variant="dark" />
        <h1 className="mt-6 text-lg leading-relaxed">
          Un pas à la fois.
          <br />
          Réfléchir avant de rechuter.
        </h1>
        {offerStatus === "valid" ? (
          <div className="mt-6 w-full rounded-3xl bg-emerald-500/20 px-5 py-4">
            <p className="font-semibold text-emerald-200">{giftPlan === "annual" ? "Un an offert !" : "1 mois offert !"}</p>
            <p className="mt-1 text-sm leading-relaxed text-white/90">
              Un proche t&apos;offre StopHaram. Réponds au quiz, puis entre ton email pour activer ton cadeau.
            </p>
          </div>
        ) : offerStatus === "none" ? (
          <p className="mt-3 max-w-[300px] text-sm leading-relaxed text-white/70">
            Un accompagnement discret et bienveillant. Commençons par mieux te connaître.
          </p>
        ) : (
          <p className="mt-6 w-full rounded-3xl bg-card px-5 py-4 text-sm leading-relaxed text-amber-200">
            {offerStatus === "invalid"
              ? "Ce lien cadeau n'est pas valable ou a déjà été utilisé."
              : "On n'a pas pu vérifier ton cadeau. Recharge la page pour réessayer."}
          </p>
        )}
      </div>
    </Etape>
  );
}

export default function StartPage() {
  return (
    <Suspense fallback={null}>
      <StartScreen />
    </Suspense>
  );
}
