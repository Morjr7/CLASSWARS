// Motor do dominó 1×1 (docs/arquitetura-partidas.md §3.3).
// TypeScript puro: roda no navegador (mesa e bot) e no servidor (juiz).
// Sem React, sem Math.random, sem Date.now: toda a sorte vem de createRng(semente).
import { createRng } from "../rng";
import { IllegalMoveError } from "../types";
import type { GameEngine, GameResult, Seat } from "../types";

/** Pedra normalizada: [menor, maior]. */
export type Tile = [number, number];
export type Side = "left" | "right";

export interface PlayMove {
  type: "play";
  tile: Tile;
  side: Side;
}
export type DominoMove = PlayMove;

/** Pedra já na mesa. `inner` encosta na pedra anterior (rumo ao centro), `outer` vira a nova ponta. */
export interface PlacedTile {
  tile: Tile;
  inner: number;
  outer: number;
  seat: Seat;
}
export interface CenterTile {
  tile: Tile;
  /** valor virado para a esquerda */
  a: number;
  /** valor virado para a direita */
  b: number;
  seat: Seat;
}
export interface DominoLine {
  center: CenterTile | null;
  /** do centro para fora (esquerda) */
  left: PlacedTile[];
  /** do centro para fora (direita) */
  right: PlacedTile[];
}

/** Eventos públicos da mão atual (os dois jogadores veem). */
export type DominoEvent =
  | { t: "play"; seat: Seat; tile: Tile; side: Side | "center" }
  | { t: "draw"; seat: Seat; count: number; ends: [number, number] }
  | { t: "pass"; seat: Seat; ends: [number, number] };

export interface HandSummary {
  handNo: number;
  /** null = empate no jogo trancado */
  winner: Seat | null;
  reason: "domino" | "blocked";
  points: number;
  /** soma de pontos que sobrou na mão de cada um */
  pips: [number, number];
  /** pedras que sobraram (reveladas no fim da mão para conferir a contagem) */
  remaining: [Tile[], Tile[]];
}

export interface DominoState {
  v: 1;
  seed: string;
  target: number;
  mirror: boolean;
  handNo: number;
  hands: [Tile[], Tile[]];
  boneyard: Tile[];
  line: DominoLine;
  turn: Seat | null;
  /** pedra obrigatória de saída (primeira mão: maior bucha) */
  opener: Tile | null;
  handStarter: Seat;
  score: [number, number];
  log: DominoEvent[];
  lastHand: HandSummary | null;
  timeouts: [number, number];
  result: GameResult | null;
  moveNo: number;
}

export interface DominoView {
  game: "domino";
  seat: Seat;
  myHand: Tile[];
  opponentCount: number;
  boneyardCount: number;
  line: DominoLine;
  ends: [number, number] | null;
  turn: Seat | null;
  /** jogadas válidas deste jogador agora (vazio se não é a vez dele) */
  legal: DominoMove[];
  score: [number, number];
  target: number;
  handNo: number;
  handStarter: Seat;
  log: DominoEvent[];
  lastHand: HandSummary | null;
  timeouts: [number, number];
  result: GameResult | null;
  moveNo: number;
  mirror: boolean;
}

export const DEFAULT_TARGET = 50;
export const TOURNAMENT_TARGET = 100;
export const HAND_SIZE = 7;
/** Na 3ª vez que o tempo esgota o jogador perde; nas duas primeiras o motor joga por ele. */
export const MAX_TIMEOUTS = 3;
const MAX_HANDS = 80;

// ---------- utilidades de pedra ----------

export function norm(a: number, b: number): Tile {
  return a <= b ? [a, b] : [b, a];
}
export function tileKey(t: readonly [number, number]): string {
  const [a, b] = norm(t[0], t[1]);
  return `${a}-${b}`;
}
export function sameTile(x: readonly [number, number], y: readonly [number, number]): boolean {
  return tileKey(x) === tileKey(y);
}
export function isDouble(t: readonly [number, number]): boolean {
  return t[0] === t[1];
}
export function pips(t: readonly [number, number]): number {
  return t[0] + t[1];
}
export function handPips(h: readonly (readonly [number, number])[]): number {
  return h.reduce((s, t) => s + pips(t), 0);
}
export function fullSet(): Tile[] {
  const out: Tile[] = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) out.push([a, b]);
  return out;
}
export function lineEnds(line: DominoLine): [number, number] | null {
  if (!line.center) return null;
  const l = line.left.length ? line.left[line.left.length - 1]!.outer : line.center.a;
  const r = line.right.length ? line.right[line.right.length - 1]!.outer : line.center.b;
  return [l, r];
}
export function lineTiles(line: DominoLine): Tile[] {
  if (!line.center) return [];
  return [line.center.tile, ...line.left.map((p) => p.tile), ...line.right.map((p) => p.tile)];
}
export function fits(t: readonly [number, number], end: number): boolean {
  return t[0] === end || t[1] === end;
}
export function canPlayAny(hand: readonly Tile[], ends: [number, number] | null): boolean {
  if (!ends) return hand.length > 0;
  return hand.some((t) => fits(t, ends[0]) || fits(t, ends[1]));
}

/** Ordem de "força" para decidir quem sai: buchas primeiro (6-6 > 5-5 ...), depois a mais pesada. */
function openerRank(t: Tile): number {
  if (isDouble(t)) return 1000 + t[0];
  return pips(t) * 10 + Math.max(t[0], t[1]);
}

function other(s: Seat): Seat {
  return s === 0 ? 1 : 0;
}

function cloneState(s: DominoState): DominoState {
  return {
    ...s,
    hands: [
      s.hands[0].map((t) => [t[0], t[1]] as Tile),
      s.hands[1].map((t) => [t[0], t[1]] as Tile),
    ],
    boneyard: s.boneyard.map((t) => [t[0], t[1]] as Tile),
    line: {
      center: s.line.center ? { ...s.line.center, tile: [...s.line.center.tile] as Tile } : null,
      left: s.line.left.map((p) => ({ ...p, tile: [...p.tile] as Tile })),
      right: s.line.right.map((p) => ({ ...p, tile: [...p.tile] as Tile })),
    },
    score: [s.score[0], s.score[1]],
    log: s.log.slice(),
    timeouts: [s.timeouts[0], s.timeouts[1]],
  };
}

// ---------- distribuição ----------

function deal(
  seed: string,
  handNo: number,
  mirror: boolean,
): { hands: [Tile[], Tile[]]; boneyard: Tile[] } {
  const rng = createRng(`${seed}|domino|hand:${handNo}`);
  const deck = rng.shuffle(fullSet());
  const h0 = deck.slice(0, HAND_SIZE);
  const h1 = deck.slice(HAND_SIZE, HAND_SIZE * 2);
  const boneyard = deck.slice(HAND_SIZE * 2);
  return { hands: mirror ? [h1, h0] : [h0, h1], boneyard };
}

function startHand(s: DominoState, handNo: number, starter: Seat | null): void {
  const d = deal(s.seed, handNo, s.mirror);
  s.handNo = handNo;
  s.hands = d.hands;
  s.boneyard = d.boneyard;
  s.line = { center: null, left: [], right: [] };
  s.log = [];
  if (starter === null) {
    // Primeira mão: sai quem tem a maior bucha (ou a pedra mais alta), e sai com ela.
    let best: { seat: Seat; tile: Tile; rank: number } | null = null;
    for (const seat of [0, 1] as Seat[]) {
      for (const t of s.hands[seat]) {
        const r = openerRank(t);
        if (!best || r > best.rank) best = { seat, tile: t, rank: r };
      }
    }
    s.handStarter = best!.seat;
    s.opener = [best!.tile[0], best!.tile[1]];
  } else {
    s.handStarter = starter;
    s.opener = null;
  }
  s.turn = s.handStarter;
}

function endHand(s: DominoState, winner: Seat | null, reason: "domino" | "blocked"): void {
  const p: [number, number] = [handPips(s.hands[0]), handPips(s.hands[1])];
  let points = 0;
  if (winner !== null) {
    points = p[other(winner)];
    s.score[winner] += points;
  }
  s.lastHand = {
    handNo: s.handNo,
    winner,
    reason,
    points,
    pips: p,
    remaining: [
      s.hands[0].map((t) => [t[0], t[1]] as Tile),
      s.hands[1].map((t) => [t[0], t[1]] as Tile),
    ],
  };
  const leader: Seat | null = s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1;
  if (winner !== null && s.score[winner] >= s.target) {
    s.turn = null;
    s.result = { winner, reason: "points", score: [s.score[0], s.score[1]] };
    return;
  }
  if (s.handNo >= MAX_HANDS) {
    s.turn = null;
    s.result = { winner: leader, reason: "hand-limit", score: [s.score[0], s.score[1]] };
    return;
  }
  // Próxima mão: sai quem ganhou; no empate do trancado, alterna quem sai.
  const nextStarter = winner ?? other(s.handStarter);
  startHand(s, s.handNo + 1, nextStarter);
}

/** Passa a vez para `p`, resolvendo sozinho as compras e os passes obrigatórios. */
function advance(s: DominoState, p: Seat): void {
  let passes = 0;
  for (let guard = 0; guard < 8; guard++) {
    const ends = lineEnds(s.line);
    if (canPlayAny(s.hands[p], ends)) {
      s.turn = p;
      return;
    }
    if (s.boneyard.length > 0 && ends) {
      let count = 0;
      let playable = false;
      while (s.boneyard.length > 0) {
        const t = s.boneyard.shift()!;
        s.hands[p].push(t);
        count++;
        if (fits(t, ends[0]) || fits(t, ends[1])) {
          playable = true;
          break;
        }
      }
      s.log.push({ t: "draw", seat: p, count, ends: [ends[0], ends[1]] });
      if (playable) {
        s.turn = p;
        return;
      }
    }
    s.log.push({ t: "pass", seat: p, ends: ends ? [ends[0], ends[1]] : [0, 0] });
    passes++;
    if (passes >= 2) {
      // Jogo trancado: vence quem tem menos pontos na mão.
      const a = handPips(s.hands[0]);
      const b = handPips(s.hands[1]);
      const w: Seat | null = a === b ? null : a < b ? 0 : 1;
      endHand(s, w, "blocked");
      return;
    }
    p = other(p);
  }
}

function legalFor(s: DominoState, seat: Seat): DominoMove[] {
  if (s.result || s.turn !== seat) return [];
  const hand = s.hands[seat];
  const ends = lineEnds(s.line);
  if (!ends) {
    if (s.opener) {
      const op = s.opener;
      return hand.some((t) => sameTile(t, op))
        ? [{ type: "play", tile: [op[0], op[1]], side: "left" }]
        : [];
    }
    return hand.map((t) => ({ type: "play", tile: [t[0], t[1]] as Tile, side: "left" as Side }));
  }
  const out: DominoMove[] = [];
  for (const t of hand) {
    if (fits(t, ends[0])) out.push({ type: "play", tile: [t[0], t[1]], side: "left" });
    if (fits(t, ends[1])) out.push({ type: "play", tile: [t[0], t[1]], side: "right" });
  }
  return out;
}

function place(s: DominoState, seat: Seat, tile: Tile, side: Side): Side | "center" {
  const ends = lineEnds(s.line);
  if (!ends || !s.line.center) {
    s.line.center = { tile: [tile[0], tile[1]], a: tile[0], b: tile[1], seat };
    return "center";
  }
  const end = side === "left" ? ends[0] : ends[1];
  const outer = tile[0] === end ? tile[1] : tile[0];
  const placed: PlacedTile = { tile: [tile[0], tile[1]], inner: end, outer, seat };
  if (side === "left") s.line.left.push(placed);
  else s.line.right.push(placed);
  return side;
}

function parseMove(raw: unknown): DominoMove {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new IllegalMoveError("bad-move");
  const r = raw as { type?: unknown; tile?: unknown; side?: unknown };
  if (r.type !== "play") throw new IllegalMoveError("bad-move-type");
  const t = r.tile;
  if (!Array.isArray(t) || t.length !== 2) throw new IllegalMoveError("bad-tile");
  const [a, b] = t as unknown[];
  if (
    typeof a !== "number" ||
    typeof b !== "number" ||
    !Number.isInteger(a) ||
    !Number.isInteger(b) ||
    a < 0 ||
    a > 6 ||
    b < 0 ||
    b > 6
  ) {
    throw new IllegalMoveError("bad-tile");
  }
  const side = r.side === undefined ? "left" : r.side;
  if (side !== "left" && side !== "right") throw new IllegalMoveError("bad-side");
  return { type: "play", tile: norm(a, b), side };
}

function applyMove(state: DominoState, seat: Seat, rawMove: DominoMove): DominoState {
  if (state.result) throw new IllegalMoveError("game-over");
  if (seat !== 0 && seat !== 1) throw new IllegalMoveError("bad-seat");
  if (state.turn !== seat) throw new IllegalMoveError("not-your-turn");
  const move = parseMove(rawMove);
  const s = cloneState(state);
  const hand = s.hands[seat];
  const idx = hand.findIndex((t) => sameTile(t, move.tile));
  if (idx < 0) throw new IllegalMoveError("tile-not-in-hand");
  const ends = lineEnds(s.line);
  if (!ends) {
    if (s.opener && !sameTile(s.opener, move.tile))
      throw new IllegalMoveError("must-open-with-highest");
  } else {
    const end = move.side === "left" ? ends[0] : ends[1];
    if (!fits(move.tile, end)) throw new IllegalMoveError("tile-does-not-fit");
  }
  hand.splice(idx, 1);
  const where = place(s, seat, move.tile, move.side);
  s.log.push({ t: "play", seat, tile: [move.tile[0], move.tile[1]], side: where });
  s.moveNo++;
  if (hand.length === 0) {
    endHand(s, seat, "domino");
    return s;
  }
  advance(s, other(seat));
  return s;
}

/** Jogada automática (tempo esgotado): a pedra válida mais pesada, ponta esquerda primeiro. */
export function autoMove(state: DominoState, seat: Seat): DominoMove | null {
  const moves = legalFor(state, seat);
  if (!moves.length) return null;
  let best = moves[0]!;
  for (const m of moves) {
    const k = pips(m.tile) * 100 + (isDouble(m.tile) ? 50 : 0);
    const kb = pips(best.tile) * 100 + (isDouble(best.tile) ? 50 : 0);
    if (k > kb) best = m;
  }
  return best;
}

export const engine: GameEngine<DominoState, DominoMove, DominoView> = {
  id: "domino",
  init(seed, options) {
    const opts = (options ?? {}) as { target?: unknown; mirror?: unknown };
    const target =
      typeof opts.target === "number" &&
      Number.isInteger(opts.target) &&
      opts.target >= 5 &&
      opts.target <= 500
        ? opts.target
        : DEFAULT_TARGET;
    const s: DominoState = {
      v: 1,
      seed: String(seed),
      target,
      mirror: opts.mirror === true,
      handNo: 0,
      hands: [[], []],
      boneyard: [],
      line: { center: null, left: [], right: [] },
      turn: null,
      opener: null,
      handStarter: 0,
      score: [0, 0],
      log: [],
      lastHand: null,
      timeouts: [0, 0],
      result: null,
      moveNo: 0,
    };
    startHand(s, 1, null);
    return s;
  },
  turn(state) {
    return state.result ? null : state.turn;
  },
  pendingSeats(state) {
    return state.result || state.turn === null ? [] : [state.turn];
  },
  legalMoves(state, seat) {
    return legalFor(state, seat);
  },
  applyMove,
  forfeit(state, seat, reason) {
    if (state.result) return state;
    if (reason === "timeout") {
      if (state.turn !== seat) return state;
      const used = state.timeouts[seat] + 1;
      if (used < MAX_TIMEOUTS) {
        const m = autoMove(state, seat);
        if (m) {
          const next = applyMove(state, seat, m);
          const t: [number, number] = [next.timeouts[0], next.timeouts[1]];
          t[seat] = used;
          return { ...next, timeouts: t };
        }
      }
    }
    const s = cloneState(state);
    if (reason === "timeout") s.timeouts[seat] = state.timeouts[seat] + 1;
    s.turn = null;
    s.result = { winner: other(seat), reason, score: [s.score[0], s.score[1]] };
    return s;
  },
  result(state) {
    return state.result;
  },
  view(state, seat) {
    return {
      game: "domino",
      seat,
      myHand: state.hands[seat].map((t) => [t[0], t[1]] as Tile),
      opponentCount: state.hands[other(seat)].length,
      boneyardCount: state.boneyard.length,
      line: JSON.parse(JSON.stringify(state.line)) as DominoLine,
      ends: lineEnds(state.line),
      turn: state.result ? null : state.turn,
      legal: legalFor(state, seat),
      score: [state.score[0], state.score[1]],
      target: state.target,
      handNo: state.handNo,
      handStarter: state.handStarter,
      log: JSON.parse(JSON.stringify(state.log)) as DominoEvent[],
      lastHand: state.lastHand ? (JSON.parse(JSON.stringify(state.lastHand)) as HandSummary) : null,
      timeouts: [state.timeouts[0], state.timeouts[1]],
      result: state.result ? { ...state.result } : null,
      moveNo: state.moveNo,
      mirror: state.mirror,
    };
  },
  parseMove,
};
