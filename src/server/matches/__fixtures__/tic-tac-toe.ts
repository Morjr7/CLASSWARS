// Motor FALSO para testes do juiz: jogo da velha com um "segredo" por assento (informação escondida).
import { IllegalMoveError, type GameEngine, type GameResult, type Seat } from "@/games/types";
import { createRng } from "@/games/rng";

export interface TttState {
  board: (Seat | null)[];
  next: Seat;
  secrets: [string, string];
  forfeited: { seat: Seat; reason: string } | null;
}
export interface TttMove { cell: number }
export interface TttView { board: (Seat | null)[]; next: Seat; mySecret: string; opponentSecret: null }

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function result(s: TttState): GameResult | null {
  if (s.forfeited) return { winner: s.forfeited.seat === 0 ? 1 : 0, reason: s.forfeited.reason };
  for (const [a, b, c] of LINES) {
    const v = s.board[a!];
    if (v !== null && v !== undefined && v === s.board[b!] && v === s.board[c!]) return { winner: v, reason: "line" };
  }
  if (s.board.every((c) => c !== null)) return { winner: null, reason: "full" };
  return null;
}

export const tttEngine: GameEngine<TttState, TttMove, TttView> = {
  id: "damas",
  init(seed) {
    const rng = createRng(seed);
    return { board: Array(9).fill(null), next: 0, secrets: [`s0-${rng.int(1e6)}`, `s1-${rng.int(1e6)}`], forfeited: null };
  },
  turn: (s) => (result(s) ? null : s.next),
  legalMoves: (s, seat) => (seat !== s.next || result(s) ? [] : s.board.flatMap((c, i) => (c === null ? [{ cell: i }] : []))),
  applyMove(s, seat, m) {
    if (result(s)) throw new IllegalMoveError("over");
    if (seat !== s.next) throw new IllegalMoveError("not_your_turn");
    if (s.board[m.cell] !== null) throw new IllegalMoveError("occupied");
    const board = s.board.slice();
    board[m.cell] = seat;
    return { ...s, board, next: seat === 0 ? 1 : 0 };
  },
  forfeit: (s, seat, reason) => ({ ...s, forfeited: { seat, reason } }),
  result,
  view: (s, seat) => ({ board: s.board, next: s.next, mySecret: s.secrets[seat], opponentSecret: null }),
  parseMove(raw) {
    const cell = (raw as { cell?: unknown })?.cell;
    if (typeof cell !== "number" || !Number.isInteger(cell) || cell < 0 || cell > 8) throw new IllegalMoveError("bad_move");
    return { cell };
  },
};
