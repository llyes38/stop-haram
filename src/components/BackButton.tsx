"use client";

import { useNav } from "@/lib/nav";

/** Bouton retour rond, le même sur toutes les pages. */
export default function BackButton({ fallback, onClick }: { fallback?: string; onClick?: () => void }) {
  const nav = useNav();
  return (
    <button
      type="button"
      onClick={onClick ?? (() => nav.back(fallback ?? "/home"))}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/15 transition-colors"
      aria-label="Retour"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M19 12H5M12 19l-7-7 7-7" />
      </svg>
    </button>
  );
}
