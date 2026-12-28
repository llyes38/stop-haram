/** Réponses du quiz en cours, gardées le temps de l'onglet. */
type Draft = { domains: string[]; answers: Record<string, string | string[]>; customSin: string };

const KEY = "stopharam_quiz_en_cours";

export function readQuizDraft(from: string | null): Draft | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null") as (Draft & { from: string | null }) | null;
    return saved && saved.from === from && (saved.domains.length || Object.keys(saved.answers).length) ? saved : null;
  } catch {
    return null;
  }
}

export function saveQuizDraft(from: string | null, draft: Draft): void {
  window.sessionStorage.setItem(KEY, JSON.stringify({ from, ...draft }));
}

export const clearQuizDraft = () => window.sessionStorage.removeItem(KEY);
