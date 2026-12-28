/** Adresse publique du site, sans barre oblique finale. */
export function getSiteUrl(): string {
  if (typeof window !== "undefined") return window.location.origin;
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://stop-haram.com";
  return url.replace(/\/+$/, "");
}
