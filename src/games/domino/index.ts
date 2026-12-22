import type { GameDefinition } from "../types";
import { engine } from "./engine";
import type { DominoMove, DominoState, DominoView } from "./engine";
import { bot } from "./bot";
import { Board } from "./Board";

export const domino: GameDefinition<DominoState, DominoMove, DominoView> = {
  id: "domino",
  engine,
  bot,
  Board,
  clock: { kind: "per-move", moveMs: 30_000 },
};
