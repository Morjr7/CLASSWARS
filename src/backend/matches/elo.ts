// Rating estilo Elo por jogo (docs/CONTEXTO.md §3.5). Lógica pura.
import type { Seat } from "@/games/types";

export interface RatingInput {
  rating: number;
  /** Partidas de classificação restantes (ratings.placement_games_left). */
  placementGamesLeft: number;
}

export const RATING_FLOOR = 100;

export function expectedScore(rating: number, opponent: number): number {
  return 1 / (1 + 10 ** ((opponent - rating) / 400));
}

/**
 * Fator K: 64 nas 10 partidas de classificação, 32 depois, 16 para quem passa de 2200.
 * Multiplicado por (1 − 0,5 × sorte): truco (0,6) → ×0,7; dominó (0,5) → ×0,75; naval (0,3) → ×0,85; xadrez/damas ×1.
 */
export function kFactor(player: RatingInput, luckFactor: number): number {
  const base = player.placementGamesLeft > 0 ? 64 : player.rating >= 2200 ? 16 : 32;
  const luck = Math.min(1, Math.max(0, luckFactor));
  return base * (1 - 0.5 * luck);
}

/** Variação de rating dos dois assentos. winner null = empate. */
export function eloDeltas(
  players: [RatingInput, RatingInput],
  winner: Seat | null,
  luckFactor: number,
): [number, number] {
  const [a, b] = players;
  const score: [number, number] = winner === null ? [0.5, 0.5] : winner === 0 ? [1, 0] : [0, 1];
  const delta = (me: RatingInput, opp: RatingInput, s: number) => {
    const raw = kFactor(me, luckFactor) * (s - expectedScore(me.rating, opp.rating));
    let d = Math.round(raw);
    // quem vence sempre ganha pelo menos 1; quem perde sempre perde pelo menos 1
    if (s === 1 && d < 1) d = 1;
    if (s === 0 && d > -1) d = -1;
    // nunca abaixo do piso
    if (me.rating + d < RATING_FLOOR) d = RATING_FLOOR - me.rating;
    return d;
  };
  return [delta(a, b, score[0]), delta(b, a, score[1])];
}
