"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNav } from "@/lib/nav";
import { hasLocalAccess } from "@/lib/access";
import { updateLastRoute } from "@/lib/authState";
import Etape, { Question } from "@/components/Etape";
import { BTN, CARD, Fold } from "@/components/ui";
import ShareCard from "@/components/ShareCard";
import { APP_URL } from "@/lib/share";
import { awardIntroQuizPoints } from "@/lib/pointsGratitude";

interface QuizAnswers {
  [key: string]: string | string[];
}

function toArray(v: string | string[] | undefined): string[] {
  if (Array.isArray(v)) return v;
  return v ? [v] : [];
}

function getTeaser(answers: QuizAnswers, domains: string[]): { pointSensible: string; pointFort: string } {
  const q5 = toArray(answers.q5)[0];
  const q7 = toArray(answers.q7)[0];
  const q6 = toArray(answers.q6);
  const q2 = toArray(answers.q2)[0];
  const domainLabel = domains[0] || "ce qui te préoccupe";

  const POINT_SENSIBLE_MAP: Record<string, string> = {
    "Manque de plan": "Tu manques surtout d'un cadre clair pour avancer.",
    "Je craque trop vite": "La tentation te fait craquer avant que tu aies le temps de réfléchir.",
    "Je culpabilise puis je recommence": "La culpabilité t'enferme dans un cycle dont tu veux sortir.",
    "Je suis entouré de tentations": "Ton environnement te met souvent à l'épreuve.",
    "Je n'arrive pas à tenir quand je suis seul": "C'est quand tu es seul que c'est le plus difficile.",
  };

  const POINT_FORT_MAP: Record<string, string> = {
    "Arrêter complètement": "Tu as une volonté claire d'arrêter, c'est une vraie force.",
    "Réduire fortement": "Tu vises une réduction réaliste, c'est un bon début.",
    "Reprendre le contrôle": "Tu veux reprendre la main, ta détermination te portera.",
    "Progresser spirituellement": "Ta soif de progression spirituelle est un moteur puissant.",
    "Mieux gérer mes émotions": "Tu as compris que les émotions sont au cœur du problème, excellente prise de conscience.",
  };

  const pointSensible = (q5 && POINT_SENSIBLE_MAP[q5]) || (q2 ? "Les moments difficiles, tu les connais bien." : `On a bien compris ta situation avec ${domainLabel}.`);
  const pointFort = (q7 && POINT_FORT_MAP[q7]) || (q6.includes("Motivé à changer") ? "Tu gardes l'envie de changer même après une rechute, c'est précieux." : "Ta démarche montre que tu es prêt à avancer.");

  return { pointSensible, pointFort };
}

function calculateScore(answers: QuizAnswers, domains: string[]): number {
  let score = 0;
  const q1arr = toArray(answers.q1);
  if (q1arr.includes("Plusieurs fois par jour")) score += 30;
  else if (q1arr.includes("Une fois par jour")) score += 22;
  else if (q1arr.includes("Quelques fois par semaine")) score += 14;
  else if (q1arr.includes("Rarement")) score += 6;

  const q4arr = toArray(answers.q4);
  if (q4arr.includes("Plus de 3 ans")) score += 20;
  else if (q4arr.includes("1 à 3 ans")) score += 14;
  else if (q4arr.includes("6 à 12 mois")) score += 10;
  else if (q4arr.includes("Moins de 6 mois")) score += 6;

  const q5arr = toArray(answers.q5);
  if (q5arr.includes("Je craque trop vite")) score += 10;
  if (q5arr.includes("Je n'arrive pas à tenir quand je suis seul")) score += 10;

  const q8arr = toArray(answers.q8);
  if (q8arr.includes("J'ai déjà rechuté plusieurs fois malgré mes efforts")) score += 12;
  else if (q8arr.includes("J'ai déjà suivi des conseils ou un programme")) score += 8;
  else if (q8arr.includes("J'ai tenu quelques jours / semaines")) score += 4;

  if (domains.length >= 3) score += 10;

  return Math.min(100, Math.max(0, score));
}

const averageScore = 45;

export default function AnalysisResultPage() {
  const router = useRouter();
  const nav = useNav();
  const [userScore, setUserScore] = useState<number | null>(null);
  const [teaser, setTeaser] = useState<{ pointSensible: string; pointFort: string } | null>(null);

  useEffect(() => {
    if (hasLocalAccess()) {
      router.replace("/home");
      return;
    }
    updateLastRoute("/analysis/result");
  }, [router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedQuiz = window.localStorage.getItem("stopharam_quiz");
    const savedDomains = window.localStorage.getItem("stopharam_domains");
    const domains: string[] = savedDomains ? JSON.parse(savedDomains) : [];
    if (savedQuiz) {
      const answers: QuizAnswers = JSON.parse(savedQuiz);
      setUserScore(calculateScore(answers, domains));
      setTeaser(getTeaser(answers, domains));
      awardIntroQuizPoints();
    }
  }, []);

  const score = userScore ?? 0;

  const partage = (
    <ShareCard
      description="Partage ton résultat à un proche pour vous entraider. Fixez-vous un défi à 2 et tenez bon ensemble."
      shareTitle="Mon résultat StopHaram"
      shareText={`J'ai fait mon introspection sur StopHaram. Si tu veux, on se lance un défi à 2 pour s'entraider et tenir bon.\n➡️ Installe l'app ici : ${APP_URL}`}
      primaryLabel="Partager à un proche"
      secondaryLabel="Copier le message"
      copyLinkLabel="Copier le lien"
      shareTextExtra={teaser ? `Mon point à améliorer : ${teaser.pointSensible}` : undefined}
    />
  );

  return (
    <Etape
      id="resultat"
      part={0.55}
      onBack={() => nav.back("/quiz?etape=11")}
      footer={<button type="button" onClick={() => router.push("/symptoms")} className={BTN}>Explorer tes symptômes</button>}
    >
      <Question
        title="Analyse terminée"
        note="Tes réponses révèlent des comportements où le péché et les tentations te touchent. Sans jugement : Allah est Ar-Rahîm, Il aime celui qui se repent. On est là pour t'aider à avancer, pas pour te juger."
      />

      {teaser && (
        <div className="mb-3 space-y-3">
          <div className={`${CARD} px-4 py-3.5`}>
            <p className="mb-1 text-xs font-semibold text-moon">Ton point sensible</p>
            <p className="text-[15px] leading-relaxed">{teaser.pointSensible}</p>
          </div>
          <div className="rounded-3xl bg-emerald-500/15 px-4 py-3.5">
            <p className="mb-1 text-xs font-semibold text-emerald-200">Ton point fort</p>
            <p className="text-[15px] leading-relaxed">{teaser.pointFort}</p>
          </div>
        </div>
      )}

      <div className={`${CARD} mb-3 space-y-3 px-4 py-4`}>
        {([["Ton score", score, "bg-moon"], ["Moyenne", averageScore, "bg-white/35"]] as const).map(([label, value, tone]) => (
          <div key={label}>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-white/75">{label}</span>
              <span className="font-semibold tabular-nums">{value}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full transition-[width] duration-700 ease-out ${tone}`} style={{ width: `${value}%` }} />
            </div>
          </div>
        ))}
      </div>

      <Fold title="Défi à 2" icon="🤝" note="Partager mon résultat à un proche">{partage}</Fold>

      <p className="mt-5 text-sm leading-relaxed text-white/75">
        La prochaine étape consiste à mieux comprendre comment cela se manifeste concrètement dans ton quotidien.
      </p>
      <p className="mt-3 text-xs leading-relaxed text-white/60">
        Ces indications sont fournies à titre informatif et ne constituent pas un diagnostic médical.
      </p>
    </Etape>
  );
}
