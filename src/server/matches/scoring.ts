// Pontos de ranking (matches.points_p1/p2, somados por get_ranking) e XP por partida.
// DECISÃO PROVISÓRIA (o dono ainda não definiu valores): fácil de ajustar aqui.
import type { Seat } from "@/games/types";

export type MatchMode = "ranked" | "friend" | "bot";
export type BotLevel = "facil" | "medio" | "dificil";
export type Outcome = "win" | "draw" | "loss";

export function outcomeFor(seat: Seat, winner: Seat | null): Outcome {
  return winner === null ? "draw" : winner === seat ? "win" : "loss";
}

/** Pontos de ranking. Ranqueada: 3/1/0 (+1 se vencer alguém 100+ acima). Amistosa: 1 por vitória. Computador: menos (CONTEXTO §3.5). */
export function rankingPoints(args: {
  mode: MatchMode;
  outcome: Outcome;
  myRating?: number | null;
  oppRating?: number | null;
  botLevel?: BotLevel | null;
  /** passou do limite diário contra o mesmo adversário / do limite contra o computador */
  capped: boolean;
}): number {
  if (args.capped) return 0;
  const { mode, outcome } = args;
  if (mode === "bot") {
    if (outcome !== "win") return 0;
    return args.botLevel === "dificil" ? 2 : args.botLevel === "medio" ? 1 : 0;
  }
  if (mode === "friend") return outcome === "win" ? 1 : 0;
  if (outcome === "draw") return 1;
  if (outcome === "loss") return 0;
  const upset = args.myRating != null && args.oppRating != null && args.oppRating - args.myRating >= 100;
  return upset ? 4 : 3;
}

/** XP (sugestão do coordenador): vitória 30, empate 15, derrota 10; computador 5 (máx. 50/dia). */
export const XP = { win: 30, draw: 15, loss: 10, bot: 5, botDailyCap: 50, capped: 2 } as const;

export function matchXp(mode: MatchMode, outcome: Outcome, opts: { capped: boolean; botXpToday?: number }): number {
  if (mode === "bot") {
    const left = XP.botDailyCap - (opts.botXpToday ?? 0);
    return Math.max(0, Math.min(XP.bot, left));
  }
  if (opts.capped) return XP.capped;
  return XP[outcome];
}

/** matches.result (check do banco): 'p1' | 'p2' | 'draw' | 'abandon_p1' | 'abandon_p2'. Seat 0 = p1. */
export function matchResultCode(winner: Seat | null, reason: string): "p1" | "p2" | "draw" | "abandon_p1" | "abandon_p2" {
  if (winner === null) return "draw";
  if (reason === "disconnect") return winner === 0 ? "abandon_p2" : "abandon_p1";
  return winner === 0 ? "p1" : "p2";
}
