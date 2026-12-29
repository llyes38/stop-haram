"use client";

import Etape from "@/components/Etape";
import Moon from "@/components/Moon";
import { BTN } from "@/components/ui";
import { useRouter } from "next/navigation";
import { useNav, useUrlStep } from "@/lib/nav";

const SCREENS = [
  {
    title: "Les péchés répétés fragilisent les relations",
    text: "Quand une mauvaise habitude s'installe,\nelle éloigne des autres, crée des tensions\net affaiblit les liens sincères.",
    citation: "« Le musulman est celui dont les musulmans sont à l'abri de sa langue et de sa main. » — Rapporté par Al-Bukhârî",
  },
  {
    title: "Le cœur s'habitue au déséquilibre",
    text: "Répéter un péché banalise l'acte.\nCe qui choquait au début devient normal,\net l'effort pour s'en éloigner diminue.",
    citation: "« Quand le serviteur commet un péché, une tache noire apparaît sur son cœur. S'il persiste, elle s'étend jusqu'à le couvrir. » — Rapporté par At-Tirmidhî",
  },
  {
    title: "La motivation et la discipline diminuent",
    text: "Beaucoup ressentent moins d'élan,\nplus de paresse, de distraction\net une difficulté à rester constant.",
    citation: "« Deux bienfaits dont beaucoup de gens sont perdants : la santé et le temps libre. » — Rapporté par Al-Bukhârî",
  },
  {
    title: "Tu te sens souvent mal sans savoir pourquoi ?",
    text: "Le péché répété alourdit le cœur,\nmême quand on ne s'en rend pas compte.\nCela crée un vide intérieur silencieux.",
    citation: "« Non ! Mais ce qu'ils ont commis a rouillé leurs cœurs. » — Sourate Al-Mutaffifîn, v.14",
  },
  {
    title: "Le retour à l'équilibre est possible",
    text: "En s'éloignant progressivement des péchés,\nle cœur s'apaise, la clarté revient\net la constance redevient possible.",
    citation: "« Dis : Ô Mes serviteurs qui avez commis des excès ! Ne désespérez pas de la miséricorde d'Allah. Car Allah pardonne tous les péchés. » — Sourate Az-Zumar, v.53",
  },
];

export default function AwarenessPage() {
  const router = useRouter();
  const nav = useNav();
  const { value, open, close } = useUrlStep("ecran");
  const index = Math.min(SCREENS.length, Math.max(1, Number(value) || 1)) - 1;
  const screen = SCREENS[index];
  const isLast = index === SCREENS.length - 1;

  const handleNext = () => {
    if (isLast) {
      router.push("/onboarding");
    } else {
      open(String(index + 2));
    }
  };

  const handleBack = () => {
    if (index > 0) close(index > 1 ? String(index) : null);
    else nav.back("/symptoms");
  };

  const [quote, source] = screen.citation.split(" — ");

  return (
    <Etape
      id={String(index)}
      part={0.73 + index * 0.02}
      onBack={handleBack}
      onSkip={() => router.push("/onboarding")}
      onSwipeNext={handleNext}
      onSwipeBack={handleBack}
      footer={<button type="button" onClick={handleNext} className={BTN}>{isLast ? "Continuer" : "Suivant"}</button>}
      center
    >
      {/* Chaque péché voile un peu plus la lune ; le retour vers Allah la rend pleine. */}
      <Moon part={isLast ? 1 : 0.62 - index * 0.17} className={`mx-auto mb-9 h-40 w-40 ${isLast ? "moon-rise drop-shadow-[0_0_54px_rgba(247,232,192,0.45)]" : ""}`} />
      <h1 className="mb-3 text-balance text-center text-[26px] font-bold leading-[1.2]">{screen.title}</h1>
      <p className="mb-6 text-balance text-center leading-relaxed text-white/85">{screen.text.replace(/\n/g, " ")}</p>
      <figure className="rounded-3xl bg-card px-5 py-4">
        <blockquote className="text-[15px] leading-relaxed text-white/95">{quote}</blockquote>
        <figcaption className="mt-2 text-xs text-moon">{source}</figcaption>
      </figure>
    </Etape>
  );
}
