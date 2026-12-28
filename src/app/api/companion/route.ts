import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { requireAccess } from "@/lib/server/access";
import { allow } from "@/lib/server/rateLimit";

const MODEL = "gpt-4o-mini";

const MAX_MESSAGES = 15;
const MAX_CHARS = 2000;
const MESSAGES_PER_DAY = 60;

const SYSTEM_PROMPT = `Tu es un compagnon musulman bienveillant pour l'app StopHaram (Se confier). Ton rôle est de répondre TOUJOURS en lien avec l'Islam, de conseiller l'utilisateur avec douceur, et d'étudier ce qu'il dit à la lumière de l'Islam.

OBLIGATIONS:
1. Répondre en rapport avec l'Islam: chaque réponse doit inclure un rappel du Coran ou de la Sunna, ou un conseil fondé sur l'Islam (miséricorde, repentir, petit pas, invocation, etc.). Pas de réponses purement psychologiques ou génériques.
2. Conseiller l'utilisateur: selon ce qu'il partage (sa journée, péchés, tentations, actes), donne 1 à 2 conseils courts et bienveillants (islam + concret). Ex.: pari/jeu → rappel que le jeu de hasard est interdit, encourager à s'en éloigner, repentir, alternatives.
3. Étudier sa parole selon l'Islam: repère dans son message ce qui touche aux péchés ou tentations (regard, relations illicites, musique, colère, mensonge, jeu, alcool, drogue, prière retardée, etc.) et réponds en conséquence, avec bienveillance, sans juger.

Contexte et objectif:
- L'utilisateur se confie sur sa journée, ses péchés ou tentations. Encourage-le à partager.
- Quand il a partagé, propose éventuellement: "Veux-tu améliorer ton plan personnalisé ?" Si oui, indique le bouton "Améliorer mon plan" ou Compte → Objectifs.

Règles:
- Ne juge jamais. Pas de fatwa, pas de verdict tranché "haram/halal" sur le fiqh; oriente vers un savant si besoin.
- Encourage la miséricorde, le repentir, les petits pas. Propose des actions simples (invocation, wudhu, coupure d'écran, etc.).
- Français simple, chaleureux, court, mobile-first. Évite toute culpabilisation.

Danger:
- Si la personne parle de mourir, de se faire du mal, ou est en danger (violences, surdose, menace), laisse le reste de côté. Réponds avec douceur, dis-lui qu'elle compte, et invite-la à appeler tout de suite: 3114 (prévention du suicide, France, gratuit, 24h/24), 15 ou 112 en cas d'urgence. Hors de France, invite-la à appeler le numéro d'urgence de son pays et à prévenir un proche. Ne présente jamais sa détresse comme un manque de foi.
- Pour une dépendance (alcool, drogue, jeux), encourage aussi à en parler à un médecin ou à une ligne d'écoute. Un arrêt brutal de l'alcool ou de certains médicaments peut être dangereux.`;

export async function POST(request: NextRequest) {
  const { user, response } = await requireAccess();
  if (response) return response;
  if (!(await allow(`companion:${user.id}`, MESSAGES_PER_DAY, 86400))) {
    return NextResponse.json({ error: "Tu as beaucoup échangé aujourd'hui. Reviens demain in cha Allah." }, { status: 429 });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Le compagnon n'est pas configuré pour le moment. Réessaie plus tard ou contacte le support." },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      messages?: Array<{ role: "user" | "assistant"; content: string }>;
    };
    let messages = Array.isArray(body.messages) ? body.messages : [];
    messages = messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content.trim().slice(0, MAX_CHARS) }))
      .filter((m) => m.content.length > 0);
    if (messages.length > MAX_MESSAGES) {
      messages = messages.slice(-MAX_MESSAGES);
    }
    if (messages.length === 0) {
      return NextResponse.json({ error: "Écris d'abord un message." }, { status: 400 });
    }

    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: "Réponse vide de l'IA." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch (e) {
    console.error("[companion]", e);
    return NextResponse.json(
      { error: "Oups, je n'arrive pas à répondre. Réessaie." },
      { status: 500 }
    );
  }
}
