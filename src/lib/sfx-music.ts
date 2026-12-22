// Música ambiente gerada (loop de 8 compassos, bem discreta). DESLIGADA por padrão.
// Uso: music.start() no saguão; music.stop() ao sair. O botão <MusicToggle /> liga/desliga.
import { audioContext, bus, soundEnabled } from "./sfx";

const KEY = "classwars-music";
const listeners = new Set<(on: boolean) => void>();

export function musicEnabled() {
  if (typeof window === "undefined" || typeof localStorage === "undefined") return false;
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}
export function setMusicEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l(on));
  if (on) music.start();
  else music.stop();
}
export function onMusicChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Progressão lo-fi: Am7 – Fmaj7 – C – G (2 compassos cada) → 8 compassos.
const CHORDS = [
  [220, 261.6, 329.6, 392],
  [174.6, 220, 261.6, 329.6],
  [130.8, 196, 261.6, 329.6],
  [196, 246.9, 293.7, 392],
];
const BPM = 76;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const LOOP = BAR * 8;

let timer: ReturnType<typeof setInterval> | null = null;
let out: GainNode | null = null;
let nextLoop = 0;
let wanted = false;

function schedule(c: AudioContext, t0: number) {
  if (!out) return;
  for (let bar = 0; bar < 8; bar++) {
    const chord = CHORDS[Math.floor(bar / 2)]!;
    const bt = t0 + bar * BAR;
    // pad: acorde suave e longo
    chord.forEach((f) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      o.detune.value = (Math.random() - 0.5) * 8;
      g.gain.setValueAtTime(0.0001, bt);
      g.gain.linearRampToValueAtTime(0.018, bt + 0.6);
      g.gain.linearRampToValueAtTime(0.0001, bt + BAR);
      o.connect(g).connect(out!);
      o.start(bt);
      o.stop(bt + BAR + 0.05);
    });
    // baixo no tempo 1
    const b = c.createOscillator();
    const bg = c.createGain();
    b.type = "sine";
    b.frequency.value = chord[0]! / 2;
    bg.gain.setValueAtTime(0.0001, bt);
    bg.gain.exponentialRampToValueAtTime(0.05, bt + 0.02);
    bg.gain.exponentialRampToValueAtTime(0.0001, bt + BEAT * 1.8);
    b.connect(bg).connect(out!);
    b.start(bt);
    b.stop(bt + BEAT * 2);
    // arpejo esparso (nem todo tempo toca: menos repetitivo)
    for (let beat = 0; beat < 4; beat++) {
      if (Math.random() < 0.45) continue;
      const nt = bt + beat * BEAT + (Math.random() < 0.3 ? BEAT / 2 : 0);
      const n = c.createOscillator();
      const ng = c.createGain();
      n.type = "sine";
      n.frequency.value = chord[Math.floor(Math.random() * chord.length)]! * 2;
      ng.gain.setValueAtTime(0.0001, nt);
      ng.gain.exponentialRampToValueAtTime(0.022, nt + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, nt + 0.6);
      n.connect(ng).connect(out!);
      n.start(nt);
      n.stop(nt + 0.65);
    }
  }
}

export const music = {
  /** Começa (se o usuário ligou a música e o som). Seguro chamar várias vezes. */
  start() {
    wanted = true;
    if (timer || !musicEnabled() || !soundEnabled()) return;
    const c = audioContext();
    const b = bus("music");
    if (!c || !b) return;
    try {
      out = c.createGain();
      out.gain.setValueAtTime(0.0001, c.currentTime);
      out.gain.linearRampToValueAtTime(1, c.currentTime + 2);
      out.connect(b);
      nextLoop = c.currentTime + 0.1;
      const tickFn = () => {
        if (c.currentTime + 1 > nextLoop) {
          schedule(c, nextLoop);
          nextLoop += LOOP;
        }
      };
      tickFn();
      timer = setInterval(tickFn, 500);
    } catch {
      /* ignore */
    }
  },
  stop() {
    wanted = false;
    if (timer) clearInterval(timer);
    timer = null;
    const c = audioContext();
    if (out && c) {
      const o = out;
      try {
        o.gain.setTargetAtTime(0.0001, c.currentTime, 0.3);
        setTimeout(() => o.disconnect(), 1500);
      } catch {
        /* ignore */
      }
    }
    out = null;
  },
  get playing() {
    return timer !== null;
  },
  get wanted() {
    return wanted;
  },
};
