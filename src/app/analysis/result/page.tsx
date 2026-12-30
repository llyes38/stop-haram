"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNav } from "@/lib/nav";
import { hasLocalAccess } from "@/lib/access";
import { updateLastRoute } from "@/lib/authState";
import Etape, { Question } from "@/components/Etape";
import { BTN, CARD } from "@/components/ui";
import InviteCard from "@/components/InviteCard";
import ScoreCard from "@/components/ScoreCard";
import { invitedBy } from "@/lib/invite";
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

  // 92 points au plus : ramené sur 100 pour que le chiffre se lise tout seul.
  return Math.round((score / 92) * 100);
}

/** Les réponses qui pèsent dans le score, dites simplement. */
function getReasons(answers: QuizAnswers, domains: string[]): string[] {
  const has = (q: string, v: string) => toArray(answers[q]).includes(v);
  const first = (pairs: [boolean, string][]) => pairs.find(([yes]) => yes)?.[1];
  return [
    first([
      [has("q1", "Plusieurs fois par jour"), "Ça revient plusieurs fois par jour"],
      [has("q1", "Une fois par jour"), "Ça revient chaque jour"],
      [has("q1", "Quelques fois par semaine"), "Ça revient quelques fois par semaine"],
      [has("q1", "Rarement"), "Ça revient rarement"],
    ]),
    first([
      [has("q4", "Plus de 3 ans"), "Ça dure depuis plus de 3 ans"],
      [has("q4", "1 à 3 ans"), "Ça dure depuis 1 à 3 ans"],
      [has("q4", "6 à 12 mois"), "Ça dure depuis 6 à 12 mois"],
      [has("q4", "Moins de 6 mois"), "Ça dure depuis moins de 6 mois"],
    ]),
    first([
      [has("q5", "Je craque trop vite"), "Tu craques vite face à la tentation"],
      [has("q5", "Je n'arrive pas à tenir quand je suis seul"), "C'est plus dur dans la solitude"],
    ]),
    first([
      [has("q8", "J'ai déjà rechuté plusieurs fois malgré mes efforts"), "Tu as déjà rechuté malgré tes efforts"],
      [domains.length >= 3, "Tu te bats sur plusieurs fronts à la fois"],
    ]),
  ].filter((r): r is string => !!r);
}

export default function AnalysisResultPage() {
  const router = useRouter();
  const nav = useNav();
  const [reasons, setReasons] = useState<string[]>([]);
  const [from, setFrom] = useState<string | null>(null);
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
    setFrom(invitedBy());
    const savedQuiz = window.localStorage.getItem("stopharam_quiz");
    const savedDomains = window.localStorage.getItem("stopharam_domains");
    const domains: string[] = savedDomains ? JSON.parse(savedDomains) : [];
    if (savedQuiz) {
      const answers: QuizAnswers = JSON.parse(savedQuiz);
      setUserScore(calculateScore(answers, domains));
      setReasons(getReasons(answers, domains));
      setTeaser(getTeaser(answers, domains));
      awardIntroQuizPoints();
    }
  }, []);

  return (
    <Etape
      id="resultat"
      part={0.55}
      onBack={() => nav.back("/quiz?etape=11")}
      footer={<button type="button" onClick={() => router.push("/symptoms")} className={BTN}>Explorer tes symptômes</button>}
    >
      <Question title="Voilà où tu en es" note="Sans jugement. On est là pour t'aider à avancer." />

      {userScore !== null && <ScoreCard score={userScore} reasons={reasons} />}

      {teaser && (
        <div className="my-3 space-y-3">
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

      <section className={`${CARD} px-4 py-4`}>
        <h2 className="mb-1 text-[15px] font-semibold">{from === null ? "Relève le défi à 2" : `Ton défi avec ${from || "ton ami"}`}</h2>
        <InviteCard reply />
      </section>

      <p className="mt-5 text-sm leading-relaxed text-white/75">
        La prochaine étape consiste à mieux comprendre comment cela se manifeste concrètement dans ton quotidien.
      </p>
      <p className="mt-3 text-xs leading-relaxed text-white/60">
        Ces indications sont fournies à titre informatif et ne constituent pas un diagnostic médical.
      </p>
    </Etape>
  );
}
