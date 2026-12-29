"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const KEY = "sh_consent";
const PROJECT_ID = "vg8n0esx45";

/** Mesure d'audience Microsoft Clarity, chargée seulement après accord. */
export default function Clarity() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<string | null>("loading");

  useEffect(() => setChoice(window.localStorage.getItem(KEY)), []);

  const decide = (value: "yes" | "no") => {
    window.localStorage.setItem(KEY, value);
    setChoice(value);
  };

  if (choice === "yes") {
    return (
      <Script id="clarity" strategy="afterInteractive">
        {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${PROJECT_ID}");`}
      </Script>
    );
  }
  // En haut, pour ne jamais cacher le bouton du bas ; seulement sur les deux accueils, jamais pendant l'aide d'urgence.
  if (choice !== null || (pathname !== "/start" && pathname !== "/home")) return null;

  return (
    <div role="region" aria-label="Mesure d'audience" className="fixed inset-x-0 top-0 z-[110] px-3 pt-3">
      <div className="mx-auto max-w-[420px] rounded-3xl bg-raised p-4 text-white shadow-xl">
        <p className="text-[13px] leading-relaxed text-white/90">
          Tu acceptes qu&apos;on mesure l&apos;utilisation de l&apos;app pour l&apos;améliorer (Microsoft Clarity) ? Tes
          textes sont masqués.
        </p>
        <div className="mt-3 flex gap-2">
          {(["no", "yes"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => decide(v)}
              className="flex-1 min-h-11 rounded-2xl bg-white/10 text-sm font-semibold active:bg-white/20"
            >
              {v === "no" ? "Refuser" : "Accepter"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
