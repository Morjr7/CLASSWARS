// Busca alfa-beta das damas (usada pelo bot no navegador, direto ou dentro de um Web Worker).
// Determinística: a "pitada de erro" usa createRng(seed), nunca Math.random.
import { createRng } from "../rng";
import type { BotLevel } from "../types";
import {
  boardFromString,
  generateMoves,
  makeInPlace,
  unmakeInPlace,
  type RawBoard,
  type RawMove,
  type Side,
} from "./rules";

const MAN = 100;
const KING = 320;
const CENTER = new Set([18, 20, 27, 29, 34, 36, 43, 45]); // c3 e3 d4 f4 c5 e5 d6 f6 (aprox. centro)

/** Avaliação do ponto de vista das brancas. */
export function evaluate(b: RawBoard): number {
  let score = 0;
  let white = 0;
  let black = 0;
  for (let i = 0; i < 64; i++) {
    const v = b[i]!;
    if (v === 0) continue;
    const rank = i >> 3;
    if (v === 1) {
      white++;
      score += MAN + rank * 6 + (CENTER.has(i) ? 8 : 0) + (rank === 0 ? 6 : 0);
    } else if (v === -1) {
      black++;
      score -= MAN + (7 - rank) * 6 + (CENTER.has(i) ? 8 : 0) + (rank === 7 ? 6 : 0);
    } else if (v === 2) {
      white++;
      score += KING;
    } else {
      black++;
      score -= KING;
    }
  }
  if (white === 0) return -100000;
  if (black === 0) return 100000;
  return score;
}

interface SearchCtx {
  nodes: number;
  maxNodes: number;
  aborted: boolean;
}

function negamax(
  b: RawBoard,
  side: Side,
  depth: number,
  alpha: number,
  beta: number,
  ctx: SearchCtx,
  ply: number,
): number {
  ctx.nodes++;
  if (ctx.nodes > ctx.maxNodes) {
    ctx.aborted = true;
    return 0;
  }
  const moves = generateMoves(b, side);
  if (moves.length === 0) return -100000 + ply; // sem lances = derrota
  const forcing = moves[0]!.captures.length > 0;
  // capturas obrigatórias estendem a busca (evita o "efeito horizonte")
  if (depth <= 0 && (!forcing || depth < -6)) return side * evaluate(b);
  if (moves.length === 1 && depth > 0) depth++; // lance único: não gasta profundidade
  let best = -Infinity;
  for (const m of moves) {
    const saved = makeInPlace(b, m);
    const score = -negamax(b, side === 1 ? -1 : 1, depth - 1, -beta, -alpha, ctx, ply + 1);
    unmakeInPlace(b, m, saved);
    if (ctx.aborted) return 0;
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

const LEVELS: Record<BotLevel, { depth: number; nodes: number; blunder: number; noise: number }> = {
  facil: { depth: 2, nodes: 20_000, blunder: 0.3, noise: 60 },
  medio: { depth: 5, nodes: 120_000, blunder: 0.08, noise: 15 },
  dificil: { depth: 12, nodes: 150_000, blunder: 0, noise: 0 },
};

/** Estilo opcional (persona): muda desempates e variedade, nunca a legalidade. */
export interface SearchStyle {
  /** 0..1 prefere capturas/avançar */
  aggression: number;
  /** 0..1 ruído extra na escolha */
  chaos: number;
  /** lances já jogados na partida (abertura mais variada no começo) */
  ply: number;
}

/** Escolhe o lance (caminho em índices) para `side` no tabuleiro de 64 caracteres. */
export function searchBestMove(
  board: string,
  side: Side,
  level: BotLevel,
  seed: string,
  style?: SearchStyle,
): RawMove | null {
  const b = boardFromString(board);
  const moves = generateMoves(b, side);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0]!;
  const rng = createRng(seed);
  const cfg = LEVELS[level];
  if (rng.next() < cfg.blunder) return moves[rng.int(moves.length)]!;

  let bestScores: number[] = moves.map(() => 0);
  let order = moves.map((_, i) => i);
  // aprofundamento iterativo com limite de nós (não trava a tela por muito tempo)
  const ctx: SearchCtx = { nodes: 0, maxNodes: cfg.nodes, aborted: false }; // orçamento total de nós
  for (let depth = 1; depth <= cfg.depth; depth++) {
    const scores = moves.map(() => -Infinity);
    let alpha = -Infinity;
    for (const i of order) {
      const m = moves[i]!;
      const saved = makeInPlace(b, m);
      const s = -negamax(b, side === 1 ? -1 : 1, depth - 1, -Infinity, -alpha + 1, ctx, 1);
      unmakeInPlace(b, m, saved);
      if (ctx.aborted) break;
      scores[i] = s;
      if (s > alpha) alpha = s;
    }
    if (ctx.aborted) break;
    bestScores = scores;
    order = order.slice().sort((x, y) => (scores[y] ?? 0) - (scores[x] ?? 0));
  }
  let bestI = order[0]!;
  let bestVal = -Infinity;
  // abertura: lances quase equivalentes viram sorteio (não repete sempre a mesma linha)
  const opening = style && style.ply < 8 ? 24 : 0;
  const noise = cfg.noise + opening + (style ? style.chaos * 10 : 0);
  for (const i of order) {
    const m = moves[i]!;
    const lean = style
      ? (style.aggression - 0.5) * (m.captures.length * 12 + advance(m.path, side) * 3)
      : 0;
    const val = (bestScores[i] ?? -Infinity) + lean + (noise ? (rng.next() - 0.5) * noise : 0);
    if (val > bestVal) {
      bestVal = val;
      bestI = i;
    }
  }
  return moves[bestI]!;
}

/** Quantas fileiras o lance avança para `side`. */
function advance(path: number[], side: Side): number {
  const a = path[0]! >> 3;
  const b = path[path.length - 1]! >> 3;
  return side === 1 ? b - a : a - b;
}
