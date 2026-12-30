"use client";

import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";
import {
  getAmbiance, isMuted, onVisibility, setAmbiance, setMuted, subscribeAmbiance, unlock, vibrate,
  type Ambiance as Mode,
} from "@/lib/ambiance";

const TENSION = ["/profile", "/quiz", "/analysis", "/analysis/result", "/symptoms"];
const APAISE = ["/onboarding", "/testimonials", "/objectives", "/plan"];
/** Dernier écran de la prise de conscience : « Le retour à l'équilibre est possible ». */
const ECRAN_RETOUR = 5;

function ambianceFor(path: string, params: URLSearchParams): Mode | null {
  // Modifier ses péchés depuis l'app n'est pas le parcours du début.
  if (path === "/quiz" && params.get("from")) return null;
  if (path === "/awareness") return Number(params.get("ecran")) >= ECRAN_RETOUR ? "apaise" : "tension";
  return TENSION.includes(path) ? "tension" : APAISE.includes(path) ? "apaise" : null;
}

function Suivi() {
  const path = usePathname() ?? "/";
  const params = useSearchParams();
  const mode = ambianceFor(path, params);
  const screen = `${path}?${params.get("etape") ?? params.get("ecran") ?? params.get("partie") ?? ""}`;
  const last = useRef<{ mode: Mode | null; screen: string }>({ mode: null, screen: "" });

  useEffect(() => {
    const before = last.current;
    if (before.screen === screen && before.mode === mode) return;
    last.current = { mode, screen };
    setAmbiance(mode);
    if (!mode) return;
    if (navigator.userActivation?.hasBeenActive) unlock();
    vibrate(mode, before.mode === "tension");
  }, [mode, screen]);

  useEffect(() => {
    // « click » compte comme un appui sur tous les navigateurs, y compris Safari.
    document.addEventListener("click", unlock);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("click", unlock);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}

/** À poser une fois autour de l'app : choisit le son et la vibration selon l'écran du parcours. */
export default function Ambiance() {
  return (
    <Suspense fallback={null}>
      <Suivi />
    </Suspense>
  );
}

/** Coupe ou remet le son et les vibrations. Visible seulement là où il y a du son. */
export function BoutonSon() {
  const mode = useSyncExternalStore(subscribeAmbiance, getAmbiance, () => null);
  const off = useSyncExternalStore(subscribeAmbiance, isMuted, () => false);
  if (!mode) return null;
  const Icone = off ? SpeakerSlash : SpeakerHigh;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setMuted(!off);
      }}
      aria-label={off ? "Remettre le son et les vibrations" : "Couper le son et les vibrations"}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 transition-colors hover:bg-white/15"
    >
      <Icone className="h-5 w-5" weight="bold" aria-hidden />
    </button>
  );
}
