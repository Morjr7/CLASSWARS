// Server functions das partidas online. Este arquivo vai para o navegador só como "stub" de RPC:
// o corpo de cada handler roda no servidor, e o juiz/cliente admin são carregados ali dentro (import dinâmico).
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MatchError } from "./errors";
import { botMatchSchema, challengeCodeSchema, matchOnlySchema, queueSchema, submitMoveSchema } from "./schemas";

async function judge() {
  const { getJudge } = await import("./repo.server");
  return getJudge();
}

/** Converte qualquer erro em Error("codigo[:detalhe]") sem vazar detalhes internos do banco. */
async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof MatchError) throw new Error(e.message);
    console.error("[matches]", e);
    throw new Error("internal");
  }
}

// A visão do jogo é JSON livre (cada motor tem a sua); vai como texto JSON e o cliente faz o parse
// (tipo exato: MatchSnapshot em judge.server.ts).
const wire = <T,>(v: T): string => JSON.stringify(v);

export const getMatchView = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(matchOnlySchema)
  .handler(async ({ data, context }) => run(async () => wire(await (await judge()).getMyView(context.userId, data.matchId))));

export const submitMatchMove = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(submitMoveSchema)
  .handler(async ({ data, context }) =>
    run(async () => wire(await (await judge()).submitMove(context.userId, { matchId: data.matchId, version: data.version, move: data.move, seat: data.seat }))),
  );

export const resignMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(matchOnlySchema)
  .handler(async ({ data, context }) => run(async () => wire(await (await judge()).resign(context.userId, data.matchId))));

export const claimMatchTimeout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(matchOnlySchema)
  .handler(async ({ data, context }) => run(async () => wire(await (await judge()).claimTimeout(context.userId, data.matchId))));

export const matchHeartbeat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(matchOnlySchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).heartbeat(context.userId, data.matchId)));

export const offerMatchRematch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(matchOnlySchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).offerRematch(context.userId, data.matchId)));

export const joinMatchQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(queueSchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).joinQueue(context.userId, data.gameId)));

export const pollMatchQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => run(async () => (await judge()).pollQueue(context.userId)));

export const leaveMatchQueue = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => run(async () => (await judge()).leaveQueue(context.userId)));

export const createMatchChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(queueSchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).createChallenge(context.userId, data.gameId)));

export const acceptMatchChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(challengeCodeSchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).acceptChallenge(context.userId, data.code)));

export const getMatchChallenge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(challengeCodeSchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).getChallenge(context.userId, data.code)));

export const startBotMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(botMatchSchema)
  .handler(async ({ data, context }) => run(async () => (await judge()).startBotMatch(context.userId, data.gameId, data.level)));
