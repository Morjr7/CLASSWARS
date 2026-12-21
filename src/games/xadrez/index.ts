import type { GameDefinition } from "../types";
import { Board } from "./Board";
import { bot } from "./bot";
import { engine, type ChessMove, type ChessState, type ChessView } from "./engine";

export const xadrez: GameDefinition<ChessState, ChessMove, ChessView> = {
  id: "xadrez",
  engine,
  bot,
  Board,
  clock: { kind: "fischer", initialMs: 5 * 60_000, incrementMs: 3_000 },
};
export default xadrez;
