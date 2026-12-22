// Motor das damas brasileiras (docs/arquitetura-partidas.md §3.2).
// Puro: roda no navegador e no servidor (Cloudflare Worker). Sem React, sem Math.random, sem Date.now.
import { IllegalMoveError, type GameEngine, type GameResult, type Seat } from "../types";
import {
  applyRaw,
  boardFromString,
  boardToString,
  generateMoves,
  initialBoard,
  isDark,
  sqIndex,
  sqName,
  type RawBoard,
  type RawMove,
  type Side,
} from "./rules";

/** Lance enviado pela rede: casas visitadas, da origem ao destino (captura múltipla = várias casas). */
export interface DamasMove {
  path: string[];
}

export interface DamasHistoryEntry {
  seat: Seat;
  path: string[];
  captures: string[];
  promoted: boolean;
  /** a peça que andou era dama? */
  king: boolean;
}

export interface DamasState {
  v: 1;
  /** 64 caracteres: "." vazio, "w" peça branca, "W" dama branca, "b" peça preta, "B" dama preta. Índice = fileira*8 + coluna. */
  board: string;
  turn: Seat;
  history: DamasHistoryEntry[];
  /** posições (tabuleiro + vez) desde o último lance irreversível, para a tripla repetição */
  positions: string[];
  /** lances seguidos (de qualquer lado) só de damas e sem captura */
  kingOnlyPlies: number;
  result: GameResult | null;
  drawOffer: Seat | null;
}

/** Sem informação escondida: a visão é o próprio estado. */
export type DamasView = DamasState;

/** Lance detalhado para o tabuleiro (peças capturadas, promoção). */
export interface DamasDetailedMove extends DamasMove {
  captures: string[];
  promotes: boolean;
}

/**
 * "20 lances seguidos só com damas e sem captura" (docs §3.2). Contamos 20 lances de CADA jogador
 * (40 meios-lances), leitura mais comum da regra da CBD.
 */
export const KING_ONLY_DRAW_PLIES = 40;
export const MAX_PATH = 13; // no máximo 12 capturas num lance

const sideOf = (seat: Seat): Side => (seat === 0 ? 1 : -1);
const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);
const keyOf = (board: string, turn: Seat) => `${board}${turn}`;

function toDetailed(m: RawMove): DamasDetailedMove {
  return { path: m.path.map(sqName), captures: m.captures.map(sqName), promotes: m.promotes };
}

export function detailedMoves(state: DamasState): DamasDetailedMove[] {
  if (state.result) return [];
  return generateMoves(boardFromString(state.board), sideOf(state.turn)).map(toDetailed);
}

function evaluateResult(
  board: RawBoard,
  turn: Seat,
  positions: string[],
  kingOnlyPlies: number,
): GameResult | null {
  const moves = generateMoves(board, sideOf(turn));
  if (moves.length === 0) {
    const hasPieces = board.some((v) => v * sideOf(turn) > 0);
    return { winner: other(turn), reason: hasPieces ? "no-moves" : "no-pieces" };
  }
  const key = positions[positions.length - 1];
  if (key && positions.filter((p) => p === key).length >= 3)
    return { winner: null, reason: "threefold-repetition" };
  if (kingOnlyPlies >= KING_ONLY_DRAW_PLIES) return { winner: null, reason: "kings-only-20" };
  return null;
}

export const engine: GameEngine<DamasState, DamasMove, DamasView> = {
  id: "damas",

  init(_seed, options) {
    // options.board permite começar de uma posição (testes/treino). O servidor não deve repassar isso do navegador.
    const custom = options?.["board"];
    const customTurn = options?.["turn"];
    let board = boardToString(initialBoard());
    if (custom !== undefined) {
      // só casas escuras podem ter peças; peça comum não pode estar na fileira de promoção
      const ok =
        typeof custom === "string" &&
        /^[.wWbB]{64}$/.test(custom) &&
        [...custom].every((ch, i) => {
          if (ch === ".") return true;
          if (!isDark(i)) return false;
          if (ch === "w" && i >> 3 === 7) return false;
          if (ch === "b" && i >> 3 === 0) return false;
          return true;
        });
      if (!ok) throw new Error("invalid-board");
      board = custom;
    }
    const turn: Seat = customTurn === 1 ? 1 : 0;
    const positions = [keyOf(board, turn)];
    return {
      v: 1,
      board,
      turn,
      history: [],
      positions,
      kingOnlyPlies: 0,
      result: evaluateResult(boardFromString(board), turn, positions, 0),
      drawOffer: null,
    };
  },

  turn(state) {
    return state.result ? null : state.turn;
  },

  legalMoves(state, seat) {
    if (state.result || state.turn !== seat) return [];
    return detailedMoves(state).map((m) => ({ path: m.path }));
  },

  applyMove(state, seat, move) {
    if (state.result) throw new IllegalMoveError("game-over");
    if (state.turn !== seat) throw new IllegalMoveError("not-your-turn");
    const clean = engine.parseMove(move);
    const raw = boardFromString(state.board);
    const wanted = clean.path.join(",");
    const legal = generateMoves(raw, sideOf(seat));
    const found = legal.find((m) => m.path.map(sqName).join(",") === wanted);
    if (!found) {
      if (legal.some((m) => m.captures.length > 0)) throw new IllegalMoveError("capture-required");
      throw new IllegalMoveError("illegal-move");
    }
    const fromIdx = found.path[0]!;
    const wasKing = Math.abs(raw[fromIdx]!) === 2;
    const nb = applyRaw(raw, found);
    const board = boardToString(nb);
    const turn = other(seat);
    const irreversible = !wasKing || found.captures.length > 0;
    const key = keyOf(board, turn);
    const positions = irreversible ? [key] : [...state.positions, key];
    const kingOnlyPlies = irreversible ? 0 : state.kingOnlyPlies + 1;
    const entry: DamasHistoryEntry = {
      seat,
      path: found.path.map(sqName),
      captures: found.captures.map(sqName),
      promoted: found.promotes,
      king: wasKing,
    };
    return {
      v: 1,
      board,
      turn,
      history: [...state.history, entry],
      positions,
      kingOnlyPlies,
      result: evaluateResult(nb, turn, positions, kingOnlyPlies),
      drawOffer: state.drawOffer === seat ? seat : null,
    };
  },

  forfeit(state, seat, reason) {
    if (state.result) return state;
    return { ...state, drawOffer: null, result: { winner: other(seat), reason } };
  },

  result(state) {
    return state.result;
  },

  view(state) {
    return {
      v: 1,
      board: state.board,
      turn: state.turn,
      history: state.history.map((h) => ({ ...h, path: [...h.path], captures: [...h.captures] })),
      positions: [...state.positions],
      kingOnlyPlies: state.kingOnlyPlies,
      result: state.result ? { ...state.result } : null,
      drawOffer: state.drawOffer,
    };
  },

  parseMove(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw new IllegalMoveError("bad-format");
    const path = (raw as Record<string, unknown>)["path"];
    if (!Array.isArray(path) || path.length < 2 || path.length > MAX_PATH)
      throw new IllegalMoveError("bad-path");
    const out: string[] = [];
    for (const sq of path) {
      if (typeof sq !== "string") throw new IllegalMoveError("bad-square");
      const idx = sqIndex(sq);
      if (idx < 0 || !isDark(idx)) throw new IllegalMoveError("bad-square");
      out.push(sq);
    }
    return { path: out };
  },
};

// ---------- Oferta de empate (acordo, fora do contrato comum) ----------

export function offerDraw(state: DamasState, seat: Seat): DamasState {
  if (state.result) throw new IllegalMoveError("game-over");
  if (state.drawOffer === other(seat)) return acceptDraw(state, seat);
  return { ...state, drawOffer: seat };
}

export function acceptDraw(state: DamasState, seat: Seat): DamasState {
  if (state.result) throw new IllegalMoveError("game-over");
  if (state.drawOffer !== other(seat)) throw new IllegalMoveError("no-draw-offer");
  return { ...state, drawOffer: null, result: { winner: null, reason: "agreement" } };
}

export function declineDraw(state: DamasState, seat: Seat): DamasState {
  if (state.drawOffer !== other(seat)) return state;
  return { ...state, drawOffer: null };
}

// ---------- Utilidades para o tabuleiro ----------

export interface DamasPiece {
  square: string;
  color: "w" | "b";
  king: boolean;
}

export function piecesOf(board: string): DamasPiece[] {
  const out: DamasPiece[] = [];
  for (let i = 0; i < 64; i++) {
    const ch = board[i];
    if (!ch || ch === ".") continue;
    out.push({
      square: sqName(i),
      color: ch.toLowerCase() === "w" ? "w" : "b",
      king: ch === "W" || ch === "B",
    });
  }
  return out;
}

export function countPieces(board: string) {
  let w = 0,
    W = 0,
    b = 0,
    B = 0;
  for (const ch of board) {
    if (ch === "w") w++;
    else if (ch === "W") W++;
    else if (ch === "b") b++;
    else if (ch === "B") B++;
  }
  return { white: { men: w, kings: W }, black: { men: b, kings: B } };
}
