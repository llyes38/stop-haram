"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNav, useUrlStep } from "@/lib/nav";
import Etape, { Choix, Question } from "@/components/Etape";
import { BTN } from "@/components/ui";

const SYMPTOMS = [
  {
    category: "Mental",
    items: [
      { id: "mental_motivation", text: "Manque de motivation" },
      { id: "mental_concentration", text: "Difficulté à se concentrer" },
      { id: "mental_brain_fog", text: "Esprit embrouillé (brouillard mental)" },
      { id: "mental_anxiety", text: "Anxiété ou stress" },
      { id: "mental_guilt", text: "Culpabilité qui revient souvent" },
      { id: "mental_loss_control", text: "Perte de contrôle (je replonge sans réfléchir)" },
    ],
  },
  {
    category: "Habitudes",
    items: [
      { id: "habits_alone", text: "Je le fais surtout quand je suis seul" },
      { id: "habits_boredom", text: "Je le fais par ennui" },
      { id: "habits_evening", text: "Je craque surtout le soir" },
      { id: "habits_phone", text: "Je passe trop de temps sur le téléphone" },
      { id: "habits_procrastination", text: "Je repousse des choses importantes (procrastination)" },
      { id: "habits_double_life", text: "Je cache ce que je fais (double vie)" },
    ],
  },
  {
    category: "Social",
    items: [
      { id: "social_isolation", text: "Je m'isole plus qu'avant" },
      { id: "social_less_social", text: "Moins envie de voir les gens" },
      { id: "social_confidence", text: "Baisse de confiance en moi" },
      { id: "social_present", text: "Je me sens moins 'présent' avec les autres" },
      { id: "social_comparison", text: "Je compare trop ma vie à celle des autres" },
    ],
  },
  {
    category: "Foi",
    items: [
      { id: "faith_far_from_allah", text: "Je me sens loin d'Allah" },
      { id: "faith_prayer_energy", text: "Je manque d'énergie pour prier" },
      { id: "faith_delay_prayer", text: "Je retarde la prière" },
      { id: "faith_give_up", text: "Je fais des efforts puis je lâche" },
      { id: "faith_shame", text: "J'ai honte de revenir vers Allah après une rechute" },
    ],
  },
  {
    category: "Corps / Énergie",
    items: [
      { id: "body_fatigue", text: "Fatigue ou manque d'énergie" },
      { id: "body_sleep", text: "Sommeil déréglé" },
      { id: "body_morning", text: "Difficulté à se lever le matin" },
      { id: "body_tension", text: "Tensions / nervosité" },
      { id: "body_dopamine", text: "Recherche rapide de plaisir (dopamine)" },
    ],
  },
];

export default function SymptomsPage() {
  const router = useRouter();
  const nav = useNav();
  const { value, open, close } = useUrlStep("partie");
  const index = Math.min(SYMPTOMS.length, Math.max(1, Number(value) || 1)) - 1;
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("stopharam_symptoms");
    if (saved) {
      setSelectedSymptoms(JSON.parse(saved));
    }
  }, []);

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) => {
      const newSelection = prev.includes(id)
        ? prev.filter((s) => s !== id)
        : [...prev, id];
      if (typeof window !== "undefined") {
        window.localStorage.setItem("stopharam_symptoms", JSON.stringify(newSelection));
      }
      return newSelection;
    });
  };

  const group = SYMPTOMS[index];
  const isLast = index === SYMPTOMS.length - 1;
  const chosenHere = group.items.some((item) => selectedSymptoms.includes(item.id));

  const handleContinue = () => {
    if (!isLast) return open(String(index + 2));
    window.localStorage.setItem("stopharam_symptoms", JSON.stringify(selectedSymptoms));
    router.push("/awareness");
  };

  const handleBack = () => {
    if (index > 0) close(index > 1 ? String(index) : null);
    else nav.back("/analysis/result");
  };

  return (
    <Etape
      id={String(index)}
      part={0.58 + index * 0.03}
      onBack={handleBack}
      footer={
        <button type="button" onClick={handleContinue} className={BTN}>
          {isLast ? "Rebooster ma foi" : chosenHere ? "Continuer" : "Rien de tout ça"}
        </button>
      }
    >
      <p className="mb-2 text-sm font-medium text-moon">Symptômes {index + 1} / {SYMPTOMS.length}</p>
      <Question
        title={group.category}
        note={
          index === 0
            ? "Face à un péché ou une mauvaise habitude, des signes apparaissent souvent : fatigue, culpabilité, isolement… Coche ce que tu vis."
            : "Coche toutes les propositions qui te parlent."
        }
      />
      <div className="space-y-2.5">
        {group.items.map((item) => (
          <Choix key={item.id} checked={selectedSymptoms.includes(item.id)} onChange={() => toggleSymptom(item.id)}>{item.text}</Choix>
        ))}
      </div>
      {isLast && (
        <p className="mt-5 text-xs leading-relaxed text-white/60">
          Ces indications sont à titre informatif et ne remplacent pas un avis médical.
        </p>
      )}
    </Etape>
  );
}
