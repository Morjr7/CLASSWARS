import type { GameDefinition } from "@/games/types";
import { engine, type DemoMove, type DemoState, type DemoView } from "./engine";
import { bot } from "./bot";
import { Board } from "./Board";

/** Jogo da velha de teste. Fica FORA do registro de produção (src/games/registry.ts). */
export const demo: GameDefinition<DemoState, DemoMove, DemoView> = {
  id: engine.id,
  engine,
  bot,
  Board,
  clock: { kind: "per-move", moveMs: 15_000 },
};
