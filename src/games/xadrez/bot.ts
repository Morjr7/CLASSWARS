// Bot do xadrez. No navegador usa o Stockfish 19 "lite single-threaded" (WebAssembly, GPLv3) carregado de
// /engines/stockfish/ como arquivo separado (não entra no bundle). Se o Worker não existir ou falhar,
// usa um minimax raso com o chess.js. Só recebe a VISÃO (no xadrez ela é pública).
import { Chess } from "chess.js";
import { createRng, type Rng } from "../rng";
import type { BotLevel, GameBot, Seat } from "../types";
import { personaFromSeed, weightedIndex, type Persona } from "../persona";
import {
  engine,
  fastMoves,
  PIECE_VALUE,
  type ChessMove,
  type ChessPieceType,
  type ChessView,
} from "./engine";

export const STOCKFISH_URL = "/engines/stockfish/stockfish-19-lite-single.js";

interface LevelCfg {
  skill: number;
  movetime: number;
  depth: number;
  /** chance de jogar um lance aleatório (erro proposital) */
  blunder: number;
  /** chance de jogar a 2ª/3ª melhor linha */
  second: number;
  fallbackDepth: number;
}

const LEVELS: Record<BotLevel, LevelCfg> = {
  facil: {
    skill: 0,
    movetime: 60,
    depth: 2,
    blunder: 0.22,
    second: 0.35,
    fallbackDepth: 1,
  },
  medio: {
    skill: 5,
    movetime: 200,
    depth: 8,
    blunder: 0.04,
    second: 0.15,
    fallbackDepth: 2,
  },
  dificil: {
    skill: 14,
    movetime: 700,
    depth: 18,
    blunder: 0,
    second: 0,
    fallbackDepth: 3,
  },
};

// ---------------- Stockfish em Web Worker ----------------

class StockfishClient {
  private worker: Worker;
  private listeners = new Set<(line: string) => void>();
  ready: Promise<void>;

  constructor(url: string) {
    this.worker = new Worker(url);
    this.worker.onmessage = (ev: MessageEvent) => {
      const line = typeof ev.data === "string" ? ev.data : String(ev.data);
      for (const l of this.listeners) l(line);
    };
    this.ready = new Promise<void>((resolve, reject) => {
      this.worker.onerror = (e) => reject(e);
      this.waitFor((l) => l === "uciok", 10_000)
        .then(() => {
          this.send("setoption name MultiPV value 4");
          this.send("isready");
          return this.waitFor((l) => l === "readyok", 10_000);
        })
        .then(() => resolve(), reject);
      this.send("uci");
    });
  }

  send(cmd: string) {
    this.worker.postMessage(cmd);
  }

  waitFor(
    pred: (line: string) => boolean,
    timeoutMs: number,
    onLine?: (line: string) => void,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(fn);
        reject(new Error("stockfish-timeout"));
      }, timeoutMs);
      const fn = (line: string) => {
        onLine?.(line);
        if (pred(line)) {
          clearTimeout(timer);
          this.listeners.delete(fn);
          resolve(line);
        }
      };
      this.listeners.add(fn);
    });
  }

  terminate() {
    this.worker.terminate();
  }
}

let client: StockfishClient | null = null;
let broken = false;
let queue: Promise<unknown> = Promise.resolve();

function getClient(): StockfishClient | null {
  if (broken || typeof window === "undefined" || typeof Worker === "undefined") return null;
  if (!client) {
    try {
      client = new StockfishClient(STOCKFISH_URL);
    } catch {
      broken = true;
      return null;
    }
  }
  return client;
}

async function stockfishLines(fen: string, cfg: LevelCfg): Promise<string[]> {
  const sf = getClient();
  if (!sf) throw new Error("no-worker");
  await sf.ready;
  const lines = new Map<number, string>();
  sf.send("ucinewgame");
  sf.send(`setoption name Skill Level value ${cfg.skill}`);
  sf.send(`position fen ${fen}`);
  sf.send(`go movetime ${cfg.movetime} depth ${cfg.depth}`);
  const best = await sf.waitFor(
    (l) => l.startsWith("bestmove"),
    cfg.movetime + 8_000,
    (l) => {
      const m = / multipv (\d+) .* pv (\S+)/.exec(l);
      if (m) lines.set(Number(m[1]), m[2] as string);
    },
  );
  const bestMove = best.split(" ")[1] ?? "";
  const out = [
    bestMove,
    ...[2, 3, 4].map((k) => lines.get(k)).filter((x): x is string => !!x && x !== bestMove),
  ];
  return out.filter((u) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u));
}

// ---------------- Fallback: minimax raso com chess.js ----------------

const CENTER_BONUS = (sq: string) => {
  const f = sq.charCodeAt(0) - 97;
  const r = Number(sq[1]) - 1;
  const d = Math.abs(3.5 - f) + Math.abs(3.5 - r);
  return (7 - d) * 3;
};

function evalBoard(chess: Chess): number {
  // do ponto de vista de quem joga
  let s = 0;
  for (const row of chess.board()) {
    for (const p of row) {
      if (!p) continue;
      const v =
        PIECE_VALUE[p.type as ChessPieceType] * 100 + (p.type === "k" ? 0 : CENTER_BONUS(p.square));
      s += p.color === chess.turn() ? v : -v;
    }
  }
  return s;
}

function negamax(chess: Chess, depth: number, alpha: number, beta: number): number {
  if (chess.isCheckmate()) return -100000 - depth;
  if (chess.isDraw()) return 0;
  if (depth === 0) return evalBoard(chess);
  const moves = fastMoves(chess);
  let best = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const v = -negamax(chess, depth - 1, -beta, -alpha);
    chess.undo();
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

export function fallbackMove(fen: string, depth: number, rng: Rng, aggression = 0.5): ChessMove {
  const chess = new Chess(fen);
  const moves = rng.shuffle(fastMoves(chess));
  let best = moves[0]!;
  let bestVal = -Infinity;
  for (const m of moves) {
    chess.move(m);
    const cap = chess.history({ verbose: true }).at(-1)?.captured ? 1 : 0;
    const check = chess.inCheck() ? 1 : 0;
    const v =
      -negamax(chess, depth - 1, -Infinity, -bestVal) + (aggression - 0.5) * 30 * (cap + check);
    chess.undo();
    if (v > bestVal) {
      bestVal = v;
      best = m;
    }
  }
  return best;
}

const uciToMove = (u: string): ChessMove =>
  u.length === 5
    ? { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] as "q" }
    : { from: u.slice(0, 2), to: u.slice(2, 4) };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------- Aberturas (sorteio por nível/persona) ----------------
// Linhas comuns em UCI. O bot segue a linha enquanto a partida coincidir com ela.
const OPENINGS: { name: string; uci: string[]; levels: BotLevel[]; sharp?: boolean }[] = [
  { name: "Italiana", uci: ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5"], levels: ["facil", "medio", "dificil"] },
  { name: "Ruy López", uci: ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6"], levels: ["medio", "dificil"] },
  { name: "Siciliana", uci: ["e2e4", "c7c5", "g1f3", "d7d6", "d2d4", "c5d4"], levels: ["medio", "dificil"], sharp: true },
  { name: "Francesa", uci: ["e2e4", "e7e6", "d2d4", "d7d5", "b1c3", "g8f6"], levels: ["medio", "dificil"] },
  { name: "Caro-Kann", uci: ["e2e4", "c7c6", "d2d4", "d7d5", "b1c3", "d5e4"], levels: ["medio", "dificil"] },
  { name: "Gambito da Dama", uci: ["d2d4", "d7d5", "c2c4", "e7e6", "b1c3", "g8f6"], levels: ["medio", "dificil"] },
  { name: "Londres", uci: ["d2d4", "d7d5", "c1f4", "g8f6", "e2e3", "c7c5"], levels: ["facil", "medio", "dificil"] },
  { name: "Inglesa", uci: ["c2c4", "e7e5", "b1c3", "g8f6", "g2g3", "d7d5"], levels: ["dificil"] },
  { name: "Escocesa", uci: ["e2e4", "e7e5", "g1f3", "b8c6", "d2d4", "e5d4"], levels: ["facil", "medio"], sharp: true },
  { name: "Gambito do Rei", uci: ["e2e4", "e7e5", "f2f4", "e5f4", "g1f3", "d7d6"], levels: ["facil", "medio"], sharp: true },
  { name: "Escandinava", uci: ["e2e4", "d7d5", "e4d5", "d8d5", "b1c3", "d5a5"], levels: ["facil", "medio"] },
  { name: "Índia do Rei", uci: ["d2d4", "g8f6", "c2c4", "g7g6", "b1c3", "f8g7"], levels: ["dificil"], sharp: true },
  { name: "Peão do Rei simples", uci: ["e2e4", "e7e5", "b1c3", "g8f6", "f1c4", "b8c6"], levels: ["facil"] },
];

/** Próximo lance de livro (se a partida ainda segue alguma linha sorteada). */
export function bookMove(
  playedUci: string[],
  level: BotLevel,
  persona: Persona,
  rng: Rng,
): string | null {
  const ply = playedUci.length;
  const fits = OPENINGS.filter(
    (o) =>
      o.levels.includes(level) &&
      ply < o.uci.length &&
      playedUci.every((u, i) => o.uci[i] === u),
  );
  if (fits.length === 0) return null;
  // persona agressiva prefere linhas afiadas; a "imprevisível" às vezes sai do livro cedo
  if (ply >= 2 && rng.next() < persona.chaos * 0.25) return null;
  const w = fits.map((o) => (o.sharp ? 0.5 + persona.aggression : 0.5 + persona.caution));
  return fits[weightedIndex(w, rng)]!.uci[ply] ?? null;
}

export const bot: GameBot<ChessView, ChessMove> = {
  async chooseMove(view, seat: Seat, level, rngSeed) {
    const state = view;
    if (engine.turn(state) !== seat) throw new Error("bot-not-its-turn");
    const legal = engine.legalMoves(state, seat);
    if (legal.length === 0) throw new Error("bot-no-moves");
    const cfg = LEVELS[level];
    const persona = personaFromSeed(rngSeed);
    const rng = createRng(`${rngSeed}:${state.history.length}`);
    const isLegal = (m: ChessMove) =>
      legal.some(
        (l) => l.from === m.from && l.to === m.to && (l.promotion ?? "") === (m.promotion ?? ""),
      );
    let choice: ChessMove | null = null;
    const played = state.history.map((h) => `${h.from}${h.to}${h.promotion ?? ""}`);
    const book = state.startFen === new Chess().fen() ? bookMove(played, level, persona, rng) : null;
    if (book && isLegal(uciToMove(book))) choice = uciToMove(book);
    if (!choice && rng.next() < cfg.blunder * (0.6 + persona.chaos)) choice = legal[rng.int(legal.length)]!;
    if (!choice) {
      // Stockfish roda um lance por vez (fila) para não misturar respostas
      const job = queue.then(() => stockfishLines(state.fen, cfg));
      queue = job.catch(() => undefined);
      try {
        const lines = await job;
        // escolha ponderada entre as linhas do MultiPV (a 1ª é a mais provável)
        const second = Math.min(0.9, cfg.second * (0.5 + persona.chaos * 1.5));
        const pick =
          lines.length > 1 && rng.next() < second
            ? lines[1 + weightedIndex(lines.slice(1).map((_, k) => 1 / (k + 1)), rng)]
            : lines[0];
        if (pick) {
          const m = uciToMove(pick);
          if (isLegal(m)) choice = m;
        }
      } catch {
        if (client && !broken) {
          broken = true;
          client.terminate();
          client = null;
        }
      }
    }
    if (!choice) {
      await wait(0);
      choice = fallbackMove(state.fen, cfg.fallbackDepth, rng, persona.aggression);
    }
    // O "tempo de pensar" humano fica em persona.ts/useLocalMatch (não espera aqui).
    return choice;
  },
};
