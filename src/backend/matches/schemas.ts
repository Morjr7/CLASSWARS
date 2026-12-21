// Validação (zod) de tudo que chega do navegador. Nunca confie no cliente.
import { z } from "zod";
import { GAME_IDS, type GameId } from "@/games/types";

export const gameIdSchema = z.enum(GAME_IDS as [GameId, ...GameId[]]);
export const matchIdSchema = z.string().uuid();
const MAX_MOVE_BYTES = 8_192;

export const matchOnlySchema = z.object({ matchId: matchIdSchema }).strict();

export const submitMoveSchema = z
  .object({
    matchId: matchIdSchema,
    version: z.number().int().min(0).max(1_000_000),
    /** formato validado por engine.parseMove; aqui só tamanho */
    move: z.unknown().refine((m) => m !== undefined && JSON.stringify(m).length <= MAX_MOVE_BYTES, "move_too_large"),
    /** só em partida contra o computador: o navegador também envia os lances do bot (assento 1) */
    seat: z.union([z.literal(0), z.literal(1)]).optional(),
  })
  .strict();

export const queueSchema = z.object({ gameId: gameIdSchema }).strict();
export const challengeCodeSchema = z
  .object({ code: z.string().trim().toUpperCase().regex(/^[A-HJ-NP-Z2-9]{8}$/) })
  .strict();
export const botMatchSchema = z
  .object({ gameId: gameIdSchema, level: z.enum(["facil", "medio", "dificil"]) })
  .strict();

export type SubmitMoveInput = z.infer<typeof submitMoveSchema>;
