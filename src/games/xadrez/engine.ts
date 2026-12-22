// Motor do xadrez (docs/arquitetura-partidas.md §3.1).
// TypeScript puro: roda no navegador e no servidor (Cloudflare Worker). Sem React, sem Math.random, sem Date.now.
// As regras de movimento vêm do chess.js (licença BSD-2). Repetição, 50 lances, desistência e tempo
// esgotado são controlados aqui para que o estado continue 100% serializável em JSON.
import { Chess, validateFen, type Move as ChessJsMove } from "chess.js";
import { IllegalMoveError, type GameEngine, type GameResult, type Seat } from "../types";

export type ChessColor = "w" | "b";
export type PromotionPiece = "q" | "r" | "b" | "n";
export type ChessPieceType = "p" | "n" | "b" | "r" | "q" | "k";

/** Jogada que viaja pela rede. */
export interface ChessMove {
  from: string;
  to: string;
  promotion?: PromotionPiece;
}

export interface ChessHistoryEntry {
  from: string;
  to: string;
  promotion?: PromotionPiece;
  san: string;
  piece: ChessPieceType;
  captured?: ChessPieceType;
  /** cor de quem jogou */
  color: ChessColor;
  castle?: "k" | "q";
  enPassant?: boolean;
  check?: boolean;
  /** FEN depois do lance (para replay e para o tabuleiro animar) */
  fen: string;
}

export interface ChessState {
  v: 1;
  startFen: string;
  fen: string;
  history: ChessHistoryEntry[];
  /** Chaves de posição desde o último lance irreversível (para a tripla repetição). */
  positions: string[];
  result: GameResult | null;
  /** Assento que ofereceu empate e aguarda resposta (vale até o adversário jogar). */
  drawOffer: Seat | null;
}

/** Não há informação escondida no xadrez: a visão é o próprio estado. */
export type ChessView = ChessState;

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const SQUARE_RE = /^[a-h][1-8]$/;
const PROMOTIONS: readonly PromotionPiece[] = ["q", "r", "b", "n"];

export const seatColor = (seat: Seat): ChessColor => (seat === 0 ? "w" : "b");
export const colorSeat = (color: ChessColor): Seat => (color === "w" ? 0 : 1);
const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);

/** Chave de repetição: peças + vez + roque + en passant (o chess.js só escreve o en passant quando ele é possível). */
export function positionKey(fen: string): string {
  return fen.split(" ").slice(0, 4).join(" ");
}

function load(fen: string): Chess {
  return new Chess(fen);
}

function toChessMove(m: ChessJsMove): ChessMove {
  return m.promotion
    ? { from: m.from, to: m.to, promotion: m.promotion as PromotionPiece }
    : { from: m.from, to: m.to };
}

/** Pode esse lado, em tese, dar xeque-mate (alguma sequência de lances legais)? Usado no tempo esgotado. */
export function canEverMate(fen: string, color: ChessColor): boolean {
  const chess = load(fen);
  const mine: { type: ChessPieceType; dark: boolean }[] = [];
  const theirs: { type: ChessPieceType; dark: boolean }[] = [];
  const board = chess.board();
  board.forEach((row, r) =>
    row.forEach((cell, f) => {
      if (!cell || cell.type === "k") return;
      const entry = { type: cell.type as ChessPieceType, dark: (r + f) % 2 === 1 };
      (cell.color === color ? mine : theirs).push(entry);
    }),
  );
  if (mine.length === 0) return false;
  if (mine.some((p) => p.type === "p" || p.type === "r" || p.type === "q")) return true;
  const knights = mine.filter((p) => p.type === "n");
  const bishops = mine.filter((p) => p.type === "b");
  if (knights.length > 0 && bishops.length > 0) return true;
  if (knights.length >= 2) return true;
  if (knights.length === 1) {
    // Um cavalo só dá mate se o adversário tiver alguma peça (fora rei e damas) que tape a fuga do rei.
    return theirs.some((p) => p.type !== "q");
  }
  // Só bispos
  const colors = new Set(bishops.map((b) => b.dark));
  if (colors.size > 1) return true;
  const myDark = bishops[0]?.dark;
  return theirs.some(
    (p) => p.type === "n" || p.type === "p" || (p.type === "b" && p.dark !== myDark),
  );
}

function resultAfterMove(chess: Chess, positions: string[]): GameResult | null {
  if (chess.isCheckmate()) {
    // quem está em xeque-mate é o lado da vez; venceu o outro
    return { winner: chess.turn() === "w" ? 1 : 0, reason: "checkmate" };
  }
  if (chess.isStalemate()) return { winner: null, reason: "stalemate" };
  if (chess.isInsufficientMaterial()) return { winner: null, reason: "insufficient-material" };
  const key = positionKey(chess.fen());
  if (positions.filter((p) => p === key).length >= 3)
    return { winner: null, reason: "threefold-repetition" };
  if (chess.isDrawByFiftyMoves()) return { winner: null, reason: "fifty-moves" };
  return null;
}

interface InternalMove {
  from: number;
  to: number;
  promotion?: string;
}
type WithInternal = { _moves?: (opts: { legal: boolean }) => InternalMove[] };
const sq0x88 = (i: number) => `${"abcdefgh"[i & 15]}${8 - (i >> 4)}`;

/**
 * Lances legais rápidos. `moves({ verbose: true })` do chess.js calcula a FEN de antes/depois de cada lance
 * (~2 ms por posição); o gerador interno faz o mesmo trabalho em ~0,05 ms. Se a versão do chess.js mudar
 * e o gerador interno sumir, cai no caminho público (o teste "fastMoves" compara os dois).
 */
export function fastMoves(chess: Chess): ChessMove[] {
  const gen = (chess as unknown as WithInternal)._moves;
  if (typeof gen === "function") {
    try {
      return gen
        .call(chess, { legal: true })
        .map((m) =>
          m.promotion
            ? { from: sq0x88(m.from), to: sq0x88(m.to), promotion: m.promotion as PromotionPiece }
            : { from: sq0x88(m.from), to: sq0x88(m.to) },
        );
    } catch {
      // segue para o caminho público
    }
  }
  return chess.moves({ verbose: true }).map(toChessMove);
}

function legalFromFen(fen: string): ChessJsMove[] {
  return load(fen).moves({ verbose: true });
}

export const engine: GameEngine<ChessState, ChessMove, ChessView> = {
  id: "xadrez",

  init(_seed, options) {
    const custom = options?.["fen"];
    let startFen = START_FEN;
    if (custom !== undefined) {
      if (typeof custom !== "string" || custom.length > 100 || !validateFen(custom).ok)
        throw new Error("invalid-fen");
      startFen = custom;
    }
    const chess = load(startFen);
    const fen = chess.fen();
    const positions = [positionKey(fen)];
    return {
      v: 1,
      startFen: fen,
      fen,
      history: [],
      positions,
      result: resultAfterMove(chess, positions),
      drawOffer: null,
    };
  },

  turn(state) {
    if (state.result) return null;
    return colorSeat(state.fen.split(" ")[1] === "b" ? "b" : "w");
  },

  legalMoves(state, seat) {
    if (state.result || engine.turn(state) !== seat) return [];
    return fastMoves(load(state.fen));
  },

  applyMove(state, seat, move) {
    if (state.result) throw new IllegalMoveError("game-over");
    if (engine.turn(state) !== seat) throw new IllegalMoveError("not-your-turn");
    const clean = engine.parseMove(move);
    const chess = load(state.fen);
    const candidates = fastMoves(chess).filter((m) => m.from === clean.from && m.to === clean.to);
    if (candidates.length === 0) throw new IllegalMoveError("illegal-move");
    const isPromotion = candidates.some((m) => m.promotion);
    if (isPromotion && !clean.promotion) throw new IllegalMoveError("promotion-required");
    if (!isPromotion && clean.promotion) throw new IllegalMoveError("unexpected-promotion");
    const chosen = candidates.find((m) => (m.promotion ?? undefined) === clean.promotion);
    if (!chosen) throw new IllegalMoveError("illegal-move");
    const played = chess.move({
      from: chosen.from,
      to: chosen.to,
      ...(chosen.promotion ? { promotion: chosen.promotion } : {}),
    });
    const fen = chess.fen();
    const halfmove = Number(fen.split(" ")[4] ?? "0");
    const key = positionKey(fen);
    // lance irreversível (peão ou captura) zera o histórico de repetição
    const positions = halfmove === 0 ? [key] : [...state.positions, key];
    const entry: ChessHistoryEntry = {
      from: played.from,
      to: played.to,
      san: played.san,
      piece: played.piece as ChessPieceType,
      color: played.color as ChessColor,
      fen,
    };
    if (played.promotion) entry.promotion = played.promotion as PromotionPiece;
    if (played.captured) entry.captured = played.captured as ChessPieceType;
    if (played.isKingsideCastle()) entry.castle = "k";
    if (played.isQueensideCastle()) entry.castle = "q";
    if (played.isEnPassant()) entry.enPassant = true;
    if (chess.inCheck()) entry.check = true;
    return {
      v: 1,
      startFen: state.startFen,
      fen,
      history: [...state.history, entry],
      positions,
      result: resultAfterMove(chess, positions),
      // a oferta de empate vale até o adversário jogar; quem ofereceu e joga mantém a oferta
      drawOffer: state.drawOffer === seat ? seat : null,
    };
  },

  forfeit(state, seat, reason) {
    if (state.result) return state;
    const winner = other(seat);
    if (reason === "timeout" && !canEverMate(state.fen, seatColor(winner))) {
      return {
        ...state,
        drawOffer: null,
        result: { winner: null, reason: "timeout-vs-insufficient-material" },
      };
    }
    return { ...state, drawOffer: null, result: { winner, reason } };
  },

  result(state) {
    return state.result;
  },

  view(state) {
    // Sem informação escondida. Devolve uma cópia para ninguém alterar o estado oficial por referência.
    return {
      v: 1,
      startFen: state.startFen,
      fen: state.fen,
      history: state.history.map((h) => ({ ...h })),
      positions: [...state.positions],
      result: state.result ? { ...state.result } : null,
      drawOffer: state.drawOffer,
    };
  },

  parseMove(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw new IllegalMoveError("bad-format");
    const r = raw as Record<string, unknown>;
    const from = r["from"];
    const to = r["to"];
    const promotion = r["promotion"];
    if (typeof from !== "string" || !SQUARE_RE.test(from)) throw new IllegalMoveError("bad-from");
    if (typeof to !== "string" || !SQUARE_RE.test(to)) throw new IllegalMoveError("bad-to");
    if (promotion === undefined || promotion === null) return { from, to };
    if (typeof promotion !== "string" || !PROMOTIONS.includes(promotion as PromotionPiece)) {
      throw new IllegalMoveError("bad-promotion");
    }
    return { from, to, promotion: promotion as PromotionPiece };
  },
};

// ---------- Oferta de empate (fora do contrato comum; o servidor chama quando o aluno clica) ----------

/** `seat` oferece empate. Só vale na partida em andamento. */
export function offerDraw(state: ChessState, seat: Seat): ChessState {
  if (state.result) throw new IllegalMoveError("game-over");
  if (state.drawOffer === other(seat)) return acceptDraw(state, seat);
  return { ...state, drawOffer: seat };
}

/** `seat` aceita a oferta do adversário. */
export function acceptDraw(state: ChessState, seat: Seat): ChessState {
  if (state.result) throw new IllegalMoveError("game-over");
  if (state.drawOffer !== other(seat)) throw new IllegalMoveError("no-draw-offer");
  return { ...state, drawOffer: null, result: { winner: null, reason: "agreement" } };
}

/** `seat` recusa a oferta do adversário. */
export function declineDraw(state: ChessState, seat: Seat): ChessState {
  if (state.drawOffer !== other(seat)) return state;
  return { ...state, drawOffer: null };
}

// ---------- Utilidades para o tabuleiro e o bot (puras) ----------

export interface VerboseMove extends ChessMove {
  san: string;
  piece: ChessPieceType;
  captured?: ChessPieceType;
  flags: string;
}

/** Lances legais com detalhes (SAN, peça, captura). Lista vazia se a partida acabou. */
export function verboseMoves(fen: string): VerboseMove[] {
  return legalFromFen(fen).map((m) => {
    const out: VerboseMove = {
      from: m.from,
      to: m.to,
      san: m.san,
      piece: m.piece as ChessPieceType,
      flags: m.flags,
    };
    if (m.promotion) out.promotion = m.promotion as PromotionPiece;
    if (m.captured) out.captured = m.captured as ChessPieceType;
    return out;
  });
}

export interface BoardPiece {
  square: string;
  type: ChessPieceType;
  color: ChessColor;
}

export function piecesFromFen(fen: string): BoardPiece[] {
  const [placement = ""] = fen.split(" ");
  const out: BoardPiece[] = [];
  placement.split("/").forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        f += Number(ch);
        continue;
      }
      const lower = ch.toLowerCase() as ChessPieceType;
      out.push({
        square: `${"abcdefgh"[f]}${8 - r}`,
        type: lower,
        color: ch === lower ? "b" : "w",
      });
      f++;
    }
  });
  return out;
}

export function isInCheck(fen: string): boolean {
  return load(fen).inCheck();
}

export const PIECE_VALUE: Record<ChessPieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Peças capturadas por cada cor e saldo de material (positivo = brancas na frente). */
export function materialSummary(fen: string): {
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
  balance: number;
} {
  const start: Record<ChessPieceType, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const count = { w: { ...start }, b: { ...start } };
  const now = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };
  for (const p of piecesFromFen(fen)) now[p.color][p.type]++;
  const order: ChessPieceType[] = ["q", "r", "b", "n", "p"];
  const missing = (c: ChessColor) => {
    const list: ChessPieceType[] = [];
    // Promoções podem deixar "mais" peças do que no início; nesse caso desconta dos peões.
    let extraPromoted = 0;
    for (const t of ["q", "r", "b", "n"] as const)
      extraPromoted += Math.max(0, now[c][t] - count[c][t]);
    for (const t of order) {
      let miss = Math.max(0, count[c][t] - now[c][t]);
      if (t === "p") miss = Math.max(0, miss - extraPromoted);
      for (let i = 0; i < miss; i++) list.push(t);
    }
    return list;
  };
  let balance = 0;
  for (const c of ["w", "b"] as const) {
    for (const t of order) balance += (c === "w" ? 1 : -1) * now[c][t] * PIECE_VALUE[t];
  }
  return { capturedByWhite: missing("b"), capturedByBlack: missing("w"), balance };
}
