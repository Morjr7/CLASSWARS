import type { GameDefinition } from "../types";
import { engine } from "./engine";
import type { NavalMove, NavalState, NavalView } from "./engine";
import { bot } from "./bot";
import { Board } from "./Board";

export const batalhaNaval: GameDefinition<NavalState, NavalMove, NavalView> = {
  id: "batalha-naval",
  engine,
  bot,
  Board,
  clock: { kind: "per-move", moveMs: 20_000, setupMs: 90_000 },
};
