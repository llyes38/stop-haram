"use client";

import Etape from "@/components/Etape";
import { BTN } from "@/components/ui";
import { useRouter } from "next/navigation";
import { useNav, useUrlStep } from "@/lib/nav";

type Screen = {
  title: string;
  text: string;
  rappel: string;
  /** Nom d'Allah en rapport avec la slide — pour montrer l'accompagnement */
  asmaAllah: string;
  asmaAllahAr: string;
};

const SCREENS: Screen[] = [
  {
    title: "Bienvenue sur StopHaram",
    text: "Introspection, reprendre le contrôle, avancer pas à pas.\nDiscret et bienveillant.",
    rappel: "Allah ouvre toujours une porte : chaque retour compte.",
    asmaAllah: "Al-Fattâh — Celui qui ouvre",
    asmaAllahAr: "ٱلْفَتَّاحُ",
  },
  {
    title: "Rééduque ton nafs",
    text: "Des exercices simples pour remplacer l'automatisme par un choix.\nMoins d'impulsivité, plus de maîtrise.",
    rappel: "Le cœur se nourrit de ce qu'on répète.",
    asmaAllah: "Al-Hakîm — Le Sage",
    asmaAllahAr: "ٱلْحَكِيمُ",
  },
  {
    title: "Continue d'avancer",
    text: "Un suivi quotidien te rappelle ton intention et t'aide à tenir.\nRégularité, pas perfection.",
    rappel: "Ne te décourage pas : la progression se fait par étapes.",
    asmaAllah: "Al-Hâdî — Le Guide",
    asmaAllahAr: "ٱلْهَادِي",
  },
  {
    title: "Anticipe la tentation",
    text: "Reconnais tes déclencheurs et prépare des protections\navant que la tentation arrive.",
    rappel: "Fuir la tentation au début est plus facile que lutter au milieu.",
    asmaAllah: "Al-Hafîz — Le Protecteur",
    asmaAllahAr: "ٱلْحَفِيظُ",
  },
  {
    title: "Comprends tes forces et tes faiblesses",
    text: "Comprends tes forces et faiblesses.\nSuis ta progression, bâtis une discipline stable.",
    rappel: "Le vrai combat est intérieur : il se gagne avec patience.",
    asmaAllah: "Al-Qawiyy — Le Fort",
    asmaAllahAr: "ٱلْقَوِيُّ",
  },
  {
    title: "Améliore ta vie, pas à pas",
    text: "En reprenant le contrôle, tu gagnes en paix intérieure,\nen énergie et en sérénité.",
    rappel: "Chaque pas vers Allah est précieux, même petit.",
    asmaAllah: "As-Salâm — La Paix",
    asmaAllahAr: "ٱلسَّلَامُ",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const nav = useNav();
  const { value, open, close } = useUrlStep("ecran");
  const currentIndex = Math.min(SCREENS.length, Math.max(1, Number(value) || 1)) - 1;
  const screen = SCREENS[currentIndex];
  const isLast = currentIndex === SCREENS.length - 1;

  const handleNext = () => {
    if (isLast) {
      router.push("/testimonials");
    } else {
      open(String(currentIndex + 2));
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      close(currentIndex > 1 ? String(currentIndex) : null);
    } else {
      nav.back("/awareness");
    }
  };

  const [name, meaning] = screen.asmaAllah.split(" — ");

  return (
    <Etape
      id={String(currentIndex)}
      part={0.83 + currentIndex * 0.015}
      onBack={handleBack}
      onSkip={() => router.push("/testimonials")}
      onSwipeNext={handleNext}
      onSwipeBack={handleBack}
      footer={<button type="button" onClick={handleNext} className={BTN}>{isLast ? "Continuer" : "Suivant"}</button>}
      center
    >
      {/* Un nom d'Allah par écran, pour montrer qu'Il accompagne. */}
      <div className="mb-10 text-center">
        <p className="text-6xl leading-[1.5] text-moon" dir="rtl" lang="ar">{screen.asmaAllahAr}</p>
        <p className="mt-1 text-lg font-semibold text-moon">{name}</p>
        <p className="text-sm text-white/70">{meaning}</p>
      </div>
      <h1 className="mb-3 text-balance text-center text-[26px] font-bold leading-[1.2]">{screen.title}</h1>
      <p className="mb-6 text-balance text-center leading-relaxed text-white/85">{screen.text.replace(/\n/g, " ")}</p>
      <p className="mx-auto max-w-[320px] text-balance text-center text-sm leading-relaxed text-white/70">{screen.rappel}</p>
    </Etape>
  );
}
