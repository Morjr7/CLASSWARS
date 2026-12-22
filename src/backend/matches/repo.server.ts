// Implementação do MatchRepo com o cliente ADMIN (service role). Só servidor: nunca importe isto no navegador.
import type { GameId, GameResult, Seat } from "@/games/types";
import type { Json } from "@/integrations/supabase/types";
import { MatchError } from "./errors";
import type { ChallengeRow, MatchRepo, MatchRow, QueueRow, StateRow, ViewRow } from "./repo";
import type { BotLevel, MatchMode } from "./scoring";

type Admin = (typeof import("@/integrations/supabase/client.server"))["supabaseAdmin"];

const ms = (v: string | null | undefined): number | null => (v ? Date.parse(v) : null);
const isoOrNull = (v: number | null): string | null => (v === null ? null : new Date(v).toISOString());
const seat = (v: number | null | undefined): Seat | null => (v === 0 || v === 1 ? v : null);
const seats = (v: number[] | null | undefined): Seat[] => (v ?? []).filter((x): x is Seat => x === 0 || x === 1);
const pair = (v: number[] | null | undefined): [number, number] | null =>
  v && v.length === 2 ? [Number(v[0]), Number(v[1])] : null;
const json = (v: unknown): Json => (v === undefined ? null : (v as Json));
// O gerador marca parâmetros de funções SQL como obrigatórios mesmo quando a função aceita NULL.
const nullableRpcArg = <T>(value: T | null): T => value as T;

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) {
    if (res.error.message.includes("version_conflict")) throw new MatchError("stale_version");
    throw new Error(res.error.message);
  }
  return res.data;
}

export function createSupabaseRepo(db: Admin): MatchRepo {
  return {
    async getPlayers(ids) {
      if (!ids.length) return [];
      const rows = check(
        await db
          .from("profiles")
          .select("id,public_name,avatar_id,school_id,birth_date,status,suspended_until,onboarding_completed,blocked_underage,schools(name,short_name)")
          .in("id", ids),
      );
      const now = Date.now();
      return (rows ?? []).map((p) => {
        const school = (p as unknown as { schools: { name: string; short_name: string | null } | null }).schools;
        const adult = p.birth_date ? Date.parse(p.birth_date) <= new Date(new Date().setFullYear(new Date().getFullYear() - 18)).getTime() : false;
        return {
          id: p.id,
          publicName: p.public_name,
          avatarId: p.avatar_id,
          schoolId: p.school_id,
          schoolName: school?.short_name ?? school?.name ?? null,
          isAdult: adult,
          eligible:
            p.status === "active" && !!p.onboarding_completed && !p.blocked_underage &&
            !(p.suspended_until && Date.parse(p.suspended_until) > now),
        };
      });
    },
    async getRatings(ids, gameId) {
      const out = new Map<string, { rating: number; placementGamesLeft: number }>();
      if (!ids.length) return out;
      const rows = check(await db.from("ratings").select("user_id,rating,placement_games_left").eq("game_id", gameId).in("user_id", ids));
      for (const r of rows ?? []) if (r.user_id) out.set(r.user_id, { rating: r.rating ?? 1000, placementGamesLeft: r.placement_games_left ?? 0 });
      return out;
    },
    async getLuckFactor(gameId) {
      const row = check(await db.from("games").select("luck_factor").eq("id", gameId).maybeSingle());
      return row ? Number(row.luck_factor) : null;
    },
    async getBlockedIds(userId) {
      const rows = check(await db.from("blocks").select("blocker_id,blocked_id").or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`));
      return new Set((rows ?? []).map((b) => (b.blocker_id === userId ? b.blocked_id : b.blocker_id)));
    },
    async findActiveMatch(userId) {
      const rows = check(
        await db.from("matches").select("id").eq("status", "active").neq("mode", "bot").or(`player1_id.eq.${userId},player2_id.eq.${userId}`).limit(1),
      );
      return rows?.[0]?.id ?? null;
    },
    async createMatch(a) {
      check(
        await db.rpc("match_create", {
          p_match_id: a.matchId, p_game_id: a.gameId, p_mode: a.mode, p_player1: a.player1, p_player2: nullableRpcArg(a.player2),
          p_bot_level: nullableRpcArg(a.botLevel), p_rated: a.rated, p_seed: a.seed, p_seed_hash: a.seedHash, p_state: json(a.state),
          p_turn_seat: nullableRpcArg(a.turnSeat), p_pending: a.pendingSeats, p_deadline: nullableRpcArg(isoOrNull(a.deadline)), p_clock_kind: a.clockKind,
          p_clocks: a.clocksMs, p_view0: json(a.views[0]), p_view1: json(a.views[1]), p_rematch_of: nullableRpcArg(a.rematchOf),
        }),
      );
    },
    async loadMatch(matchId) {
      const [m, s] = await Promise.all([
        db.from("matches").select("id,game_id,mode,player1_id,player2_id,status,bot_level,rated,seed_hash,seed_revealed").eq("id", matchId).maybeSingle(),
        db.from("match_states").select("*").eq("match_id", matchId).maybeSingle(),
      ]);
      const mr = check(m);
      const sr = check(s);
      if (!mr || !sr) return null;
      const match: MatchRow = {
        id: mr.id, gameId: mr.game_id as GameId, mode: mr.mode as MatchMode, player1Id: mr.player1_id, player2Id: mr.player2_id,
        status: mr.status as MatchRow["status"], botLevel: (mr.bot_level as BotLevel | null) ?? null, rated: mr.rated,
        seedHash: mr.seed_hash, seedRevealed: mr.seed_revealed,
      };
      const last = (sr.last_seen_at ?? []).map((x) => Date.parse(x));
      const state: StateRow = {
        matchId: sr.match_id, gameId: sr.game_id as GameId, state: sr.state, version: sr.version, turnSeat: seat(sr.turn_seat),
        pendingSeats: seats(sr.pending_seats), phaseStartedAt: Date.parse(sr.phase_started_at), turnStartedAt: Date.parse(sr.turn_started_at),
        deadline: ms(sr.turn_deadline), clocksMs: pair(sr.clocks_ms), seed: sr.seed, seedHash: sr.seed_hash,
        lastSeenAt: [last[0] ?? Date.now(), last[1] ?? Date.now()], disconnects: pair(sr.disconnects) ?? [0, 0],
        rematchOffers: seats(sr.rematch_offers), rematchMatchId: sr.rematch_match_id, finalized: sr.finalized,
      };
      return { match, state };
    },
    async loadView(matchId, s) {
      const v = check(await db.from("match_views").select("*").eq("match_id", matchId).eq("seat", s).maybeSingle());
      if (!v) return null;
      const row: ViewRow = {
        matchId: v.match_id, seat: s, userId: v.user_id, view: v.view, version: v.version, status: v.status as ViewRow["status"],
        turnSeat: seat(v.turn_seat), pendingSeats: seats(v.pending_seats), deadline: ms(v.turn_deadline), clocksMs: pair(v.clocks_ms),
        result: (v.result as unknown as GameResult | null) ?? null, ratingDelta: v.rating_delta, rematchOffers: seats(v.rematch_offers),
        rematchMatchId: v.rematch_match_id,
      };
      return row;
    },
    async commit(a) {
      const v = check(
        await db.rpc("match_commit", {
          p_match_id: a.matchId, p_expected_version: a.expectedVersion, p_state: json(a.state), p_turn_seat: nullableRpcArg(a.turnSeat),
          p_pending: a.pendingSeats, p_turn_started_at: new Date(a.turnStartedAt).toISOString(),
          p_phase_started_at: new Date(a.phaseStartedAt).toISOString(), p_deadline: nullableRpcArg(isoOrNull(a.deadline)), p_clocks: a.clocksMs,
          p_move_seat: nullableRpcArg(a.moveSeat), p_move_kind: a.moveKind, p_move: json(a.move), p_view0: json(a.views[0]), p_view1: json(a.views[1]),
          p_status: a.status, p_result: json(a.result),
        }),
      );
      if (typeof v !== "number") throw new MatchError("stale_version");
      return v;
    },
    async finalize(a) {
      const ok = check(
        await db.rpc("match_finalize", {
          p_match_id: a.matchId, p_status: a.status, p_result: nullableRpcArg(a.result), p_reason: a.reason, p_winner_seat: nullableRpcArg(a.winnerSeat), p_rated: a.rated,
          p_r0_before: nullableRpcArg(a.ratingsBefore[0]), p_r0_after: nullableRpcArg(a.ratingsAfter[0]), p_r1_before: nullableRpcArg(a.ratingsBefore[1]), p_r1_after: nullableRpcArg(a.ratingsAfter[1]),
          p_points0: nullableRpcArg(a.points[0]), p_points1: nullableRpcArg(a.points[1]), p_xp0: a.xp[0], p_xp1: a.xp[1], p_count_stats: a.countStats,
        }),
      );
      return !!ok;
    },
    async heartbeat(matchId, s) {
      check(await db.rpc("match_heartbeat", { p_match: matchId, p_seat: s }));
    },
    async offerRematch(matchId, s) {
      const r = check(await db.rpc("match_offer_rematch", { p_match: matchId, p_seat: s })) as { match_id: string | null; create: boolean } | null;
      return { matchId: r?.match_id ?? null, create: !!r?.create };
    },
    async setRematchMatchId(matchId, newId) {
      check(await db.from("match_views").update({ rematch_match_id: newId, updated_at: new Date().toISOString() }).eq("match_id", matchId));
    },
    async countPairMatchesSince(a, b, since) {
      const res = await db
        .from("matches")
        .select("id", { count: "exact", head: true })
        .eq("status", "finished")
        .neq("mode", "bot")
        .gte("ended_at", new Date(since).toISOString())
        .or(`and(player1_id.eq.${a},player2_id.eq.${b}),and(player1_id.eq.${b},player2_id.eq.${a})`);
      check(res);
      return res.count ?? 0;
    },
    async botMatchesSince(userId, since) {
      const rows = check(
        await db.from("matches").select("winner_id").eq("mode", "bot").eq("status", "finished").eq("player1_id", userId).gte("ended_at", new Date(since).toISOString()),
      );
      return { played: rows?.length ?? 0, won: (rows ?? []).filter((r) => r.winner_id === userId).length };
    },
    async queueGet(userId) {
      const r = check(await db.from("matchmaking_queue").select("*").eq("user_id", userId).maybeSingle());
      return r ? toQueue(r) : null;
    },
    async queueUpsert(row, now) {
      const cur = check(await db.from("matchmaking_queue").select("game_id,match_id,joined_at").eq("user_id", row.userId).maybeSingle());
      const keep = cur && cur.game_id === row.gameId && cur.match_id === null;
      check(
        await db.from("matchmaking_queue").upsert({
          user_id: row.userId, game_id: row.gameId, rating: row.rating, match_id: null, matched_at: null,
          joined_at: keep ? cur.joined_at : new Date(now).toISOString(), last_poll_at: new Date(now).toISOString(),
        }),
      );
    },
    async queueTouch(userId, now) {
      check(await db.from("matchmaking_queue").update({ last_poll_at: new Date(now).toISOString() }).eq("user_id", userId));
    },
    async queueCandidates(gameId, exclude) {
      const rows = check(
        await db.from("matchmaking_queue").select("*").eq("game_id", gameId).is("match_id", null).neq("user_id", exclude).order("joined_at").limit(200),
      );
      return (rows ?? []).map(toQueue);
    },
    async queueRemove(userId) {
      check(await db.from("matchmaking_queue").delete().eq("user_id", userId).is("match_id", null));
    },
    async queueRelease(matchId) {
      check(await db.from("matchmaking_queue").update({ match_id: null, matched_at: null }).eq("match_id", matchId));
    },
    async queueCleanup(now) {
      check(await db.from("matchmaking_queue").delete().is("match_id", null).lt("last_poll_at", new Date(now - 10 * 60_000).toISOString()));
    },
    async queueClaim(a, b, gameId, matchId) {
      const r = await db.rpc("matchmaking_claim", { p_a: a, p_b: b, p_game: gameId, p_match: matchId });
      if (r.error) return false;
      return !!r.data;
    },
    async challengeCountSince(userId, since) {
      const res = await db.from("match_challenges").select("code", { count: "exact", head: true }).eq("creator_id", userId).gte("created_at", new Date(since).toISOString());
      check(res);
      return res.count ?? 0;
    },
    async challengeInsert(row) {
      const r = await db.from("match_challenges").insert({ code: row.code, creator_id: row.creatorId, game_id: row.gameId, expires_at: new Date(row.expiresAt).toISOString() });
      if (r.error) {
        if (r.error.code === "23505") return false;
        throw new Error(r.error.message);
      }
      return true;
    },
    async challengeGet(code) {
      const c = check(await db.from("match_challenges").select("*").eq("code", code).maybeSingle());
      if (!c) return null;
      const row: ChallengeRow = {
        code: c.code, creatorId: c.creator_id, gameId: c.game_id as GameId, status: c.status as ChallengeRow["status"],
        acceptedBy: c.accepted_by, matchId: c.match_id, expiresAt: Date.parse(c.expires_at),
      };
      return row;
    },
    async challengeAccept(code, userId, now) {
      const rows = check(
        await db.from("match_challenges").update({ status: "accepted", accepted_by: userId }).eq("code", code).eq("status", "open").gt("expires_at", new Date(now).toISOString()).select("code"),
      );
      return (rows ?? []).length === 1;
    },
    async challengeSetMatch(code, matchId) {
      check(await db.from("match_challenges").update({ match_id: matchId }).eq("code", code));
    },
  };
}

function toQueue(r: { user_id: string; game_id: string; rating: number; joined_at: string; last_poll_at: string; match_id: string | null }): QueueRow {
  return { userId: r.user_id, gameId: r.game_id as GameId, rating: r.rating, joinedAt: Date.parse(r.joined_at), lastPollAt: Date.parse(r.last_poll_at), matchId: r.match_id };
}

let judgeSingleton: import("./judge.server").Judge | undefined;
/** Juiz com o banco real. Carregue com: const { getJudge } = await import("./repo.server") — só dentro de handlers. */
export async function getJudge() {
  if (judgeSingleton) return judgeSingleton;
  const [{ supabaseAdmin }, { createJudge }] = await Promise.all([import("@/integrations/supabase/client.server"), import("./judge.server")]);
  judgeSingleton = createJudge(createSupabaseRepo(supabaseAdmin));
  return judgeSingleton;
}
