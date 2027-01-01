"use client";

import Icon from "@/components/Icon";
import { useEffect, useState } from "react";
import Etape, { Question } from "@/components/Etape";
import Moon from "@/components/Moon";
import { BTN, CARD, Chevron, Fold } from "@/components/ui";
import { useRouter } from "next/navigation";
import { hasLocalAccess } from "@/lib/access";
import { getPendingGift } from "@/lib/pending";
import { updateLastRoute } from "@/lib/authState";

type Profile = {
  firstName?: string;
  age?: number;
};

function getFirstNameFromProfile(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("stopharam_profile");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Profile;
    const name = typeof parsed.firstName === "string" ? parsed.firstName.trim() : "";
    if (!name) return null;
    // Sécurise un peu l’affichage (1er mot, capitalisé)
    const [firstWord] = name.split(/\s+/);
    if (!firstWord) return null;
    return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  } catch {
    return null;
  }
}

function getObjectiveDate(): string {
  try {
    const now = new Date();
    // Objectif dans ~90 jours
    const target = new Date(now);
    target.setDate(target.getDate() + 90);
    return target.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Dans quelques mois";
  }
}

const INCLUS = [
  "Un parcours quotidien (5 à 10 min)",
  "Des rappels adaptés à tes moments à risque",
  "Un système anti-rechute immédiat",
  "Un suivi clair de tes progrès",
  "Un accompagnement discret et bienveillant",
];

export default function PlanPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState<string | null>(null);
  const [gift, setGift] = useState(false);
  const [objectiveDate, setObjectiveDate] = useState<string>(() => getObjectiveDate());

  useEffect(() => {
    if (hasLocalAccess()) {
      router.replace("/home");
      return;
    }
    updateLastRoute("/plan");
    setGift(!!getPendingGift());
    setFirstName(getFirstNameFromProfile());
  }, [router]);

  const title = firstName
    ? `${firstName}, nous avons créé ton plan personnalisé.`
    : "Nous avons créé ton plan personnalisé.";

  const handleUnlock = () => {
    router.push(getPendingGift() ? "/login" : "/checkout");
  };

  const handleBismillah = () => {
    router.push("/offer");
  };

  return (
    <Etape
      id="plan"
      part={1}
      back="/objectives"
      footer={
        <>
          <button type="button" onClick={handleUnlock} className={BTN}>{gift ? "Entrer gratuitement" : "Débloquer mon parcours"}</button>
          <p className="mt-2 text-center text-xs text-white/65">{gift ? "Gratuit, rien à payer" : "Paiement discret, annulable à tout moment"}</p>
        </>
      }
    >
      <Question title={title} note="Bismillah. Tu as fait un pas sincère. Ce pas compte." />

      <section className={`${CARD} mb-3 flex items-center gap-4 px-4 py-4`}>
        <Moon part={1} className="h-14 w-14 shrink-0 drop-shadow-[0_0_18px_rgba(247,232,192,0.35)]" />
        <div className="min-w-0">
          <p className="text-sm text-white/75">Tu reprends le contrôle d’ici :</p>
          <p className="text-xl font-bold text-moon">{objectiveDate}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-white/65">Allah facilite à celui qui avance avec une intention sincère.</p>
        </div>
      </section>

      {!gift && <button type="button" onClick={handleBismillah} className="mb-3 flex min-h-[60px] w-full items-center gap-3 rounded-3xl bg-raised px-4 text-left active:brightness-125">
        <Icon e="🎁" className="h-7 w-7 text-moon" />
        <span className="flex-1">
          <span className="block font-semibold">Bismillah</span>
          <span className="block text-sm text-moon">-50 % sur l&apos;abonnement annuel</span>
        </span>
        <Chevron />
      </button>}

      <section className={`${CARD} mb-3 px-4 py-4`}>
        <h2 className="mb-3 font-semibold">Ce que ton plan inclut</h2>
        <ul className="space-y-2.5 text-sm text-white/90">
          {INCLUS.map((item) => (
            <li key={item} className="flex items-center gap-3">
              <Icon e="✅" weight="fill" className="h-5 w-5 text-emerald-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-white/65">Ton plan est établi selon la science islamique, le Coran et la Sunna. Tu avances à ton rythme, l’essentiel, c’est la constance.</p>
      </section>

      <div className="space-y-3">
        <Fold title="La maîtrise de soi" icon="🧘" note="Plus fort. Plus pur. Plus serein.">
          <p className="mb-3 text-sm leading-relaxed text-white/85">
            Deviens la meilleure version de toi-même avec StopHaram. Ce parcours n’est pas une promesse vide. C’est une méthode simple, progressive et alignée avec tes valeurs.
          </p>
          <ul className="space-y-2.5 text-sm text-white/90">
            {([["🔒", "Construis une maîtrise de toi, même quand tu es seul"], ["👤", "Deviens plus confiant, sans arrogance"], ["😊", "Remplis tes journées de fierté plutôt que de regret"]] as const).map(([icon, text]) => (
              <li key={text} className="flex items-center gap-3"><Icon e={icon} className="h-6 w-6 text-moon" /><span>{text}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-white/75">« La vraie force n’est pas de vaincre les autres, mais de se maîtriser au moment de la tentation. »</p>
        </Fold>
        <Fold title="Témoignage" icon="⭐">
          <p className="text-sm leading-relaxed text-white/90">« Tout ce temps, mon anxiété venait de la honte silencieuse. Aujourd’hui, je veux reprendre le contrôle. »</p>
          <p className="mt-2 text-xs text-white/60">Témoignage anonyme, StopHaram</p>
        </Fold>
        <Fold title="Rappel" icon="💚">
          <p className="text-sm leading-relaxed text-white/85">Allah n’attend pas la perfection. Il aime celui qui revient, encore et encore. Chaque chute peut devenir un tournant, si tu n’abandonnes pas.</p>
        </Fold>
      </div>
      <p className="mt-5 text-center text-xs leading-relaxed text-white/60">StopHaram n’est pas un jugement. C’est un chemin. Tu n’es pas seul.</p>
    </Etape>
  );
}
