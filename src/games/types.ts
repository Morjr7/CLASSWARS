// Contrato comum dos 6 jogos do ClassWars (ver docs/arquitetura-partidas.md §2.1).
// Cada motor é TypeScript puro: sem React, sem banco, sem Math.random, sem Date.now.
// O mesmo motor roda no navegador (mostrar jogadas, bot) e no servidor (juiz).
import type { ComponentType } from "react";

export type GameId =
  | "xadrez"
  | "damas"
  | "domino"
  | "batalha-naval"
  | "truco-paulista"
  | "truco-mineiro";

export const GAME_IDS: GameId[] = [
  "xadrez",
  "damas",
  "domino",
  "batalha-naval",
  "truco-paulista",
  "truco-mineiro",
];

export type Seat = 0 | 1;

export interface GameResult {
  /** null = empate */
  winner: Seat | null;
  /** chave curta e estável, ex.: "checkmate", "timeout", "resign", "points", "fleet-sunk" */
  reason: string;
  score?: [number, number];
}

/** Erro lançado por applyMove quando a jogada é inválida. */
export class IllegalMoveError extends Error {
  constructor(public code: string) {
    super(code);
    this.name = "IllegalMoveError";
  }
}

export interface GameEngine<State, Move, View> {
  id: GameId;
  /** Estado inicial, 100% determinístico a partir da semente (use createRng de ./rng). */
  init(seed: string, options?: Record<string, unknown>): State;
  /** De quem é a vez. null quando a partida acabou. Em fases simultâneas (ex.: posicionar navios) devolve null e use pendingSeats. */
  turn(state: State): Seat | null;
  /** Assentos que ainda precisam agir (fases simultâneas). Opcional; padrão = [turn(state)]. */
  pendingSeats?(state: State): Seat[];
  legalMoves(state: State, seat: Seat): Move[];
  /** Puro: não altera `state`. Lança IllegalMoveError se a jogada for inválida. */
  applyMove(state: State, seat: Seat, move: Move): State;
  /** Regra de tempo esgotado / abandono para `seat`. */
  forfeit(state: State, seat: Seat, reason: "timeout" | "resign" | "disconnect"): State;
  result(state: State): GameResult | null;
  /** O que esse jogador pode ver. NUNCA inclui informação escondida do adversário. Deve ser serializável em JSON. */
  view(state: State, seat: Seat): View;
  /** Valida o formato de uma jogada vinda da rede (não confie no navegador). */
  parseMove(raw: unknown): Move;
}

export type BotLevel = "facil" | "medio" | "dificil";

export interface GameBot<View, Move> {
  /** O bot só recebe a VISÃO (não trapaceia). Pode ser assíncrono (ex.: Stockfish em Web Worker). */
  chooseMove(view: View, seat: Seat, level: BotLevel, rngSeed: string): Promise<Move>;
}

export interface BoardProps<View, Move> {
  view: View;
  seat: Seat;
  /** true quando é a vez deste jogador e ele pode agir */
  canAct: boolean;
  onMove: (move: Move) => void;
  /** Para animações de entrada da última jogada */
  lastMove?: Move | null;
}

export interface GameDefinition<State = any, Move = any, View = any> {
  id: GameId;
  engine: GameEngine<State, Move, View>;
  bot: GameBot<View, Move>;
  Board: ComponentType<BoardProps<View, Move>>;
  /** Relógio (docs §2.8) */
  clock:
    | { kind: "fischer"; initialMs: number; incrementMs: number }
    | { kind: "per-move"; moveMs: number; setupMs?: number };
}
