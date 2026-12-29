"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center sky px-6">
      <div className="max-w-md w-full rounded-2xl bg-raised p-6 text-white">
        <h1 className="text-xl font-bold mb-2">Une erreur s&apos;est produite</h1>
        <p className="text-white/80 text-sm mb-4 break-words">
          {error?.message ?? "Erreur inconnue"}
        </p>
        <p className="text-white/50 text-xs mb-6 font-mono break-all">
          {error?.stack}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="w-full rounded-xl bg-raised py-3.5 text-moon font-semibold hover:brightness-110 transition-colors"
        >
          Réessayer
        </button>
      </div>
    </div>
  );
}
