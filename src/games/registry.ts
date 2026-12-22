// Registro dos 6 jogos com carregamento preguiçoso: o código de um jogo (motor, bot, tabuleiro)
// só é baixado quando alguém abre aquele jogo. Usa import.meta.glob para que um jogo que ainda
// não existe não quebre o build: ele simplesmente aparece como "em breve".
import type { GameDefinition, GameId } from "./types";
import { GAME_IDS } from "./types";

type GameModule = Record<string, unknown>;

// "!./_demo/**": o jogo de teste nunca entra em produção.
const modules = import.meta.glob<GameModule>(["./*/index.ts", "!./_demo/**"]);

/** Pasta e nome do export de cada jogo (combinado com os agentes de cada motor). */
export const GAME_MODULES: Record<GameId, { folder: string; exportName: string }> = {
  xadrez: { folder: "xadrez", exportName: "xadrez" },
  damas: { folder: "damas", exportName: "damas" },
  domino: { folder: "domino", exportName: "domino" },
  "batalha-naval": { folder: "batalha-naval", exportName: "batalhaNaval" },
  "truco-paulista": { folder: "truco-paulista", exportName: "trucoPaulista" },
  "truco-mineiro": { folder: "truco-mineiro", exportName: "trucoMineiro" },
};

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as string[]).includes(value);
}

/** true se o código do jogo existe neste build. */
export function hasGame(id: GameId): boolean {
  return `./${GAME_MODULES[id].folder}/index.ts` in modules;
}

const cache = new Map<GameId, Promise<GameDefinition | null>>();

function isDefinition(value: unknown): value is GameDefinition {
  const d = value as Partial<GameDefinition> | null;
  return !!d && typeof d === "object" && !!d.engine && !!d.bot && !!d.Board && !!d.clock;
}

/** Carrega a definição do jogo. Devolve null se o jogo ainda não estiver pronto. */
export function loadGame(id: GameId): Promise<GameDefinition | null> {
  const cached = cache.get(id);
  if (cached) return cached;
  const { folder, exportName } = GAME_MODULES[id];
  const loader = modules[`./${folder}/index.ts`];
  const promise = loader
    ? loader()
        .then((m) => {
          const def = m[exportName];
          return isDefinition(def) ? def : null;
        })
        .catch(() => {
          cache.delete(id);
          return null;
        })
    : Promise.resolve(null);
  cache.set(id, promise);
  return promise;
}

/** Baixa o jogo antes do clique (ao passar o mouse no cartão, por exemplo). */
export function preloadGame(id: GameId): void {
  void loadGame(id);
}
