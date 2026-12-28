import { randomInt } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { getSiteUrl } from "@/lib/siteUrl";
import { isSessionPaid } from "@/lib/server/stripe";

export type GiftPlan = "monthly" | "annual";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newGiftCode(): string {
  return Array.from({ length: 12 }, () => CHARS[randomInt(CHARS.length)]).join("");
}

export const giftUrl = (code: string) => `${getSiteUrl()}/start?offer=${encodeURIComponent(code)}`;

export function giftPlan(session: Stripe.Checkout.Session): GiftPlan | null {
  const { type, plan } = session.metadata ?? {};
  return type === "gift" && (plan === "monthly" || plan === "annual") ? plan : null;
}

/** Crée le code d'un cadeau payé, ou rend celui qui existe déjà pour ce paiement. */
export async function ensureGiftCode(
  admin: SupabaseClient,
  session: Stripe.Checkout.Session
): Promise<{ code: string; plan: GiftPlan } | null> {
  const plan = giftPlan(session);
  if (!plan || !isSessionPaid(session)) return null;

  const { error } = await admin.from("gift_codes").upsert(
    {
      code: newGiftCode(),
      plan,
      stripe_session_id: session.id,
      created_by: session.client_reference_id || null,
    },
    { onConflict: "stripe_session_id", ignoreDuplicates: true }
  );
  if (error) throw new Error(`gift_codes: ${error.message}`);

  const { data, error: readError } = await admin
    .from("gift_codes")
    .select("code, plan")
    .eq("stripe_session_id", session.id)
    .single();
  if (readError) throw new Error(`gift_codes: ${readError.message}`);
  return data as { code: string; plan: GiftPlan };
}
