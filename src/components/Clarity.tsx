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
  // Jamais par-dessus l'aide d'urgence.
  if (choice !== null || pathname === "/urgence") return null;

  return (
    <div role="region" aria-label="Mesure d'audience" className="fixed inset-x-0 bottom-0 z-[110] px-4 pb-4">
      <div className="mx-auto max-w-[420px] rounded-2xl border border-white/20 bg-[#0a1f12] p-4 text-white shadow-xl">
        <p className="text-sm text-white/90">
          Tu acceptes qu&apos;on mesure l&apos;utilisation de l&apos;app pour l&apos;améliorer (Microsoft Clarity) ? Tes
          textes sont masqués.
        </p>
        <div className="mt-3 flex gap-2">
          {(["no", "yes"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => decide(v)}
              className="flex-1 rounded-xl border border-white/30 bg-white/10 py-2.5 text-sm font-semibold hover:bg-white/20"
            >
              {v === "no" ? "Refuser" : "Accepter"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
