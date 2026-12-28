import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/siteUrl";

export type PushMessage = { title: string; body: string; url: string; tag?: string };
export type PushResult = { sent: number; total: number };

type Row = { endpoint: string; p256dh: string; auth: string };

export function vapidPublicKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "").trim();
}

function configure(): void {
  const publicKey = vapidPublicKey();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (!publicKey || !privateKey) throw new Error("Clés VAPID manquantes.");
  webpush.setVapidDetails(
    (process.env.VAPID_MAILTO || "mailto:contact.stopharam@gmail.com").trim(),
    publicKey,
    privateKey
  );
}

/** Envoie un message sur tous les appareils d'un compte. Oublie les appareils désinscrits. */
export async function sendPushToUser(userId: string, message: PushMessage, ttl = 6 * 3600): Promise<PushResult> {
  configure();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("user_id", userId);
  if (error) throw new Error(`push_subscriptions: ${error.message}`);

  const payload = JSON.stringify({ ...message, icon: `${getSiteUrl()}/icon-192.png` });
  const results = await Promise.all(
    ((data ?? []) as Row[]).map(async (row): Promise<boolean> => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          payload,
          { TTL: ttl, urgency: "high", timeout: 10_000 }
        );
        return true;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await admin.from("push_subscriptions").delete().eq("endpoint", row.endpoint);
        } else {
          console.error("[push]", status ?? (e as Error).message);
        }
        return false;
      }
    })
  );
  return { sent: results.filter(Boolean).length, total: results.length };
}
