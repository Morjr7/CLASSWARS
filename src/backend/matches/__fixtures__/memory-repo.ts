// MatchRepo em memória com a MESMA semântica das funções SQL (checagem de versão, finalização única, pareamento atômico).
import type { GameId, Seat } from "@/games/types";
import { MatchError } from "../errors";
import type { ChallengeRow, CommitArgs, CreateMatchArgs, FinalizeArgs, MatchRepo, MatchRow, PlayerProfile, QueueRow, RatingRow, StateRow, ViewRow } from "../repo";

export function createMemoryRepo(clock: () => number) {
  const players = new Map<string, PlayerProfile>();
  const ratings = new Map<string, RatingRow>();
  const matches = new Map<string, MatchRow & { ended: number | null; points: [number | null, number | null]; result: string | null }>();
  const states = new Map<string, StateRow>();
  const views = new Map<string, ViewRow>();
  const moves: { matchId: string; version: number; seat: Seat | null; kind: string }[] = [];
  const queue = new Map<string, QueueRow>();
  const challenges = new Map<string, ChallengeRow & { createdAt: number }>();
  const blocks: [string, string][] = [];
  const finalized: FinalizeArgs[] = [];
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;

  const repo: MatchRepo = {
    async getPlayers(ids) { return ids.flatMap((id) => (players.has(id) ? [players.get(id)!] : [])); },
    async getRatings(ids, gameId) {
      const m = new Map<string, RatingRow>();
      for (const id of ids) m.set(id, ratings.get(`${id}:${gameId}`) ?? { rating: 1000, placementGamesLeft: 10 });
      return m;
    },
    async getLuckFactor() { return 0; },
    async getBlockedIds(u) { return new Set(blocks.filter(([a, b]) => a === u || b === u).map(([a, b]) => (a === u ? b : a))); },
    async findActiveMatch(u) {
      for (const m of matches.values()) if (m.status === "active" && m.mode !== "bot" && (m.player1Id === u || m.player2Id === u)) return m.id;
      return null;
    },
    async createMatch(a: CreateMatchArgs) {
      const now = clock();
      matches.set(a.matchId, { id: a.matchId, gameId: a.gameId, mode: a.mode, player1Id: a.player1, player2Id: a.player2, status: "active", botLevel: a.botLevel, rated: a.rated, seedHash: a.seedHash, seedRevealed: null, ended: null, points: [null, null], result: null });
      states.set(a.matchId, { matchId: a.matchId, gameId: a.gameId, state: clone(a.state), version: 0, turnSeat: a.turnSeat, pendingSeats: a.pendingSeats, phaseStartedAt: now, turnStartedAt: now, deadline: a.deadline, clocksMs: a.clocksMs, seed: a.seed, seedHash: a.seedHash, lastSeenAt: [now, now], disconnects: [0, 0], rematchOffers: [], rematchMatchId: null, finalized: false });
      for (const seat of [0, 1] as Seat[]) {
        views.set(`${a.matchId}:${seat}`, { matchId: a.matchId, seat, userId: seat === 0 ? a.player1 : a.mode === "bot" ? a.player1 : a.player2, view: clone(a.views[seat]), version: 0, status: "active", turnSeat: a.turnSeat, pendingSeats: a.pendingSeats, deadline: a.deadline, clocksMs: a.clocksMs, result: null, ratingDelta: null, rematchOffers: [], rematchMatchId: null });
      }
    },
    async loadMatch(id) {
      const m = matches.get(id);
      const s = states.get(id);
      return m && s ? { match: clone(m), state: clone(s) } : null;
    },
    async loadView(id, seat) { const v = views.get(`${id}:${seat}`); return v ? clone(v) : null; },
    async commit(a: CommitArgs) {
      const s = states.get(a.matchId);
      if (!s || s.version !== a.expectedVersion || s.finalized) throw new MatchError("stale_version");
      Object.assign(s, { state: clone(a.state), version: s.version + 1, turnSeat: a.turnSeat, pendingSeats: a.pendingSeats, turnStartedAt: a.turnStartedAt, phaseStartedAt: a.phaseStartedAt, deadline: a.deadline, clocksMs: a.clocksMs });
      moves.push({ matchId: a.matchId, version: s.version, seat: a.moveSeat, kind: a.moveKind });
      for (const seat of [0, 1] as Seat[]) {
        Object.assign(views.get(`${a.matchId}:${seat}`)!, { view: clone(a.views[seat]), version: s.version, status: a.status, turnSeat: a.turnSeat, pendingSeats: a.pendingSeats, deadline: a.deadline, clocksMs: a.clocksMs, result: clone(a.result) });
      }
      return s.version;
    },
    async finalize(a: FinalizeArgs) {
      const s = states.get(a.matchId)!;
      if (s.finalized) return false;
      const m = matches.get(a.matchId)!;
      finalized.push(a);
      Object.assign(m, { status: a.status, rated: a.rated, ended: clock(), points: a.points, result: a.result, seedRevealed: s.seed });
      s.finalized = true;
      s.deadline = null;
      for (const seat of [0, 1] as Seat[]) {
        const v = views.get(`${a.matchId}:${seat}`)!;
        v.status = a.status;
        v.deadline = null;
        const b = a.ratingsBefore[seat];
        const af = a.ratingsAfter[seat];
        v.ratingDelta = a.rated && b !== null && af !== null ? af - b : null;
        const uid = seat === 0 ? m.player1Id : m.player2Id;
        if (a.rated && uid && af !== null) {
          const r = ratings.get(`${uid}:${m.gameId}`) ?? { rating: 1000, placementGamesLeft: 10 };
          ratings.set(`${uid}:${m.gameId}`, { rating: af, placementGamesLeft: Math.max(0, r.placementGamesLeft - 1) });
        }
      }
      for (const [k, q] of queue) if (q.matchId === a.matchId) queue.delete(k);
      return true;
    },
    async heartbeat(id, seat) { const s = states.get(id); if (s && !s.finalized) s.lastSeenAt[seat] = clock(); },
    async offerRematch(id, seat) {
      const s = states.get(id)!;
      if (s.rematchMatchId) return { matchId: s.rematchMatchId, create: false };
      if (!s.rematchOffers.includes(seat)) s.rematchOffers.push(seat);
      let create = false;
      if (s.rematchOffers.includes(0) && s.rematchOffers.includes(1)) { create = true; s.rematchMatchId = `00000000-0000-4000-8000-${String(matches.size).padStart(12, "0")}`; }
      return { matchId: create ? s.rematchMatchId : null, create };
    },
    async setRematchMatchId(id, n) { for (const seat of [0, 1]) views.get(`${id}:${seat}`)!.rematchMatchId = n; },
    async countPairMatchesSince(a, b, since) {
      return [...matches.values()].filter((m) => m.status === "finished" && m.mode !== "bot" && (m.ended ?? 0) >= since && ((m.player1Id === a && m.player2Id === b) || (m.player1Id === b && m.player2Id === a))).length;
    },
    async botMatchesSince() { return { played: 0, won: 0 }; },
    async queueGet(u) { const q = queue.get(u); return q ? { ...q } : null; },
    async queueUpsert(row, now) {
      const cur = queue.get(row.userId);
      const keep = cur && cur.gameId === row.gameId && cur.matchId === null;
      queue.set(row.userId, { userId: row.userId, gameId: row.gameId, rating: row.rating, joinedAt: keep ? cur.joinedAt : now, lastPollAt: now, matchId: null });
    },
    async queueTouch(u, now) { const q = queue.get(u); if (q) q.lastPollAt = now; },
    async queueCandidates(g, ex) { return [...queue.values()].filter((q) => q.gameId === g && q.matchId === null && q.userId !== ex).map((q) => ({ ...q })); },
    async queueRemove(u) { if (queue.get(u)?.matchId === null) queue.delete(u); },
    async queueRelease(id) { for (const q of queue.values()) if (q.matchId === id) q.matchId = null; },
    async queueCleanup() {},
    async queueClaim(a, b, g, id) {
      const qa = queue.get(a); const qb = queue.get(b);
      if (a === b || !qa || !qb || qa.matchId || qb.matchId || qa.gameId !== g || qb.gameId !== g) return false;
      qa.matchId = id; qb.matchId = id; return true;
    },
    async challengeCountSince(u, since) { return [...challenges.values()].filter((c) => c.creatorId === u && c.createdAt >= since).length; },
    async challengeInsert(r) { if (challenges.has(r.code)) return false; challenges.set(r.code, { ...r, status: "open", acceptedBy: null, matchId: null, createdAt: clock() }); return true; },
    async challengeGet(code) { const c = challenges.get(code); return c ? { ...c } : null; },
    async challengeAccept(code, u, now) { const c = challenges.get(code); if (!c || c.status !== "open" || c.expiresAt <= now) return false; c.status = "accepted"; c.acceptedBy = u; return true; },
    async challengeSetMatch(code, id) { challenges.get(code)!.matchId = id; },
  };

  function addPlayer(id: string, opts: Partial<PlayerProfile> = {}) {
    players.set(id, { id, publicName: `Jogador ${id}`, avatarId: null, schoolId: null, schoolName: null, isAdult: false, eligible: true, ...opts });
  }
  function setRating(id: string, gameId: GameId, rating: number, placementGamesLeft = 0) { ratings.set(`${id}:${gameId}`, { rating, placementGamesLeft }); }
  function block(a: string, b: string) { blocks.push([a, b]); }
  return { repo, addPlayer, setRating, block, matches, states, views, moves, queue, finalized, ratings };
}
