import type { BotLevel, GameResult, Seat } from "@/games/types";
import type { ClockConfig } from "@/games/clock";

/** Quem está sentado em cada lado da mesa (índice = assento). */
export interface PlayerInfo {
  id: string;
  publicName: string;
  avatarId: string | null;
  schoolId?: string | null;
  schoolName: string | null;
  rating: number | null;
  /** true para o computador */
  bot?: boolean;
  botLevel?: BotLevel;
}

export type MatchMode = "ranked" | "friend" | "bot";

export type MatchStatus = "loading" | "waiting" | "active" | "finished" | "error";

/** Leitura do relógio num instante. `null` = sem relógio para aquele lado agora. */
export interface ClockReading {
  ms: [number | null, number | null];
  running: Seat[];
}

/**
 * Fonte de estado de uma partida. A tela de partida não sabe se o jogo roda no navegador
 * (contra o computador) ou no servidor (online): as duas fontes entregam esta mesma forma.
 */
export interface MatchSource {
  status: MatchStatus;
  /** Meu assento */
  seat: Seat;
  view: unknown;
  lastMove: unknown;
  /** De quem é a vez (null em fases simultâneas, no fim ou se não dá para saber) */
  turn: Seat | null;
  /** Quem precisa agir agora (os dois em fases simultâneas) */
  active: Seat[];
  players: [PlayerInfo, PlayerInfo] | null;
  clockConfig: ClockConfig;
  readClock(now: number): ClockReading;
  result: GameResult | null;
  /** Variação de rating (null = não vale ranking / ainda calculando) */
  ratingDelta: number | null;
  opponentConnected: boolean;
  /** O computador está "pensando" */
  thinking: boolean;
  /** Jogada enviada esperando o servidor */
  pending: boolean;
  /** Código da última jogada recusada (para avisar e tremer o tabuleiro) */
  moveError: string | null;
  /** Muda a cada jogada recusada (para reanimar o aviso mesmo com o mesmo código) */
  moveErrorAt: number;
  error: string | null;
  /** Sorteio verificável (online): impressão digital desde o início, semente revelada no fim. */
  fairness?: { hash: string | null; seed: string | null } | null;
  sendMove(move: unknown): void;
  resign(): void;
  /** Começar a valer (depois da contagem 3-2-1). Só no modo local. */
  begin?(): void;
  rematch?(): void | Promise<void>;
  /** Pedir vitória quando o tempo / a reconexão do adversário acabou (online). */
  claimTimeout?(): void;
}
