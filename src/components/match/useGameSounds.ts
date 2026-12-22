import { useEffect, useRef } from "react";
import type { GameResult } from "@/games/types";
import { sfx } from "@/lib/sfx";
import { decideSounds } from "@/lib/sfx-game";

/**
 * Toca os sons da partida comparando a visão anterior com a nova.
 * Não precisa de nada dos tabuleiros. O resultado (vitória/derrota) já toca no ResultPanel,
 * então aqui só paramos de tocar sons de jogada quando a partida acaba.
 */
export function useGameSounds(gameId: string, view: unknown, seat: number, result?: GameResult | null) {
  const prev = useRef<unknown>(null);
  const started = useRef(false);
  useEffect(() => {
    const before = prev.current;
    prev.current = view;
    if (view == null) return;
    if (!started.current) {
      started.current = true;
      if (gameId === "domino") sfx.play("domino-shuffle");
      else if (gameId.startsWith("truco")) sfx.play("shuffle");
      return;
    }
    for (const cue of decideSounds(gameId, before, view, seat)) {
      sfx.play(cue.name, cue.delay ? { delay: cue.delay } : {});
      if (cue.name === "truco" || cue.name === "hit" || cue.name === "sink") sfx.buzz(cue.name === "truco" ? 50 : 35);
    }
  }, [gameId, view, seat, result]);
}
