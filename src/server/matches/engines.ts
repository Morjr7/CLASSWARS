// Carrega o motor de cada jogo sob demanda, SÓ o engine.ts (nada de React no servidor).
// import.meta.glob: um jogo que ainda não existe não quebra o build — vira "game_unavailable".
import type { GameEngine, GameId } from "@/games/types";
import { MatchError } from "./errors";

export type AnyEngine = GameEngine<unknown, unknown, unknown>;

const loaders = import.meta.glob<{ engine: AnyEngine }>("../../games/*/engine.ts");
const overrides = new Map<string, AnyEngine>();

export async function loadEngine(gameId: GameId): Promise<AnyEngine> {
  const override = overrides.get(gameId);
  if (override) return override;
  const loader = loaders[`../../games/${gameId}/engine.ts`];
  if (!loader) throw new MatchError("game_unavailable", gameId);
  const mod = await loader();
  if (!mod.engine || mod.engine.id !== gameId) throw new MatchError("game_unavailable", gameId);
  return mod.engine;
}

/** Só para testes: troca o motor de um jogo por um motor falso. */
export function setEngineForTests(gameId: GameId, engine: AnyEngine | null): void {
  if (engine) overrides.set(gameId, engine);
  else overrides.delete(gameId);
}
