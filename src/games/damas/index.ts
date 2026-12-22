import type { GameDefinition } from "../types";
import { Board } from "./Board";
import { bot } from "./bot";
import { engine, type DamasMove, type DamasState, type DamasView } from "./engine";

export const damas: GameDefinition<DamasState, DamasMove, DamasView> = {
  id: "damas",
  engine,
  bot,
  Board,
  clock: { kind: "fischer", initialMs: 5 * 60_000, incrementMs: 3_000 },
};
export default damas;
