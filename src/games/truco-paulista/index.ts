import type { GameDefinition } from "../types";
import type { TrucoMove, TrucoState, TrucoView } from "../truco/core";
import { engine } from "./engine";
import { bot } from "./bot";
import { Board } from "./Board";

export const trucoPaulista: GameDefinition<TrucoState, TrucoMove, TrucoView> = {
  id: "truco-paulista",
  engine,
  bot,
  Board,
  clock: { kind: "per-move", moveMs: 30_000 },
};
