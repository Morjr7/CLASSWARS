// Web Worker do bot das damas: roda a busca fora da thread da tela.
import { searchBestMove } from "./search";
import type { BotLevel } from "../types";
import type { Side } from "./rules";

interface Req {
  id: number;
  board: string;
  side: Side;
  level: BotLevel;
  seed: string;
}

self.onmessage = (ev: MessageEvent<Req>) => {
  const { id, board, side, level, seed } = ev.data;
  const m = searchBestMove(board, side, level, seed);
  (self as unknown as Worker).postMessage({ id, path: m ? m.path : null });
};
