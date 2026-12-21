// Parâmetros do servidor de partidas. Tudo que o dono pode querer ajustar fica aqui.
import type { GameId } from "@/games/types";

/** Relógio por jogo (docs/arquitetura-partidas.md §2.8). Replicado aqui para o servidor não importar tabuleiros (React). */
export type ServerClock =
  | { kind: "fischer"; initialMs: number; incrementMs: number }
  | { kind: "per-move"; moveMs: number; setupMs?: number };

export const CLOCKS: Record<GameId, ServerClock> = {
  xadrez: { kind: "fischer", initialMs: 5 * 60_000, incrementMs: 3_000 },
  damas: { kind: "fischer", initialMs: 5 * 60_000, incrementMs: 3_000 },
  domino: { kind: "per-move", moveMs: 30_000 },
  "batalha-naval": { kind: "per-move", moveMs: 20_000, setupMs: 90_000 },
  "truco-paulista": { kind: "per-move", moveMs: 30_000 },
  "truco-mineiro": { kind: "per-move", moveMs: 30_000 },
};

/** Sorte do jogo (0 = só habilidade). Espelha games.luck_factor; usado se o banco não responder. */
export const LUCK_FACTOR: Record<GameId, number> = {
  xadrez: 0,
  damas: 0,
  domino: 0.5,
  "batalha-naval": 0.3,
  "truco-paulista": 0.6,
  "truco-mineiro": 0.6,
};

/** Tolerância de rede: lance que chega até X ms depois do prazo ainda vale. */
export const DEADLINE_GRACE_MS = 1_500;
/** Reconexão (docs §2.8): 60 s; a partir da 3ª desconexão, 20 s. */
export const RECONNECT_MS = 60_000;
export const RECONNECT_MS_AFTER_LIMIT = 20_000;
export const DISCONNECTS_BEFORE_SHORT_WINDOW = 2;
/** O navegador manda sinal de vida neste intervalo enquanto a partida está aberta. */
export const HEARTBEAT_MS = 20_000;

export const MATCHMAKING = {
  /** Janela inicial de rating (± pontos). */
  baseWindow: 100,
  /** Quanto a janela abre a cada passo. */
  stepWindow: 50,
  /** A janela abre a cada 10 s (docs §2.6). */
  stepMs: 10_000,
  /** Depois disso, aceita qualquer rating. */
  maxWindow: 800,
  /** Quem não consulta a fila há mais que isso saiu (fechou a aba). */
  staleMs: 15_000,
  /** Entrada mais velha que isso é removida. */
  expireMs: 10 * 60_000,
} as const;

export const CHALLENGE = {
  alphabet: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  length: 8,
  ttlMs: 24 * 60 * 60_000,
  maxPerDay: 20,
  /** Desafio por link só entre a mesma faixa etária (mesma regra das amizades). */
  sameAgeBracketOnly: true,
} as const;

/** Contra "farm" com contas combinadas: depois de N partidas no dia contra o mesmo adversário, não vale rating nem pontos. */
export const SAME_OPPONENT_DAILY_LIMIT = 3;

/** Limite simples de taxa por usuário (por instância do servidor). */
export const RATE_LIMIT = { burst: 8, perSecond: 4 } as const;

/** Fuso usado para "mesmo dia" (Brasil sem horário de verão desde 2019). */
export const DAY_OFFSET_MS = -3 * 60 * 60_000;
