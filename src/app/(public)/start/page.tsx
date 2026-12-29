"use client";

import { Suspense, useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { clearQuizDraft } from "@/lib/quizDraft";
import Moon from "@/components/Moon";
import StopHaramLogo from "@/components/brand/StopHaramLogo";
import { setState } from "@/lib/authState";
import { clearDecouverteSeen } from "@/lib/decouverteStorage";
import { resetTemptationStats } from "@/lib/temptationStats";
import { clearDefiDaysStatus } from "@/lib/defiDaysStatus";
import { setPendingGift } from "@/lib/pending";
import { useAuthStatus } from "@/components/auth/AuthProvider";

const bgStyle1 = {
  background:
    "var(--sky)",
};

const bgStyle2 = {
  background:
    "var(--sky)",
};

type OfferStatus = "none" | "checking" | "valid" | "invalid" | "error";

function StartCarousel() {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuthStatus();
  const searchParams = useSearchParams();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [slideIndex, setSlideIndex] = useState(0);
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

  const goToSlide = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
    setSlideIndex(index);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setSlideIndex(Math.min(index, 1));
  };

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
    <div className="relative min-h-[100dvh] w-full overflow-hidden pb-[env(safe-area-inset-bottom,0px)]">
      {/* Carousel scroll container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        data-start-carousel
        className="flex h-[100dvh] w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth overscroll-contain"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-x",
        }}
      >
        <style>{`
          [data-start-carousel]::-webkit-scrollbar {
            display: none;
          }
        `}</style>

        {/* Slide 1 : Logo + effet miroir — scrollable sur petit écran pour voir le bouton Suivant */}
        <section
          className="relative flex min-h-full min-w-full shrink-0 snap-start snap-always flex-col items-center justify-center px-6 py-8 pb-28 text-white overflow-y-auto"
          style={bgStyle1}
          aria-label="Page 1 sur 2"
        >
          <div className="relative z-10 flex flex-col items-center text-center min-h-0 flex-1 justify-center">
            <div className="relative">
              <Moon part={0.12} className="moon-rise mx-auto mb-7 h-36 w-36 drop-shadow-[0_0_44px_rgba(247,232,192,0.28)]" />
              <StopHaramLogo size={200} variant="dark" className="mx-auto" />
            </div>
            <p className="mt-6 max-w-[280px] text-center text-base leading-relaxed text-white/95 sm:text-lg">
              Un pas à la fois.
              <br />
              Réfléchir avant de rechuter.
            </p>
            <p className="mt-6 text-sm font-medium tracking-wide text-white/70">
              Un accompagnement discret et bienveillant
            </p>
            <button
              type="button"
              onClick={() => goToSlide(1)}
              className="mt-8 flex w-full max-w-[280px] items-center justify-center gap-2 rounded-2xl bg-moon py-3.5 text-base font-semibold text-ink shadow-lg transition-colors hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              Suivant
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </section>

        {/* Slide 2 : Bienvenue — scrollable + padding bas pour ne pas tronquer les boutons sur mobile */}
        <section
          className="relative flex min-h-full min-w-full shrink-0 snap-start snap-always flex-col overflow-y-auto overflow-x-hidden text-white"
          style={bgStyle2}
          aria-label="Page 2 sur 2"
        >
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {[...Array(24)].map((_, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-white"
                style={{
                  width: i % 3 === 0 ? "2px" : "1px",
                  height: i % 3 === 0 ? "2px" : "1px",
                  top: `${4 + (i * 37) % 62}%`,
                  left: `${(i * 53) % 97}%`,
                  opacity: 0.3 + (i % 5) * 0.1,
                }}
              />
            ))}
          </div>
          <Moon part={0.55} className="moon-rise absolute -right-12 top-[30%] h-56 w-56 drop-shadow-[0_0_44px_rgba(247,232,192,0.28)]" />

          <div className="relative z-30 flex flex-1 flex-col px-6 pt-10 pb-28 min-h-0">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Bienvenue !</h1>
            {offerStatus === "valid" && (
              <div className="mt-3 rounded-xl bg-emerald-500/20 px-4 py-3">
                <p className="text-emerald-200 font-semibold text-sm">
                  {giftPlan === "annual" ? "Un an offert !" : "1 mois offert !"}
                </p>
                <p className="text-white/90 text-xs mt-1">
                  Un proche t&apos;offre StopHaram. Réponds au quiz, puis entre ton email pour activer ton cadeau.
                </p>
              </div>
            )}
            {(offerStatus === "invalid" || offerStatus === "error") && (
              <p className="mt-3 rounded-xl bg-raised px-4 py-3 text-amber-200 text-sm">
                {offerStatus === "invalid"
                  ? "Ce lien cadeau n'est pas valable ou a déjà été utilisé."
                  : "On n'a pas pu vérifier ton cadeau. Recharge la page pour réessayer."}
              </p>
            )}
            <p className={`max-w-[320px] text-base leading-relaxed text-white/95 sm:text-lg ${offerStatus === "valid" ? "mt-4" : "mt-3"}`}>
              Commençons par mieux te connaître pour t&apos;accompagner pas à pas.
            </p>
            <div className="mt-auto flex max-w-[420px] flex-col gap-3 pt-8 pb-6">
              <button
                type="button"
                onClick={handleCommencer}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-moon py-3.5 text-base font-semibold text-ink shadow-lg transition-colors hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                {isAuthenticated ? "Activer mon cadeau" : "Commencer le quiz"}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
              <Link href="/login" className="py-2 text-center text-sm text-white/80 underline underline-offset-2 hover:text-white">
                J&apos;ai déjà un compte
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* Indicateur de page fixe en bas — au-dessus de la barre système mobile */}
      <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 gap-2">
        <button
          type="button"
          onClick={() => goToSlide(0)}
          className={`h-1.5 w-1.5 rounded-full transition-colors ${slideIndex === 0 ? "bg-white" : "bg-white/40"}`}
          aria-label="Aller à la page 1"
        />
        <button
          type="button"
          onClick={() => goToSlide(1)}
          className={`h-1.5 w-1.5 rounded-full transition-colors ${slideIndex === 1 ? "bg-white" : "bg-white/40"}`}
          aria-label="Aller à la page 2"
        />
      </div>
    </div>
  );
}

export default function StartPage() {
  return (
    <Suspense fallback={null}>
      <StartCarousel />
    </Suspense>
  );
}
