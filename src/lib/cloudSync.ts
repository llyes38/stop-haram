import { supabase } from "@/lib/supabase/client";

/**
 * Sauvegarde des progrès sur le compte.
 *
 * L'app lit et écrit dans le stockage du téléphone. Ce module en garde une copie
 * dans `user_progress` et fusionne les changements faits sur plusieurs appareils.
 * En cas d'échec réseau, rien n'est écrasé : on réessaie plus tard.
 */

const META_KEY = "sh_sync";
const FORMAT = 2;

const EXTRA_KEYS = new Set([
  "days_clean",
  "last_rechute_check",
  "last_streak_start_iso",
  "user_name",
  "community_week_challenge_joined",
]);

/** Propre à l'appareil, ou décidé par le serveur : jamais sauvegardé. */
const EXCLUDED =
  /^stopharam_(paid|auth|device_id|guest_mode|progress_guest|free_month_until|gift_annual_until|last_free_month.*|pending_.*|install_prompt.*|prayer_reminded.*|actions_reminded.*|notification_prefs|notif_.*|guest_actions_count|parcours_visited)$/;

/** Historiques par date ou par jour : on réunit les deux versions. */
const MERGED_KEYS = new Set([
  "stopharam_daily_actions",
  "stopharam_daily_actions_titles",
  "stopharam_defi_days",
]);

type Snapshot = Record<string, string>;
type Meta = { userId: string; base: Snapshot; updatedAt: string | null };
type Remote = { keys: Snapshot; updatedAt: string };

export function isSynced(key: string): boolean {
  if (EXCLUDED.test(key)) return false;
  return key.startsWith("stopharam_") || key.startsWith("dhikr_") || EXTRA_KEYS.has(key);
}

function readLocal(): Snapshot {
  const out: Snapshot = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && isSynced(key)) out[key] = localStorage.getItem(key) ?? "";
  }
  return out;
}

function writeLocal(next: Snapshot): void {
  for (const key of Object.keys(readLocal())) if (!(key in next)) localStorage.removeItem(key);
  for (const [key, value] of Object.entries(next)) localStorage.setItem(key, value);
}

/** Empreinte courte : évite de garder une deuxième copie complète sur le téléphone. */
function hash(value: string): string {
  let a = 0x811c9dc5;
  let b = 0x1b873593;
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x85ebca6b) + i;
  }
  return `${value.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}

const hashes = (s: Snapshot): Snapshot =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, hash(v)]));

const same = (a: Snapshot, b: Snapshot): boolean => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
};

function readMeta(): Meta | null {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) ?? "null") as Meta | null;
  } catch {
    return null;
  }
}

const writeMeta = (meta: Meta) => localStorage.setItem(META_KEY, JSON.stringify(meta));

/** Compte auquel appartiennent les données de cet appareil. */
export const syncOwner = (): string | null => readMeta()?.userId ?? null;

function mergeObjects(remote: string, local: string): string {
  try {
    const r = JSON.parse(remote);
    const l = JSON.parse(local);
    const out = { ...r, ...l };
    for (const k of Object.keys(out)) {
      if (Array.isArray(r[k]) && Array.isArray(l[k])) out[k] = [...new Set([...r[k], ...l[k]])];
    }
    return JSON.stringify(out);
  } catch {
    return local;
  }
}

/** Compteurs : on garde la plus grande valeur, un total ne recule jamais. */
const COUNTERS =
  /^(stopharam_temptation_stats|stopharam_progress_stats|stopharam_quiz_gratitude_total|stopharam_points_spent|dhikr_(matin|soir)_counts|dhikr_fois_.*)$/;

type Json = number | string | boolean | null | Json[] | { [k: string]: Json };

function mergeMax(r: Json, l: Json): Json {
  if (typeof r === "number" && typeof l === "number") return Math.max(r, l);
  if (r && l && typeof r === "object" && typeof l === "object" && !Array.isArray(r) && !Array.isArray(l)) {
    const out = { ...r, ...l };
    for (const k of Object.keys(out)) if (k in r && k in l) out[k] = mergeMax(r[k], l[k]);
    // Totaux du jour : seuls ceux du jour le plus récent comptent.
    if (typeof r.date === "string" && typeof l.date === "string" && r.date !== l.date) {
      const newest = r.date > l.date ? r : l;
      for (const k of Object.keys(newest)) if (k === "date" || k.endsWith("Today")) out[k] = newest[k];
    }
    return out;
  }
  return l;
}

/** Changé sur les deux appareils à la fois. */
function mergeBoth(key: string, remote: string, local: string): string {
  // Dates ISO : la rechute la plus récente l'emporte.
  if (key === "last_streak_start_iso") return remote > local ? remote : local;
  if (MERGED_KEYS.has(key)) return mergeObjects(remote, local);
  try {
    if (COUNTERS.test(key)) return JSON.stringify(mergeMax(JSON.parse(remote), JSON.parse(local)));
    const r = JSON.parse(remote);
    const l = JSON.parse(local);
    if (key.startsWith("stopharam_points_") && Array.isArray(r) && Array.isArray(l)) {
      return JSON.stringify([...new Set([...r, ...l])]);
    }
    if (key === "stopharam_user" && r && l) {
      const startDateISO = [r.startDateISO ?? "", l.startDateISO ?? ""].sort()[1];
      return JSON.stringify({ ...r, ...l, startDateISO, profileInfo: { ...r.profileInfo, ...l.profileInfo } });
    }
  } catch {
    // Valeur illisible : celle de cet appareil l'emporte.
  }
  return local;
}

/** Fusion : ce qui n'a changé que d'un côté l'emporte ; sinon, priorité à cet appareil. */
export function mergeSnapshots(base: Snapshot, local: Snapshot, remote: Snapshot): Snapshot {
  const out: Snapshot = {};
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const l = local[key];
    const r = remote[key];
    const known = base[key];
    const localChanged = (l === undefined ? undefined : hash(l)) !== known;
    const remoteChanged = (r === undefined ? undefined : hash(r)) !== known;
    let value: string | undefined;
    if (!localChanged) value = r;
    else if (!remoteChanged) value = l;
    else if (l !== undefined && r !== undefined) value = mergeBoth(key, r, l);
    else value = l ?? r;
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/** Comprend aussi l'ancien format, écrit par la première version de l'app. */
function parseRemote(data: unknown): Snapshot {
  const d = (data ?? {}) as Record<string, unknown>;
  if (d.v === FORMAT) return (d.keys ?? {}) as Snapshot;
  const out: Snapshot = {};
  if (d.storage_user) out.stopharam_user = JSON.stringify(d.storage_user);
  if (d.state) out.stopharam_state = JSON.stringify(d.state);
  if (d.profile) out.stopharam_profile = JSON.stringify(d.profile);
  return out;
}

async function fetchRemote(userId: string): Promise<Remote | null> {
  const { data, error } = await supabase
    .from("user_progress")
    .select("data, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { keys: parseRemote(data.data), updatedAt: data.updated_at } : null;
}

/** Écrit seulement si personne n'a écrit entre-temps. Renvoie null en cas de conflit. */
async function writeRemote(userId: string, keys: Snapshot, expected: string | null): Promise<string | null> {
  const row = { data: { v: FORMAT, keys }, updated_at: new Date().toISOString() };
  const query = expected
    ? supabase.from("user_progress").update(row).eq("user_id", userId).eq("updated_at", expected)
    : supabase.from("user_progress").insert({ ...row, user_id: userId });
  const { data, error } = await query.select("updated_at").maybeSingle();
  if (error?.code === "23505") return null;
  if (error) throw new Error(error.message);
  return data?.updated_at ?? null;
}

async function runSync(userId: string): Promise<boolean> {
  for (let attempt = 0; attempt < 4; attempt++) {
    let meta = readMeta();
    if (meta && meta.userId !== userId) {
      clearLocalData();
      meta = null;
    }
    const remote = await fetchRemote(userId);
    // Relu après l'attente réseau : la personne a pu agir entre-temps.
    const local = readLocal();
    const hasRemote = !!remote && "stopharam_user" in remote.keys;
    // Première connexion sur cet appareil : le compte l'emporte s'il a déjà des données.
    const merged = !remote
      ? local
      : meta
        ? mergeSnapshots(meta.base, local, remote.keys)
        : hasRemote
          ? remote.keys
          : { ...remote.keys, ...local };

    let updatedAt = remote?.updatedAt ?? null;
    if (!remote || !same(merged, remote.keys)) {
      updatedAt = await writeRemote(userId, merged, updatedAt);
      if (!updatedAt) continue;
    }

    // Modifié pendant l'envoi : on garde ces changements, ils partiront au tour suivant.
    const now = readLocal();
    const next = same(now, local) ? merged : mergeSnapshots(hashes(local), now, merged);
    const changedHere = !same(next, now);
    if (changedHere) writeLocal(next);
    writeMeta({ userId, base: hashes(merged), updatedAt });
    return changedHere;
  }
  throw new Error("Conflit de sauvegarde");
}

let running: Promise<boolean> | null = null;

/** Synchronise. Renvoie true si des données de cet appareil ont changé. */
export function syncNow(userId: string): Promise<boolean> {
  running ??= runSync(userId).finally(() => {
    running = null;
  });
  return running;
}

/** Y a-t-il des changements pas encore sauvegardés ? */
export function hasUnsavedChanges(): boolean {
  const meta = readMeta();
  return !meta || !same(hashes(readLocal()), meta.base);
}

/** Efface les données personnelles de cet appareil (déconnexion, suppression). */
export function clearLocalData(): void {
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (!key || key === "stopharam_pending_gift_code" || key === "stopharam_pending_session") continue;
    if (/^(stopharam_|dhikr_|sh_)/.test(key) || EXTRA_KEYS.has(key) || key === "is_logged_in") {
      if (key === "sh_consent" || key.startsWith("stopharam_install_prompt")) continue;
      localStorage.removeItem(key);
    }
  }
}
