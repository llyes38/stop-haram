"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import { BTN, BTN_SOFT, Sheet } from "@/components/ui";

const SEEN_KEY = "stopharam_install_prompt_seen";

type InstallEvent = Event & { prompt: () => Promise<unknown> };

/** Propose d'installer l'app, une seule fois, sur l'accueil d'une personne connectée. Jamais pendant le parcours du début. */
export default function InstallPrompt() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthStatus();
  const [visible, setVisible] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    // Chrome sur Android prévient quand l'installation en un geste est possible.
    const onReady = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onReady);
    return () => window.removeEventListener("beforeinstallprompt", onReady);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || pathname !== "/home") return;
    const installed =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // Une seule question à la fois : on attend que la mesure d'audience ait sa réponse.
    if (installed || localStorage.getItem(SEEN_KEY) === "true" || !localStorage.getItem("sh_consent")) return;
    const t = setTimeout(() => setVisible(true), 1500);
    return () => clearTimeout(t);
  }, [isAuthenticated, pathname]);

  const close = () => {
    localStorage.setItem(SEEN_KEY, "true");
    setVisible(false);
  };

  if (!visible || pathname !== "/home") return null;

  const iphone = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const steps = iphone
    ? ["Ouvre cette page avec Safari", "Appuie sur le bouton Partager", "Choisis « Ajouter à l'écran d'accueil »"]
    : ["Ouvre le menu ⋮ de Chrome", "Choisis « Installer l'application »"];

  return (
    <Sheet title="Installer StopHaram" onClose={close}>
      <p className="mb-4 text-sm leading-relaxed text-white/85">
        Ajoute l&apos;app à ton écran d&apos;accueil pour l&apos;ouvrir d&apos;un geste
        {iphone ? ". Sur iPhone, c'est nécessaire pour recevoir les notifications." : " et recevoir tes rappels."}
      </p>
      {install ? (
        <button
          type="button"
          className={`${BTN} mb-2`}
          onClick={() => {
            void install.prompt();
            close();
          }}
        >
          Installer l&apos;application
        </button>
      ) : (
        <ol className="mb-5 space-y-3">
          {steps.map((step, i) => (
            <li key={step} className="flex items-center gap-3 text-[15px]">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-raised text-sm font-semibold text-moon">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}
      <button type="button" onClick={close} className={BTN_SOFT}>{install ? "Plus tard" : "J'ai compris"}</button>
    </Sheet>
  );
}
