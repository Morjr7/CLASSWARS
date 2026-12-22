import type { GameDefinition } from "../types";
import type { TrucoMove, TrucoState, TrucoView } from "../truco/core";
import { engine } from "./engine";
import { bot } from "./bot";
import { Board } from "./Board";

export const trucoMineiro: GameDefinition<TrucoState, TrucoMove, TrucoView> = {
  id: "truco-mineiro",
  engine,
  bot,
  Board,
  clock: { kind: "per-move", moveMs: 30_000 },
};
