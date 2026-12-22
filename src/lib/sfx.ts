// Efeitos sonoros sintetizados com Web Audio (sem arquivos de áudio, ~0 KB de download).
// Uso: import { sfx } from "@/lib/sfx"; sfx.play("move");
// Respeita: preferência "som desligado" (localStorage) e só toca depois de um gesto do usuário
// (regra dos navegadores). Nunca lança erro: se o áudio não existir, simplesmente não toca.
//
// Cadeia de áudio: fonte → categoria (interface | jogo | música) → mestre → saída.
// Os sons são "físicos": ruído filtrado + ressonâncias curtas (madeira, osso, papel, água),
// com pequena variação aleatória de altura/tempo a cada toque para não soar repetitivo.

export type SfxName =
  | "click" // botão
  | "toggle" // interruptor
  | "hover" // passar o mouse (bem baixo)
  | "move" // peça de madeira colocada (xadrez/damas)
  | "capture" // captura
  | "promote" // promoção / virar dama
  | "check" // xeque / alerta de jogada
  | "card" // carta deslizando / jogada
  | "deal" // distribuir cartas
  | "shuffle" // embaralhar (riffle)
  | "truco" // pedido de truco (impacto + whoosh)
  | "shot" // disparo de canhão
  | "hit" // acerto (explosão)
  | "miss" // água (splash)
  | "sink" // navio afundado (grave + bolhas)
  | "domino" // pedra batendo na mesa
  | "domino-draw" // comprar do monte (rolagem)
  | "domino-shuffle" // embaralhar pedras
  | "tick" // relógio nos últimos segundos (tique)
  | "tock" // relógio (taque)
  | "match-found" // partida encontrada
  | "medal" // conquista de medalha
  | "level-up" // subir de nível
  | "win"
  | "lose"
  | "draw";

export type SfxCategory = "ui" | "game" | "music";

const CATEGORY: Record<SfxName, SfxCategory> = {
  click: "ui",
  toggle: "ui",
  hover: "ui",
  "match-found": "ui",
  medal: "ui",
  "level-up": "ui",
  win: "ui",
  lose: "ui",
  draw: "ui",
  move: "game",
  capture: "game",
  promote: "game",
  check: "game",
  card: "game",
  deal: "game",
  shuffle: "game",
  truco: "game",
  shot: "game",
  hit: "game",
  miss: "game",
  sink: "game",
  domino: "game",
  "domino-draw": "game",
  "domino-shuffle": "game",
  tick: "game",
  tock: "game",
};
export const sfxCategory = (n: SfxName) => CATEGORY[n];

const KEY = "classwars-sound";
const MIX_KEY = "classwars-sound-mix";
export type SoundMix = { master: number; ui: number; game: number; music: number };
export const DEFAULT_MIX: SoundMix = { master: 0.7, ui: 0.6, game: 0.9, music: 0.35 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let buses: Partial<Record<SfxCategory, GainNode>> = {};
let noiseBuf: AudioBuffer | null = null;
const listeners = new Set<(on: boolean) => void>();
const mixListeners = new Set<(m: SoundMix) => void>();

const hasStorage = () => typeof window !== "undefined" && typeof localStorage !== "undefined";

export function soundEnabled() {
  if (!hasStorage()) return false;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return false;
  }
}
export function setSoundEnabled(on: boolean) {
  if (!hasStorage()) return;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l(on));
}
export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const clamp01 = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);

export function getMix(): SoundMix {
  if (!hasStorage()) return { ...DEFAULT_MIX };
  try {
    const raw = JSON.parse(localStorage.getItem(MIX_KEY) ?? "{}") as Partial<SoundMix>;
    return {
      master: clamp01(raw.master, DEFAULT_MIX.master),
      ui: clamp01(raw.ui, DEFAULT_MIX.ui),
      game: clamp01(raw.game, DEFAULT_MIX.game),
      music: clamp01(raw.music, DEFAULT_MIX.music),
    };
  } catch {
    return { ...DEFAULT_MIX };
  }
}
export function setMix(patch: Partial<SoundMix>) {
  const m = { ...getMix(), ...patch };
  const safe: SoundMix = {
    master: clamp01(m.master, DEFAULT_MIX.master),
    ui: clamp01(m.ui, DEFAULT_MIX.ui),
    game: clamp01(m.game, DEFAULT_MIX.game),
    music: clamp01(m.music, DEFAULT_MIX.music),
  };
  if (hasStorage()) {
    try {
      localStorage.setItem(MIX_KEY, JSON.stringify(safe));
    } catch {
      /* ignore */
    }
  }
  applyMix(safe);
  mixListeners.forEach((l) => l(safe));
  return safe;
}
export function onMixChange(fn: (m: SoundMix) => void) {
  mixListeners.add(fn);
  return () => mixListeners.delete(fn);
}

function applyMix(m: SoundMix) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(m.master, t, 0.03);
  (["ui", "game", "music"] as const).forEach((k) => buses[k]?.gain.setTargetAtTime(m[k], t, 0.03));
}

/** Contexto de áudio compartilhado (também usado pela música). null se não houver Web Audio. */
export function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      // compressor suave: evita estourar quando vários sons tocam juntos
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master.connect(comp).connect(ctx.destination);
      buses = {};
      (["ui", "game", "music"] as const).forEach((k) => {
        const g = ctx!.createGain();
        g.connect(master!);
        buses[k] = g;
      });
      const m = getMix();
      master.gain.value = m.master;
      buses.ui!.gain.value = m.ui;
      buses.game!.gain.value = m.game;
      buses.music!.gain.value = m.music;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}
export function bus(cat: SfxCategory): GainNode | null {
  return buses[cat] ?? null;
}

// ---------- primitivas ----------
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
/** variação de altura: ±cents */
const vary = (f: number, cents = 60) => f * 2 ** (rnd(-cents, cents) / 1200);

type Out = AudioNode;

type Tone = {
  type?: OscillatorType;
  freq: number;
  to?: number; // glissando até
  at?: number; // atraso (s)
  dur: number; // duração (s)
  vol?: number;
  attack?: number;
};

function tone(c: AudioContext, out: Out, t: Tone) {
  const start = c.currentTime + (t.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = t.type ?? "square";
  osc.frequency.setValueAtTime(t.freq, start);
  if (t.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, t.to), start + t.dur);
  const v = t.vol ?? 0.25;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(v, start + (t.attack ?? 0.006));
  g.gain.exponentialRampToValueAtTime(0.0001, start + t.dur);
  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + t.dur + 0.03);
}

function whiteNoise(c: AudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const len = c.sampleRate; // 1 s reaproveitado
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

type Noise = {
  at?: number;
  dur?: number;
  vol?: number;
  filter?: BiquadFilterType;
  freq?: number;
  to?: number; // varredura do filtro
  q?: number;
  attack?: number;
};
function noise(c: AudioContext, out: Out, n: Noise) {
  const start = c.currentTime + (n.at ?? 0);
  const dur = n.dur ?? 0.1;
  const src = c.createBufferSource();
  src.buffer = whiteNoise(c);
  const f = c.createBiquadFilter();
  f.type = n.filter ?? "lowpass";
  f.frequency.setValueAtTime(n.freq ?? 2000, start);
  if (n.to) f.frequency.exponentialRampToValueAtTime(Math.max(20, n.to), start + dur);
  f.Q.value = n.q ?? 0.8;
  const g = c.createGain();
  const v = n.vol ?? 0.3;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(v, start + (n.attack ?? 0.002));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(out);
  src.start(start, Math.random() * 0.5);
  src.stop(start + dur + 0.03);
}

/** Ressonância curta (corpo do objeto): senoide amortecida. */
const ring = (c: AudioContext, out: Out, freq: number, dur: number, vol: number, at = 0) =>
  tone(c, out, { type: "sine", freq, to: freq * 0.97, dur, vol, at, attack: 0.002 });

// ---------- receitas ----------
const wood = (c: AudioContext, o: Out, at = 0, weight = 1) => {
  const base = vary(rnd(170, 230), 80);
  noise(c, o, { at, dur: 0.035, vol: 0.55 * weight, filter: "bandpass", freq: vary(1800), q: 1.2 });
  ring(c, o, base, 0.09, 0.32 * weight, at);
  ring(c, o, base * 2.76, 0.05, 0.12 * weight, at);
  noise(c, o, { at: at + 0.004, dur: 0.06, vol: 0.12 * weight, freq: 600 }); // mesa
};
const bone = (c: AudioContext, o: Out, at = 0, vol = 1) => {
  noise(c, o, { at, dur: 0.025, vol: 0.6 * vol, filter: "highpass", freq: vary(2500, 120), q: 0.7 });
  ring(c, o, vary(1900, 120), 0.035, 0.14 * vol, at);
  ring(c, o, vary(3100, 120), 0.025, 0.07 * vol, at);
  noise(c, o, { at: at + 0.006, dur: 0.05, vol: 0.18 * vol, filter: "bandpass", freq: 700, q: 1 });
};
const paper = (c: AudioContext, o: Out, at = 0, vol = 1, dur = 0.07) =>
  noise(c, o, { at, dur: vary(dur, 200), vol: 0.3 * vol, filter: "bandpass", freq: vary(4200, 200), to: 2200, q: 0.9, attack: 0.008 });

const recipes: Record<SfxName, (c: AudioContext, o: Out) => void> = {
  click: (c, o) => {
    const f = vary(rnd(1300, 1700), 120);
    tone(c, o, { type: "triangle", freq: f, to: f * 0.7, dur: 0.035, vol: 0.12 });
    noise(c, o, { dur: 0.012, vol: 0.08, filter: "highpass", freq: 3000 });
  },
  hover: (c, o) => tone(c, o, { type: "sine", freq: vary(2400, 150), dur: 0.02, vol: 0.03 }),
  toggle: (c, o) => {
    tone(c, o, { type: "triangle", freq: 660, dur: 0.05, vol: 0.14 });
    tone(c, o, { type: "triangle", freq: 990, at: 0.05, dur: 0.07, vol: 0.14 });
  },
  move: (c, o) => wood(c, o),
  capture: (c, o) => {
    wood(c, o, 0, 1.1);
    wood(c, o, rnd(0.05, 0.08), 0.6); // a peça capturada batendo de lado
    noise(c, o, { at: 0.02, dur: 0.12, vol: 0.12, filter: "bandpass", freq: 900, q: 0.6 });
  },
  promote: (c, o) => {
    wood(c, o);
    [784, 988, 1319].forEach((f, i) => tone(c, o, { type: "triangle", freq: f, at: 0.06 + i * 0.06, dur: 0.18, vol: 0.12 }));
  },
  check: (c, o) => {
    wood(c, o, 0, 0.9);
    tone(c, o, { type: "triangle", freq: 1175, at: 0.05, dur: 0.12, vol: 0.16 });
    tone(c, o, { type: "triangle", freq: 1568, at: 0.13, dur: 0.18, vol: 0.13 });
  },
  card: (c, o) => {
    paper(c, o, 0, 1, 0.09);
    noise(c, o, { at: 0.07, dur: 0.02, vol: 0.2, filter: "bandpass", freq: 1500, q: 1 }); // pousa na mesa
  },
  deal: (c, o) => {
    for (let i = 0; i < 3; i++) {
      const at = i * rnd(0.085, 0.11);
      paper(c, o, at, 0.9, 0.06);
      noise(c, o, { at: at + 0.05, dur: 0.015, vol: 0.15, filter: "bandpass", freq: 1400, q: 1 });
    }
  },
  shuffle: (c, o) => {
    // riffle: dezenas de cartas batendo rápido, acelerando, e o "bridge" no fim
    let at = 0;
    for (let i = 0; i < 26; i++) {
      at += rnd(0.012, 0.024) * (1 - i / 60);
      paper(c, o, at, rnd(0.35, 0.6), 0.025);
    }
    noise(c, o, { at: at + 0.05, dur: 0.25, vol: 0.18, filter: "bandpass", freq: 3000, to: 1200, attack: 0.04 });
  },
  truco: (c, o) => {
    // tapa na mesa + whoosh subindo + "estalo"
    noise(c, o, { dur: 0.18, vol: 0.7, freq: 500, to: 120 });
    tone(c, o, { type: "sine", freq: 90, to: 45, dur: 0.3, vol: 0.45 });
    noise(c, o, { at: 0.05, dur: 0.35, vol: 0.3, filter: "bandpass", freq: 400, to: 4000, q: 2, attack: 0.15 });
    tone(c, o, { type: "sawtooth", freq: 220, to: 660, at: 0.08, dur: 0.25, vol: 0.06, attack: 0.1 });
  },
  shot: (c, o) => {
    noise(c, o, { dur: 0.35, vol: 0.7, freq: 700, to: 80 });
    tone(c, o, { type: "sine", freq: 70, to: 35, dur: 0.35, vol: 0.5 });
  },
  hit: (c, o) => {
    noise(c, o, { dur: 0.6, vol: 0.8, freq: 2500, to: 100, attack: 0.004 });
    tone(c, o, { type: "sine", freq: 80, to: 30, dur: 0.5, vol: 0.55 });
    for (let i = 0; i < 5; i++) noise(c, o, { at: 0.1 + rnd(0, 0.4), dur: 0.03, vol: 0.15, filter: "highpass", freq: 2000 }); // destroços
  },
  miss: (c, o) => {
    noise(c, o, { dur: 0.45, vol: 0.45, filter: "bandpass", freq: 1800, to: 500, q: 0.7, attack: 0.01 });
    for (let i = 0; i < 4; i++) {
      const f = rnd(500, 1100);
      tone(c, o, { type: "sine", freq: f, to: f * 1.8, at: 0.15 + i * rnd(0.05, 0.09), dur: 0.05, vol: 0.06 });
    }
  },
  sink: (c, o) => {
    recipes.hit(c, o);
    tone(c, o, { type: "sawtooth", freq: 110, to: 35, at: 0.2, dur: 1.1, vol: 0.12, attack: 0.1 }); // casco rangendo
    for (let i = 0; i < 10; i++) {
      const f = rnd(250, 700);
      tone(c, o, { type: "sine", freq: f, to: f * 2, at: 0.5 + i * rnd(0.06, 0.12), dur: 0.06, vol: 0.07 }); // bolhas
    }
  },
  domino: (c, o) => bone(c, o),
  "domino-draw": (c, o) => {
    noise(c, o, { dur: 0.22, vol: 0.12, filter: "bandpass", freq: 1200, q: 0.6, attack: 0.05 }); // arrastar
    bone(c, o, 0.18, 0.5);
    bone(c, o, 0.24, 0.3);
  },
  "domino-shuffle": (c, o) => {
    let at = 0;
    for (let i = 0; i < 18; i++) {
      at += rnd(0.03, 0.07);
      bone(c, o, at, rnd(0.2, 0.5));
    }
    noise(c, o, { dur: at, vol: 0.08, filter: "bandpass", freq: 900, q: 0.5, attack: 0.1 });
  },
  tick: (c, o) => {
    noise(c, o, { dur: 0.012, vol: 0.25, filter: "bandpass", freq: 4000, q: 3 });
    ring(c, o, 2200, 0.02, 0.06);
  },
  tock: (c, o) => {
    noise(c, o, { dur: 0.014, vol: 0.25, filter: "bandpass", freq: 2600, q: 3 });
    ring(c, o, 1500, 0.025, 0.06);
  },
  "match-found": (c, o) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(c, o, { freq: f, at: i * 0.07, dur: 0.12, vol: 0.12 }));
    tone(c, o, { type: "triangle", freq: 1568, at: 0.3, dur: 0.35, vol: 0.12 });
  },
  medal: (c, o) => {
    [1319, 1568, 2093, 2637].forEach((f, i) => {
      ring(c, o, f, 0.6, 0.1, i * 0.05);
      ring(c, o, f * 2.4, 0.3, 0.03, i * 0.05);
    });
    noise(c, o, { dur: 0.5, vol: 0.05, filter: "highpass", freq: 7000, attack: 0.1 });
  },
  "level-up": (c, o) => {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(c, o, { freq: f, at: i * 0.06, dur: 0.1, vol: 0.12 }));
    [523, 659, 784].forEach((f) => tone(c, o, { type: "triangle", freq: f * 2, at: 0.32, dur: 0.6, vol: 0.09 }));
  },
  win: (c, o) => {
    // fanfarra 8-bit + acorde final
    const seq: [number, number, number][] = [
      [523, 0, 0.1],
      [523, 0.11, 0.08],
      [523, 0.2, 0.08],
      [698, 0.3, 0.3],
      [880, 0.62, 0.12],
      [784, 0.76, 0.12],
      [880, 0.9, 0.1],
    ];
    seq.forEach(([f, at, d]) => tone(c, o, { freq: f, at, dur: d, vol: 0.12 }));
    [698, 880, 1047, 1397].forEach((f) => tone(c, o, { type: "triangle", freq: f, at: 1.02, dur: 0.9, vol: 0.1 }));
    tone(c, o, { type: "triangle", freq: 175, at: 1.02, dur: 0.9, vol: 0.18 });
  },
  lose: (c, o) => {
    [392, 370, 349].forEach((f, i) => tone(c, o, { type: "triangle", freq: f, at: i * 0.22, dur: 0.2, vol: 0.16 }));
    tone(c, o, { type: "triangle", freq: 330, to: 300, at: 0.66, dur: 0.7, vol: 0.16 });
    tone(c, o, { type: "sine", freq: 82, at: 0.66, dur: 0.7, vol: 0.2 });
  },
  draw: (c, o) => {
    tone(c, o, { type: "triangle", freq: 523, dur: 0.15, vol: 0.15 });
    tone(c, o, { type: "triangle", freq: 587, at: 0.18, dur: 0.15, vol: 0.15 });
    [523, 659].forEach((f) => tone(c, o, { type: "triangle", freq: f, at: 0.36, dur: 0.5, vol: 0.1 }));
  },
};

let last: Partial<Record<SfxName, number>> = {};

export const sfx = {
  play(name: SfxName, opts: { delay?: number } = {}) {
    if (!soundEnabled()) return;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (now - (last[name] ?? -1e9) < 40) return; // evita "metralhadora" de sons
    last[name] = now;
    const run = () => {
      const c = audioContext();
      const out = bus(CATEGORY[name]);
      if (!c || !out) return;
      try {
        recipes[name](c, out);
      } catch {
        /* áudio é enfeite: nunca quebra o jogo */
      }
    };
    if (opts.delay && opts.delay > 0) setTimeout(run, opts.delay);
    else run();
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
  names: Object.keys(recipes) as SfxName[],
  /** Só para testes */
  _reset() {
    last = {};
  },
};
