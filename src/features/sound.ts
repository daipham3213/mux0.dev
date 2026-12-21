/*
 * Small synthesized sounds: an oscillator through a gain envelope, no audio
 * files. On by default, quiet; `sound off` is remembered in localStorage.
 * Browsers keep audio silent until the first user gesture, and every caller
 * here runs inside one (a key, a click), which is also when the context starts.
 */
const KEY = "sound";
/** Fired on window when the setting changes, so the header and the shell agree. */
export const SOUND_EVENT = "mux0:sound";
let ctx: AudioContext | undefined;

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return false;
  }
}

export function setSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // storage blocked: the choice lasts for this page only
  }
  if (typeof dispatchEvent === "function") dispatchEvent(new Event(SOUND_EVENT));
}

function audio(): AudioContext | undefined {
  if (!soundOn() || typeof AudioContext === "undefined") return;
  ctx ??= new AudioContext();
  // iOS Safari starts the context suspended; resuming inside the gesture wakes it
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = { type?: OscillatorType; gain?: number; to?: number; at?: number };

/** One note of `ms`, optionally sliding to `to` Hz, fading out exponentially. */
function tone(hz: number, ms: number, { type = "square", gain = 0.05, to, at = 0 }: Tone = {}) {
  const a = audio();
  if (!a) return;
  const start = a.currentTime + at;
  const end = start + ms / 1000;
  const osc = a.createOscillator();
  const env = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  env.gain.setValueAtTime(gain, start);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(env).connect(a.destination);
  osc.start(start);
  osc.stop(end);
}

/** Key click: 12 ms, slightly different each time so typing doesn't drone. */
export const click = () => tone(1700 + Math.random() * 500, 12, { gain: 0.02 });

/** Non-zero exit. */
export const beep = () => tone(220, 140, { gain: 0.04 });

/** CRT on: a low thump and the faint flyback whine. */
export function powerOn() {
  tone(110, 300, { type: "sine", gain: 0.15, to: 40 });
  tone(7800, 700, { type: "sine", gain: 0.006, at: 0.05 });
}

/** CRT off: the picture collapsing, a short falling zip. */
export const powerOff = () => tone(900, 220, { type: "sine", gain: 0.05, to: 60 });
