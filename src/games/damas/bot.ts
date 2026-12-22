// Bot das damas: alfa-beta (search.ts). No navegador roda num Web Worker; sem Worker (testes/SSR) roda direto.
import type { BotLevel, GameBot, Seat } from "../types";
import type { DamasMove, DamasView } from "./engine";
import { sqName, type Side } from "./rules";
import { searchBestMove } from "./search";

let worker: Worker | null = null;
let workerBroken = false;
let nextId = 1;
const pending = new Map<number, (path: number[] | null) => void>();

function getWorker(): Worker | null {
  if (workerBroken || typeof window === "undefined" || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./bot.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (ev: MessageEvent<{ id: number; path: number[] | null }>) => {
      const cb = pending.get(ev.data.id);
      pending.delete(ev.data.id);
      cb?.(ev.data.path);
    };
    worker.onerror = () => {
      workerBroken = true;
      worker?.terminate();
      worker = null;
      for (const cb of pending.values()) cb(null);
      pending.clear();
    };
    return worker;
  } catch {
    workerBroken = true;
    return null;
  }
}

function runInWorker(
  w: Worker,
  board: string,
  side: Side,
  level: BotLevel,
  seed: string,
): Promise<number[] | null> {
  return new Promise((resolve) => {
    const id = nextId++;
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve(null);
    }, 15_000);
    pending.set(id, (p) => {
      clearTimeout(timer);
      resolve(p);
    });
    w.postMessage({ id, board, side, level, seed });
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MIN_THINK_MS: Record<BotLevel, number> = { facil: 450, medio: 550, dificil: 300 };

export const bot: GameBot<DamasView, DamasMove> = {
  async chooseMove(view, seat: Seat, level, rngSeed) {
    if (view.result || view.turn !== seat) throw new Error("bot-not-its-turn");
    const side: Side = seat === 0 ? 1 : -1;
    const w = getWorker();
    let path: number[] | null = null;
    if (w) {
      const started = typeof performance !== "undefined" ? performance.now() : 0;
      path = await runInWorker(w, view.board, side, level, rngSeed);
      const elapsed = (typeof performance !== "undefined" ? performance.now() : 0) - started;
      if (elapsed < MIN_THINK_MS[level]) await wait(MIN_THINK_MS[level] - elapsed);
    }
    if (!path) {
      await wait(0); // deixa a tela respirar antes da busca síncrona
      path = searchBestMove(view.board, side, level, rngSeed)?.path ?? null;
    }
    if (!path) throw new Error("bot-no-moves");
    return { path: path.map(sqName) };
  },
};
