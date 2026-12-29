"use client";

import Icon from "@/components/Icon";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Etape, { Choix, Question } from "@/components/Etape";
import { BTN } from "@/components/ui";
import { hasLocalAccess } from "@/lib/access";

type Objective = {
  id: string;
  label: string;
  icon: string;
};

// Les "objectifs" = bénéfices de ton plan (sélectionnables)
const OBJECTIVES: Objective[] = [
  {
    id: "serenite",
    label: "Plus de sérénité au quotidien",
    icon: "☀️",
  },
  {
    id: "discipline",
    label: "Plus de discipline personnelle",
    icon: "📋",
  },
  {
    id: "rechutes",
    label: "Moins de rechutes",
    icon: "🛡️",
  },
  {
    id: "culpabilite",
    label: "Moins de culpabilité",
    icon: "💚",
  },
  {
    id: "estime",
    label: "Meilleure estime de soi",
    icon: "✨",
  },
  {
    id: "baraka",
    label: "Plus de baraka dans ton temps",
    icon: "🕋",
  },
];

export default function ObjectivesPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasLocalAccess()) {
      router.replace("/home");
      return;
    }
    const raw = window.localStorage.getItem("stopharam_objectives");
    if (raw) {
      try {
        const ids = JSON.parse(raw) as string[];
        if (Array.isArray(ids)) setSelected(ids);
      } catch {
        /* ignore */
      }
    }
  }, [router]);

  const toggle = (id: string) => {
    const next = selected.includes(id)
      ? selected.filter((x) => x !== id)
      : [...selected, id];
    setSelected(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("stopharam_objectives", JSON.stringify(next));
    }
  };

  const handleFollow = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("stopharam_objectives", JSON.stringify(selected));
    }
    router.push("/plan");
  };

  return (
    <Etape
      id="objectifs"
      part={0.96}
      back="/testimonials"
      footer={<button type="button" onClick={handleFollow} className={BTN}>Suivre ces bénéfices</button>}
    >
      <Question title="Choisis tes objectifs" note="Sélectionne les bénéfices que tu souhaites suivre pendant ton redémarrage." />
      <div className="space-y-2.5">
        {OBJECTIVES.map((obj) => (
          <Choix key={obj.id} checked={selected.includes(obj.id)} onChange={() => toggle(obj.id)} icon={<Icon e={obj.icon} className="h-7 w-7 text-moon" />}>
            {obj.label}
          </Choix>
        ))}
      </div>
    </Etape>
  );
}
