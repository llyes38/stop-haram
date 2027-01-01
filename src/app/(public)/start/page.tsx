"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clearQuizDraft } from "@/lib/quizDraft";
import Etape from "@/components/Etape";
import { BTN } from "@/components/ui";
import Icon from "@/components/Icon";
import { JoursDefi, LuneDefi, useDefiRejoue } from "@/components/PromesseLune";
import StopHaramLogo from "@/components/brand/StopHaramLogo";
import { appEntry, setState } from "@/lib/authState";
import { clearDecouverteSeen } from "@/lib/decouverteStorage";
import { resetTemptationStats } from "@/lib/temptationStats";
import { clearDefiDaysStatus } from "@/lib/defiDaysStatus";
import { setPendingGift } from "@/lib/pending";
import { useAuthStatus } from "@/components/auth/AuthProvider";

const AIDES = [
  ["🆘", "Une aide immédiate avant de craquer"],
  ["✅", "3 actions simples chaque jour"],
  ["🔒", "Discret et sans jugement"],
] as const;

type OfferStatus = "none" | "checking" | "valid" | "invalid" | "error";

function StartScreen() {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuthStatus();
  const searchParams = useSearchParams();
  const [giftPlan, setGiftPlan] = useState<"monthly" | "annual" | null>(null);
  const [trial, setTrial] = useState(false);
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
        const data = (await res.json()) as { valid: boolean; plan?: "monthly" | "annual"; trial?: boolean };
        if (data.valid && data.plan) {
          setPendingGift(code);
          setGiftPlan(data.plan);
          setTrial(!!data.trial);
          setOfferStatus("valid");
        } else {
          setOfferStatus("invalid");
        }
      })
      .catch(() => setOfferStatus("error"));
  }, [searchParams]);

  // Lien déjà utilisé par cette même personne : il sert de raccourci vers l'app.
  const reopen = !loading && isAuthenticated && offerStatus === "invalid";
  useEffect(() => {
    if (reopen) router.replace(appEntry());
  }, [reopen, router]);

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

  if (loading || reopen || offerStatus === "checking") {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center sky text-white px-6">
        <StopHaramLogo size={140} variant="dark" className="block mb-6" />
        <p className="text-white/70 text-sm">Chargement…</p>
      </div>
    );
  }

  return <Accueil isAuthenticated={isAuthenticated} offerStatus={offerStatus} giftPlan={giftPlan} trial={trial} onStart={handleCommencer} />;
}

/** La promesse d'abord : la fatigue de retomber, puis ce que l'app propose, puis un seul bouton. */
function Accueil({
  isAuthenticated,
  offerStatus,
  giftPlan,
  trial,
  onStart,
}: {
  isAuthenticated: boolean;
  offerStatus: OfferStatus;
  giftPlan: "monthly" | "annual" | null;
  trial: boolean;
  onStart: () => void;
}) {
  const day = useDefiRejoue();
  return (
    <Etape
      id="accueil"
      footer={
        <>
          <button type="button" onClick={onStart} className={`${BTN} min-h-14 text-[17px]`}>
            {isAuthenticated ? "Activer mon cadeau" : "Je veux m'en sortir"}
          </button>
          <Link href="/login" className="mt-1 flex min-h-11 items-center justify-center text-sm text-white/80">
            J&apos;ai déjà un compte
          </Link>
        </>
      }
    >
      <div className="relative flex flex-1 flex-col">
        <LuneDefi day={day} className="absolute -right-12 -top-9 h-[clamp(120px,28dvh,250px)] w-[clamp(120px,28dvh,250px)]" />
        <StopHaramLogo size={132} variant="dark" className="relative self-start" />
        <div className="mt-auto pt-[clamp(48px,17dvh,170px)]">
          <h1 className="relative text-[clamp(31px,9.4vw,38px)] font-bold leading-[1.1] tracking-[-0.03em]">
            Marre de retomber dans les mêmes péchés&nbsp;?
          </h1>
          <p className="mt-3 text-pretty text-lg font-medium leading-snug text-moon">
            30 jours pour reprendre le contrôle et te rapprocher de ton dîn.
          </p>
          <div className="mt-5">
            <JoursDefi day={day} />
          </div>
        </div>
        {offerStatus === "valid" ? (
          <div className="mt-4 w-full rounded-3xl bg-emerald-500/20 px-5 py-4">
            <p className="font-semibold text-emerald-200">{trial ? "Gratuit pour toi" : giftPlan === "annual" ? "Un an offert !" : "1 mois offert !"}</p>
            <p className="mt-1 text-sm leading-relaxed text-white/90">
              {trial
                ? "Rien à payer, pas d'email, pas de code. Réponds aux questions et entre dans l'app."
                : "Un proche t'offre StopHaram. Réponds au quiz, puis entre ton email pour activer ton cadeau."}
            </p>
          </div>
        ) : offerStatus === "none" ? (
          <ul className="mt-4 space-y-2">
            {AIDES.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-[15px] leading-snug">
                <Icon e={icon} className="h-6 w-6 text-emerald-300" />
                {text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 w-full rounded-3xl bg-card px-5 py-4 text-sm leading-relaxed text-amber-200">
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
