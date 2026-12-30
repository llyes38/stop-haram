/**
 * Son et vibrations du parcours du début : grave pendant les questions, doux quand les solutions arrivent.
 * Un seul lecteur pour tout le parcours, pour que le son continue d'une page à l'autre.
 */
export type Ambiance = "tension" | "apaise";

const KEY = "stopharam_son_coupe";
const VOLUME: Record<Ambiance, number> = { tension: 0.5, apaise: 0.6 };
/** Les fichiers durent 1 s de plus que la boucle : on boucle à l'intérieur, loin des bords, sans coupure. */
const LOOP: Record<Ambiance, number> = { tension: 32, apaise: 56 };
const LOOP_START = 0.5;

/** Deux battements de cœur. */
const VIBRE_QUESTION = [45, 130, 30];
/** Une vague qui s'espace et s'éteint, comme une respiration qui se calme. */
const VIBRE_SOLUTION = [220, 180, 160, 260, 110, 360, 70, 460, 40];
const VIBRE_DOUX = [25];

type Voice = { mode: Ambiance; source: AudioBufferSourceNode; gain: GainNode };

let ctx: AudioContext | null = null;
let voice: Voice | null = null;
let mode: Ambiance | null = null;
let muted: boolean | null = null;
const buffers: Partial<Record<Ambiance, Promise<AudioBuffer>>> = {};
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const subscribeAmbiance = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const getAmbiance = () => mode;

export function isMuted(): boolean {
  if (muted === null) {
    try {
      muted = window.localStorage.getItem(KEY) === "1";
    } catch {
      muted = false;
    }
  }
  return muted;
}

export function setMuted(next: boolean) {
  muted = next;
  try {
    window.localStorage.setItem(KEY, next ? "1" : "0");
  } catch {}
  if (next) navigator.vibrate?.(0);
  else unlock();
  void play();
  notify();
}

export function setAmbiance(next: Ambiance | null) {
  if (next === mode) return;
  mode = next;
  if (!next) navigator.vibrate?.(0);
  void play();
  notify();
}

/** Le navigateur n'autorise le son qu'après un premier appui. */
export function unlock() {
  if (!mode || isMuted()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running" && !document.hidden) void ctx.resume().catch(() => {});
    void play();
  } catch {
    /* navigateur sans lecteur : le parcours marche en silence */
  }
}

/** Écran éteint ou autre application : silence. */
export function onVisibility() {
  if (document.hidden) {
    navigator.vibrate?.(0);
    void ctx?.suspend().catch(() => {});
  } else if (mode && !isMuted()) void ctx?.resume().catch(() => {});
}

function load(m: Ambiance, c: AudioContext) {
  buffers[m] ??= fetch(`/sons/${m}.mp3`)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    })
    .then((b) => c.decodeAudioData(b))
    .catch((e) => {
      delete buffers[m];
      throw e;
    });
  return buffers[m]!;
}

function fadeOut(v: Voice, c: AudioContext, seconds: number) {
  const now = c.currentTime;
  v.gain.gain.cancelScheduledValues(now);
  v.gain.gain.setTargetAtTime(0, now, seconds / 4);
  v.source.stop(now + seconds * 1.5);
}

/** Met en route le son voulu maintenant, en fondu avec le précédent. */
async function play() {
  const c = ctx;
  if (!c) return;
  const wanted = isMuted() ? null : mode;
  if (voice && voice.mode !== wanted) {
    // Couper répond tout de suite ; d'une ambiance à l'autre, le passage est lent.
    fadeOut(voice, c, wanted ? 4 : 0.6);
    voice = null;
  }
  if (!wanted || voice) return;
  let buffer: AudioBuffer;
  try {
    buffer = await load(wanted, c);
  } catch {
    return;
  }
  // Pendant le chargement, la personne a pu changer d'écran ou couper le son.
  if (voice || isMuted() || mode !== wanted) return;
  const source = c.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = LOOP_START;
  source.loopEnd = LOOP_START + LOOP[wanted];
  const gain = c.createGain();
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.setTargetAtTime(VOLUME[wanted], c.currentTime, 1.2);
  source.connect(gain).connect(c.destination);
  source.start(0, LOOP_START);
  voice = { mode: wanted, source, gain };
  // La suite est prête quand les solutions arrivent.
  if (wanted === "tension") void load("apaise", c).catch(() => {});
}

/** Vibration d'un nouvel écran (Android seulement, les iPhone l'ignorent). */
export function vibrate(m: Ambiance, arrival: boolean) {
  if (isMuted() || document.hidden || !navigator.vibrate || !navigator.userActivation?.hasBeenActive) return;
  navigator.vibrate(m === "tension" ? VIBRE_QUESTION : arrival ? VIBRE_SOLUTION : VIBRE_DOUX);
}
