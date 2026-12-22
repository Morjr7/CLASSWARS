// Web Worker do bot das damas: roda a busca fora da thread da tela.
import { searchBestMove } from "./search";
import type { BotLevel } from "../types";
import type { Side } from "./rules";
import type { SearchStyle } from "./search";

interface Req {
  id: number;
  board: string;
  side: Side;
  level: BotLevel;
  seed: string;
  style?: SearchStyle;
}

self.onmessage = (ev: MessageEvent<Req>) => {
  const { id, board, side, level, seed, style } = ev.data;
  const m = searchBestMove(board, side, level, seed, style);
  (self as unknown as Worker).postMessage({ id, path: m ? m.path : null });
};
