"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** Pages de l'app encore présentes dans l'historique (Navigation API : Chrome Android, Safari récent). */
type AppHistory = {
  canGoBack: boolean;
  currentEntry: { index: number } | null;
  entries(): { url: string | null; sameDocument: boolean }[];
};

const appHistory = () => (window as unknown as { navigation?: AppHistory }).navigation;

/** Vrai si reculer reste dans l'app (et ne renvoie pas vers Stripe, Google ou un onglet vide). */
const canGoBack = () => appHistory()?.canGoBack ?? window.history.length > 1;

/** Déplacements « en arrière » : ne rallongent jamais l'historique, donc le bouton Android ne tourne pas en rond. */
export function useNav() {
  const router = useRouter();
  return useMemo(
    () => ({
      /** Bouton retour : page précédente, ou `fallback` si l'app a été ouverte directement ici. */
      back(fallback: string) {
        if (canGoBack()) window.history.back();
        else router.replace(fallback);
      },
      /** Revient à `path` s'il est déjà dans l'historique, sinon remplace la page actuelle. */
      returnTo(path: string) {
        const h = appHistory();
        const now = h?.currentEntry?.index ?? 0;
        const pages = h?.entries() ?? [];
        for (let i = now - 1; i >= 0; i--) {
          const url = pages[i].url && new URL(pages[i].url as string);
          if (url && url.pathname + url.search === path) return window.history.go(i - now);
        }
        router.replace(path);
      },
      /** Entre dans l'app : le bouton retour ne ramène plus au quiz, au paiement ou à la connexion. */
      enter(path: string) {
        const h = appHistory();
        const now = h?.currentEntry?.index ?? 0;
        const first = h ? h.entries().findIndex((e) => e.sameDocument) : -1;
        if (first < 0 || first >= now) return router.replace(path);
        window.addEventListener("popstate", () => setTimeout(() => router.replace(path)), { once: true });
        window.history.go(first - now);
      },
    }),
    [router],
  );
}

/**
 * Étape ou fenêtre gardée dans l'adresse (`?cle=valeur`) : le bouton retour du téléphone
 * ferme la fenêtre ou revient d'une étape, et recharger la page garde l'étape.
 */
export function useUrlStep(key: string) {
  const value = useSearchParams().get(key);

  const open = useCallback(
    (next: string) => {
      const params = new URLSearchParams(window.location.search);
      if (params.get(key) === next) return;
      params.set(key, next);
      window.history.pushState({ urlStep: key }, "", `${window.location.pathname}?${params}`);
    },
    [key],
  );

  /** Annule le dernier `open` ; sans historique, affiche `fallback`. */
  const close = useCallback(
    (fallback: string | null = null) => {
      const params = new URLSearchParams(window.location.search);
      if (params.get(key) === fallback) return;
      if (window.history.state?.urlStep === key) return window.history.back();
      if (fallback === null) params.delete(key);
      else params.set(key, fallback);
      const search = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (search ? `?${search}` : ""));
    },
    [key],
  );

  return { value, open, close };
}
