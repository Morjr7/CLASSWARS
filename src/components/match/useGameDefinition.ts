import { useEffect, useState } from "react";
import type { GameDefinition, GameId } from "@/games/types";
import { loadGame } from "@/games/registry";

export type GameLoad =
  | { status: "loading"; definition: null }
  | { status: "ready"; definition: GameDefinition }
  | { status: "missing"; definition: null };

/** Carrega (preguiçosamente) a definição do jogo. "missing" = jogo ainda não pronto. */
export function useGameDefinition(id: GameId | null): GameLoad {
  const [load, setLoad] = useState<GameLoad>({ status: "loading", definition: null });
  useEffect(() => {
    if (!id) {
      setLoad({ status: "missing", definition: null });
      return;
    }
    let alive = true;
    setLoad({ status: "loading", definition: null });
    void loadGame(id).then((definition) => {
      if (!alive) return;
      setLoad(
        definition ? { status: "ready", definition } : { status: "missing", definition: null },
      );
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return load;
}
