// Jogo FALSO só para testar a estrutura de partida (jogo da velha). Não entra no registro de produção.
import {
  IllegalMoveError,
  type GameEngine,
  type GameId,
  type GameResult,
  type Seat,
} from "@/games/types";
import { createRng } from "@/games/rng";

export type Cell = Seat | null;
export interface DemoState {
  cells: Cell[];
  turn: Seat | null;
  winner: Seat | null;
  forfeit: { seat: Seat; reason: string } | null;
  moves: number;
}
export type DemoMove = { cell: number };
export interface DemoView {
  cells: Cell[];
  turn: Seat | null;
  line: number[] | null;
}

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function winningLine(cells: Cell[]): number[] | null {
  for (const l of LINES) {
    const [a, b, c] = l as [number, number, number];
    if (cells[a] !== null && cells[a] === cells[b] && cells[a] === cells[c]) return l;
  }
  return null;
}

export const engine: GameEngine<DemoState, DemoMove, DemoView> = {
  id: "demo" as unknown as GameId,
  init(seed) {
    // quem começa é sorteado pela semente (mostra que init é determinístico)
    const first = createRng(seed).int(2) as Seat;
    return { cells: Array(9).fill(null), turn: first, winner: null, forfeit: null, moves: 0 };
  },
  turn: (s) => s.turn,
  legalMoves(s, seat) {
    if (s.turn !== seat) return [];
    return s.cells.flatMap((c, i) => (c === null ? [{ cell: i }] : []));
  },
  applyMove(s, seat, move) {
    if (s.turn !== seat) throw new IllegalMoveError("not-your-turn");
    if (s.cells[move.cell] !== null || move.cell < 0 || move.cell > 8)
      throw new IllegalMoveError("occupied");
    const cells = s.cells.slice();
    cells[move.cell] = seat;
    const line = winningLine(cells);
    const full = cells.every((c) => c !== null);
    return {
      cells,
      moves: s.moves + 1,
      forfeit: null,
      winner: line ? seat : null,
      turn: line || full ? null : ((1 - seat) as Seat),
    };
  },
  forfeit(s, seat, reason) {
    return { ...s, turn: null, winner: (1 - seat) as Seat, forfeit: { seat, reason } };
  },
  result(s): GameResult | null {
    if (s.forfeit) return { winner: (1 - s.forfeit.seat) as Seat, reason: s.forfeit.reason };
    if (s.winner !== null) return { winner: s.winner, reason: "three-in-row" };
    if (s.turn === null) return { winner: null, reason: "board-full" };
    return null;
  },
  view: (s) => ({ cells: s.cells.slice(), turn: s.turn, line: winningLine(s.cells) }),
  parseMove(raw) {
    const cell = (raw as { cell?: unknown } | null)?.cell;
    if (typeof cell !== "number" || !Number.isInteger(cell) || cell < 0 || cell > 8)
      throw new IllegalMoveError("bad-move");
    return { cell };
  },
};
