// Efeitos sonoros sintetizados com Web Audio (sem arquivos de áudio, ~0 KB de download).
// Uso: import { sfx } from "@/lib/sfx"; sfx.play("move");
// Respeita: preferência "som desligado" (localStorage) e só toca depois de um gesto do usuário
// (regra dos navegadores). Nunca lança erro: se o áudio não existir, simplesmente não toca.

export type SfxName =
  | "click" // botão
  | "toggle" // interruptor
  | "move" // peça/pedra/carta colocada
  | "capture" // captura
  | "check" // xeque / alerta de jogada
  | "card" // carta deslizando
  | "deal" // distribuir cartas
  | "truco" // grito de truco
  | "hit" // acerto (batalha naval)
  | "miss" // água
  | "sink" // navio afundado
  | "domino" // pedra batendo na mesa
  | "tick" // relógio nos últimos segundos
  | "match-found" // partida encontrada
  | "win"
  | "lose"
  | "draw";

const KEY = "classwars-sound";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const listeners = new Set<(on: boolean) => void>();

export function soundEnabled() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) !== "off";
}
export function setSoundEnabled(on: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((l) => l(on));
}
export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

type Tone = {
  type?: OscillatorType;
  freq: number;
  to?: number; // glissando até
  at?: number; // atraso (s)
  dur: number; // duração (s)
  vol?: number;
};

function tone(c: AudioContext, t: Tone) {
  const start = c.currentTime + (t.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = t.type ?? "square";
  osc.frequency.setValueAtTime(t.freq, start);
  if (t.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, t.to), start + t.dur);
  const v = t.vol ?? 0.25;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(v, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + t.dur);
  osc.connect(g).connect(master!);
  osc.start(start);
  osc.stop(start + t.dur + 0.02);
}

function noise(c: AudioContext, { at = 0, dur = 0.12, vol = 0.3, lowpass = 2000 }: { at?: number; dur?: number; vol?: number; lowpass?: number }) {
  const start = c.currentTime + at;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master!);
  src.start(start);
}

const recipes: Record<SfxName, (c: AudioContext) => void> = {
  click: (c) => tone(c, { freq: 1200, to: 900, dur: 0.04, vol: 0.12 }),
  toggle: (c) => {
    tone(c, { freq: 660, dur: 0.05, vol: 0.12 });
    tone(c, { freq: 990, at: 0.05, dur: 0.06, vol: 0.12 });
  },
  move: (c) => {
    noise(c, { dur: 0.05, vol: 0.35, lowpass: 1800 });
    tone(c, { type: "triangle", freq: 220, to: 140, dur: 0.07, vol: 0.2 });
  },
  capture: (c) => {
    noise(c, { dur: 0.09, vol: 0.5, lowpass: 3000 });
    tone(c, { type: "triangle", freq: 330, to: 110, dur: 0.12, vol: 0.25 });
  },
  check: (c) => {
    tone(c, { freq: 880, dur: 0.07, vol: 0.18 });
    tone(c, { freq: 880, at: 0.1, dur: 0.07, vol: 0.18 });
  },
  card: (c) => noise(c, { dur: 0.08, vol: 0.25, lowpass: 5000 }),
  deal: (c) => {
    for (let i = 0; i < 3; i++) noise(c, { at: i * 0.07, dur: 0.06, vol: 0.22, lowpass: 5000 });
  },
  truco: (c) => {
    tone(c, { type: "sawtooth", freq: 140, to: 90, dur: 0.35, vol: 0.3 });
    tone(c, { type: "square", freq: 280, to: 520, dur: 0.18, vol: 0.18 });
    noise(c, { dur: 0.25, vol: 0.4, lowpass: 900 });
  },
  hit: (c) => {
    noise(c, { dur: 0.3, vol: 0.6, lowpass: 1200 });
    tone(c, { type: "sawtooth", freq: 180, to: 50, dur: 0.3, vol: 0.25 });
  },
  miss: (c) => {
    noise(c, { dur: 0.25, vol: 0.25, lowpass: 700 });
    tone(c, { type: "sine", freq: 600, to: 200, dur: 0.2, vol: 0.1 });
  },
  sink: (c) => {
    noise(c, { dur: 0.6, vol: 0.6, lowpass: 600 });
    tone(c, { type: "sawtooth", freq: 220, to: 40, dur: 0.7, vol: 0.25 });
    tone(c, { type: "square", freq: 110, to: 55, at: 0.2, dur: 0.5, vol: 0.15 });
  },
  domino: (c) => {
    noise(c, { dur: 0.04, vol: 0.5, lowpass: 4000 });
    tone(c, { type: "square", freq: 1600, to: 1200, dur: 0.03, vol: 0.08 });
  },
  tick: (c) => tone(c, { freq: 1500, dur: 0.025, vol: 0.1 }),
  "match-found": (c) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(c, { freq: f, at: i * 0.07, dur: 0.12, vol: 0.18 }));
  },
  win: (c) => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(c, { freq: f, at: i * 0.09, dur: 0.18, vol: 0.2 }));
    tone(c, { type: "triangle", freq: 1047, at: 0.5, dur: 0.5, vol: 0.2 });
  },
  lose: (c) => {
    [392, 330, 262, 196].forEach((f, i) => tone(c, { type: "triangle", freq: f, at: i * 0.14, dur: 0.22, vol: 0.2 }));
  },
  draw: (c) => {
    tone(c, { freq: 523, dur: 0.15, vol: 0.18 });
    tone(c, { freq: 523, at: 0.18, dur: 0.2, vol: 0.18 });
  },
};

let last: Partial<Record<SfxName, number>> = {};

export const sfx = {
  play(name: SfxName) {
    if (!soundEnabled()) return;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (now - (last[name] ?? -1e9) < 40) return; // evita "metralhadora" de sons
    last[name] = now;
    const c = audio();
    if (!c || !master) return;
    try {
      recipes[name](c);
    } catch {
      /* áudio é enfeite: nunca quebra o jogo */
    }
  },
  /** Vibração curta no celular (se permitido) — para acerto, truco, vitória. */
  buzz(pattern: number | number[] = 30) {
    if (!soundEnabled()) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* ignore */
    }
  },
  /** Só para testes */
  _reset() {
    last = {};
  },
};
