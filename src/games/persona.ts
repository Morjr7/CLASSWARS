// Personalidade do computador e "tempo de pensar" humano. Tudo determinístico a partir da semente.
// A persona é sorteada UMA vez por partida (a partir da semente da partida) e muda pesos de decisão dos bots.
// Os bots recebem só `rngSeed` (contrato de GameBot); a semente local tem a forma `<partida>:bot:<versão>`,
// então `personaFromSeed` recupera a mesma persona em todas as jogadas da partida.
import { createRng, type Rng } from "./rng";
import type { BotLevel } from "./types";

export type PersonaId = "agressivo" | "cauteloso" | "blefador" | "calculista" | "imprevisivel";

export interface Persona {
  id: PersonaId;
  /** Nome curto mostrado na faixa do adversário */
  name: string;
  /** 0..1: busca captura/ataque, pede truco, atira em sequência */
  aggression: number;
  /** 0..1: evita risco, corre de truco, segura peças */
  caution: number;
  /** 0..1: frequência de blefe (truco) e de "cara de paisagem" (responde rápido sem ter nada) */
  bluff: number;
  /** 0..1: ruído na escolha (variedade) */
  chaos: number;
  /** multiplicador do tempo de pensar */
  tempo: number;
}

const BASE: Record<PersonaId, Omit<Persona, "id" | "name">> = {
  agressivo: { aggression: 0.85, caution: 0.2, bluff: 0.35, chaos: 0.3, tempo: 0.8 },
  cauteloso: { aggression: 0.25, caution: 0.85, bluff: 0.1, chaos: 0.2, tempo: 1.2 },
  blefador: { aggression: 0.6, caution: 0.35, bluff: 0.75, chaos: 0.4, tempo: 1 },
  calculista: { aggression: 0.5, caution: 0.55, bluff: 0.2, chaos: 0.1, tempo: 1.35 },
  imprevisivel: { aggression: 0.55, caution: 0.45, bluff: 0.5, chaos: 0.8, tempo: 1 },
};

const NAMES: Record<PersonaId, string[]> = {
  agressivo: ["Robô Tião Pavio Curto", "Robô Rafa Trovão", "Robô Bia Furacão"],
  cauteloso: ["Robô Dona Cida Cautela", "Robô Juca Pé-Atrás", "Robô Lia Retranca"],
  blefador: ["Robô Zeca Blefe", "Robô Malu Cara-de-Pau", "Robô Nando Lorota"],
  calculista: ["Robô Zé Calculista", "Robô Prof. Teodoro", "Robô Nina Planilha"],
  imprevisivel: ["Robô Doidão", "Robô Kiko Surpresa", "Robô Duda Sei-Lá"],
};

export const PERSONA_IDS = Object.keys(BASE) as PersonaId[];

/** Persona sorteada a partir da semente da PARTIDA. */
export function pickPersona(matchSeed: string): Persona {
  const rng = createRng(`${matchSeed}:persona`);
  const id = PERSONA_IDS[rng.int(PERSONA_IDS.length)]!;
  const names = NAMES[id];
  return { id, name: names[rng.int(names.length)]!, ...BASE[id] };
}

/** Semente da partida contida numa semente de jogada do bot (`<partida>:bot:<n>`). */
export function matchSeedOf(rngSeed: string): string {
  const i = rngSeed.indexOf(":bot:");
  return i >= 0 ? rngSeed.slice(0, i) : rngSeed;
}

export function personaFromSeed(rngSeed: string): Persona {
  return pickPersona(matchSeedOf(rngSeed));
}

// ---------------- Tempo de pensar ----------------

export type ThinkGame = "xadrez" | "damas" | "domino" | "truco" | "batalha-naval" | "outro";

export interface ThinkInput {
  game: ThinkGame;
  level: BotLevel;
  persona: Persona;
  /** nº de jogadas legais */
  legalCount: number;
  /** nº da jogada do bot na partida (0 = primeira) */
  moveIndex: number;
  /** captura/resposta óbvia (ex.: recapturar, captura obrigatória única) */
  obvious?: boolean;
  /** posição crítica (xeque, poucos lances, responder a truco, fim de jogo apertado) */
  critical?: boolean;
  /** abertura "de livro" (xadrez/damas no começo) */
  book?: boolean;
  /** blefe: às vezes responde rápido de propósito */
  bluffing?: boolean;
  rng: Rng;
}

const RANGE: Record<ThinkGame, [number, number]> = {
  xadrez: [600, 8000],
  damas: [600, 8000],
  domino: [800, 4000],
  truco: [1000, 5000],
  "batalha-naval": [700, 3500],
  outro: [500, 2500],
};

/** Mediana base (ms) por jogo. */
const MEDIAN: Record<ThinkGame, number> = {
  xadrez: 2200,
  damas: 1900,
  domino: 1500,
  truco: 1900,
  "batalha-naval": 1300,
  outro: 900,
};

const LEVEL_MULT: Record<BotLevel, number> = { facil: 0.8, medio: 1, dificil: 1.2 };

/** Normal padrão (Box–Muller) a partir do Rng determinístico. */
function gauss(rng: Rng): number {
  const u = Math.max(1e-9, rng.next());
  const v = rng.next();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Quanto o computador "pensa" nesta jogada (ms). Log-normal (nunca igual), ajustada por
 * complexidade, fase, persona e ritmo; às vezes uma hesitação longa. Jogada forçada é rápida.
 */
export function thinkTimeMs(i: ThinkInput): number {
  const [lo, hi] = RANGE[i.game];
  const { rng } = i;
  // jogada forçada: rápida (às vezes abaixo de 400 ms, como um humano que já sabia)
  if (i.legalCount <= 1) return Math.round(250 + rng.next() * 450);

  let median = MEDIAN[i.game] * LEVEL_MULT[i.level] * i.persona.tempo;
  // complexidade: mais opções, mais tempo (log suave)
  median *= 0.75 + 0.18 * Math.log2(Math.min(64, i.legalCount));
  if (i.book) median *= 0.35;
  if (i.obvious) median *= 0.45;
  if (i.critical) median *= 1.6;
  // ritmo: começa mais rápido, "esquenta" no meio do jogo
  median *= 0.85 + 0.3 * Math.min(1, i.moveIndex / 12);
  if (i.bluffing) median *= 0.4;

  const sigma = 0.35 + 0.2 * i.persona.chaos;
  let ms = median * Math.exp(sigma * gauss(rng));
  // hesitação longa de vez em quando
  if (!i.obvious && !i.book && rng.next() < 0.07 + 0.05 * i.persona.caution) ms *= 1.8 + rng.next();
  const min = i.obvious || i.bluffing ? Math.max(400, lo * 0.7) : lo;
  return Math.round(Math.min(hi, Math.max(min, ms)));
}

/** Escolha ponderada: índice i com peso w[i] (>= 0). */
export function weightedIndex(weights: number[], rng: Rng): number {
  const total = weights.reduce((a, b) => a + Math.max(0, b), 0);
  if (total <= 0) return 0;
  let r = rng.next() * total;
  for (let k = 0; k < weights.length; k++) {
    r -= Math.max(0, weights[k]!);
    if (r < 0) return k;
  }
  return weights.length - 1;
}
