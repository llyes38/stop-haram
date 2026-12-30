import { APP_URL } from "@/lib/share";

/** Le prénom de l'ami qui a invité, gardé sur ce téléphone le temps du parcours. */
const FROM_KEY = "sh_invite_from";

/** Un prénom seulement : pas de phrase ni de lien glissés dans une invitation. */
export function cleanName(raw: string): string {
  const name = raw.normalize("NFC").trim();
  return /^[\p{L}\p{M}][\p{L}\p{M}' -]{0,19}$/u.test(name) ? name : "";
}

/** Le prénom est après le # : il reste sur le téléphone de l'ami, le site ne le reçoit pas. */
export function inviteUrl(firstName: string): string {
  const name = cleanName(firstName);
  return `${APP_URL}/invitation${name ? `#${encodeURIComponent(name)}` : ""}`;
}

export function nameFromHash(hash: string): string {
  try {
    return cleanName(decodeURIComponent(hash.replace(/^#/, "")));
  } catch {
    return "";
  }
}

export function myFirstName(): string {
  try {
    const p = JSON.parse(localStorage.getItem("stopharam_profile") ?? "null") as { firstName?: string; name?: string } | null;
    return p?.firstName || p?.name || "";
  } catch {
    return "";
  }
}

/** null : pas venu par une invitation. "" : invité, sans prénom connu. */
export const invitedBy = (): string | null => localStorage.getItem(FROM_KEY);
export const acceptInvite = (from: string) => localStorage.setItem(FROM_KEY, from);
