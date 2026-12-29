"use client";

import Etape, { Question } from "@/components/Etape";
import { BTN, CARD, Tabs } from "@/components/ui";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasLocalAccess } from "@/lib/access";

type Entry = {
  type: "scholar" | "user";
  name: string;
  title: string;
  body: string;
};

const ENTRIES: Entry[] = [
  {
    type: "scholar",
    name: "Les savants",
    title: "La constance purifie le cœur.",
    body: "La constance dans l'effort, même modeste, purifie le cœur et renforce la volonté. Mieux vaut peu et régulier que beaucoup sans suite.",
  },
  {
    type: "scholar",
    name: "Les savants",
    title: "Fermer les portes du mal avant d'y entrer.",
    body: "Il est plus facile de fuir la tentation au début que de lutter une fois qu'elle a frappé. Protéger les causes est plus efficace que combattre après.",
  },
  {
    type: "scholar",
    name: "Les savants",
    title: "Chaque retour compte.",
    body: "Allah ouvre toujours une porte à celui qui revient. La repentance efface ce qui précède. Ne te décourage pas.",
  },
  {
    type: "user",
    name: "Karim",
    title: "J'ai repris le contrôle.",
    body: "Depuis que je fais ma muhasabah, je retarde moins la prière et je sens mon cœur plus léger. Discret et bienveillant.",
  },
  {
    type: "user",
    name: "Youssef",
    title: "Un pas chaque jour.",
    body: "La régularité m'a aidé plus que les grands élans. StopHaram me rappelle mon intention sans me juger.",
  },
  {
    type: "user",
    name: "Anonyme",
    title: "Plus présent avec les miens.",
    body: "Je suis plus disponible pour ma famille et mes amis. Les petites choses du quotidien ont repris du sens.",
  },
];

export default function TestimonialsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Entry["type"]>("scholar");

  useEffect(() => {
    if (hasLocalAccess()) {
      router.replace("/home");
    }
  }, [router]);

  return (
    <Etape
      id="paroles"
      part={0.93}
      back="/onboarding"
      footer={<button type="button" onClick={() => router.push("/objectives")} className={BTN}>Commencer mon parcours</button>}
    >
      <Question title="Paroles & témoignages" />
      <Tabs value={tab} onChange={setTab} items={[["scholar", "Les savants"], ["user", "Témoignages"]]} />
      <div key={tab} className="etape-in mt-4 space-y-3">
        {ENTRIES.filter((entry) => entry.type === tab).map((entry) => (
          <article key={entry.title} className={`${CARD} px-5 py-4`}>
            <h2 className="mb-1.5 font-semibold leading-snug">{entry.title}</h2>
            <p className="text-sm leading-relaxed text-white/85">{entry.body}</p>
            {entry.type === "user" && <p className="mt-2 text-xs text-moon">{entry.name}</p>}
          </article>
        ))}
      </div>
    </Etape>
  );
}
