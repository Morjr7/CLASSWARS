// O JUIZ das partidas online (docs/arquitetura-partidas.md §2). Só roda no servidor.
// Recebe um MatchRepo (banco) e dependências de tempo/aleatoriedade, para poder ser testado sem Supabase.
import { IllegalMoveError, type GameId, type GameResult, type Seat } from "@/games/types";
import { CHALLENGE, CLOCKS, DAY_OFFSET_MS, LUCK_FACTOR, MATCHMAKING, SAME_OPPONENT_DAILY_LIMIT } from "./config";
import { eloDeltas } from "./elo";
import { loadEngine, type AnyEngine } from "./engines";
import { MatchError } from "./errors";
import { pickOpponent } from "./pairing";
import { createRateLimiter } from "./rate-limit";
import type { MatchRepo, MatchRow, PlayerProfile, StateRow } from "./repo";
import { matchResultCode, matchXp, outcomeFor, rankingPoints, type BotLevel, type MatchMode } from "./scoring";
import { clockAfterMove, initialClock, isAbandoned, timedOutSeats, type ClockSnapshot, type TurnInfo } from "./timing";

export interface JudgeDeps {
  now(): number;
  randomBytes(n: number): Uint8Array;
  uuid(): string;
  sha256Hex(text: string): Promise<string>;
}

export const defaultDeps: JudgeDeps = {
  now: () => Date.now(),
  randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)),
  uuid: () => crypto.randomUUID(),
  sha256Hex: async (text) => {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  },
};

export interface MatchPlayerInfo {
  id: string;
  publicName: string;
  avatarId: string | null;
  schoolName: string | null;
  rating: number | null;
}

/** O que o navegador recebe de uma partida: só a visão do PRÓPRIO assento. */
export interface MatchSnapshot {
  matchId: string;
  gameId: GameId;
  mode: MatchMode;
  status: "active" | "finished" | "aborted";
  seat: Seat;
  view: unknown;
  version: number;
  turnSeat: Seat | null;
  pendingSeats: Seat[];
  turnDeadline: string | null;
  clocksMs: [number, number] | null;
  players: [MatchPlayerInfo, MatchPlayerInfo];
  result: GameResult | null;
  ratingDelta: number | null;
  seedHash: string | null;
  seedRevealed: string | null;
  rematchOffers: Seat[];
  rematchMatchId: string | null;
  serverNow: string;
}

export type QueueStatus = { status: "idle" | "searching" | "matched"; matchId: string | null };

const BOT_PLAYER = (level: BotLevel | null): MatchPlayerInfo => ({
  id: "bot",
  publicName: level === "dificil" ? "Computador (difícil)" : level === "medio" ? "Computador (médio)" : "Computador (fácil)",
  avatarId: null,
  schoolName: null,
  rating: null,
});

function hex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function dayStart(now: number): number {
  const local = now + DAY_OFFSET_MS;
  return local - (((local % 86_400_000) + 86_400_000) % 86_400_000) - DAY_OFFSET_MS;
}

function iso(ms: number | null): string | null {
  return ms === null ? null : new Date(ms).toISOString();
}

export function turnInfo(engine: AnyEngine, state: unknown): TurnInfo {
  const finished = engine.result(state) !== null;
  const turnSeat = finished ? null : engine.turn(state);
  const pendingSeats = finished ? [] : engine.pendingSeats ? engine.pendingSeats(state) : turnSeat === null ? [] : [turnSeat];
  return { turnSeat, pendingSeats, finished };
}

function bothViews(engine: AnyEngine, state: unknown): [unknown, unknown] {
  return [engine.view(state, 0), engine.view(state, 1)];
}

function other(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

export function createJudge(repo: MatchRepo, deps: JudgeDeps = defaultDeps) {
  const limiter = createRateLimiter();

  function rate(userId: string) {
    if (!limiter.take(userId, deps.now())) throw new MatchError("rate_limited");
  }

  async function eligiblePlayer(userId: string): Promise<PlayerProfile> {
    const [p] = await repo.getPlayers([userId]);
    if (!p || !p.eligible) throw new MatchError("account_unavailable");
    return p;
  }

  function seatOf(match: MatchRow, userId: string, requested?: Seat): Seat {
    if (match.mode === "bot") {
      if (match.player1Id !== userId) throw new MatchError("not_a_player");
      return requested ?? 0;
    }
    const seat: Seat | null = match.player1Id === userId ? 0 : match.player2Id === userId ? 1 : null;
    if (seat === null) throw new MatchError("not_a_player");
    if (requested !== undefined && requested !== seat) throw new MatchError("not_a_player");
    return seat;
  }

  async function load(matchId: string) {
    const loaded = await repo.loadMatch(matchId);
    if (!loaded) throw new MatchError("match_not_found");
    return loaded;
  }

  // ---------- criação ----------
  async function startMatch(args: {
    gameId: GameId;
    mode: MatchMode;
    players: [string, string | null];
    botLevel?: BotLevel | null;
    matchId?: string;
    rematchOf?: string | null;
    /** false = mantém a ordem dada (revanche troca de lado de propósito) */
    shuffleSeats?: boolean;
  }): Promise<string> {
    const engine = await loadEngine(args.gameId);
    let [p1, p2] = args.players;
    if (args.mode !== "bot" && args.shuffleSeats !== false && p2 && (deps.randomBytes(1)[0] ?? 0) % 2 === 1) [p1, p2] = [p2, p1];
    if (!p1) throw new MatchError("internal", "player1");
    const seed = hex(deps.randomBytes(32));
    const seedHash = await deps.sha256Hex(seed);
    const state = engine.init(seed);
    const turn = turnInfo(engine, state);
    const now = deps.now();
    const clock = CLOCKS[args.gameId];
    const snap = initialClock(clock, turn, now);
    const matchId = args.matchId ?? deps.uuid();
    await repo.createMatch({
      matchId,
      gameId: args.gameId,
      mode: args.mode,
      player1: p1,
      player2: args.mode === "bot" ? null : p2,
      botLevel: args.botLevel ?? null,
      rated: args.mode === "ranked",
      seed,
      seedHash,
      state,
      turnSeat: turn.turnSeat,
      pendingSeats: turn.pendingSeats,
      deadline: snap.deadline,
      clockKind: clock.kind,
      clocksMs: snap.clocksMs,
      views: bothViews(engine, state),
      rematchOf: args.rematchOf ?? null,
    });
    return matchId;
  }

  // ---------- fim de partida ----------
  async function finalizeMatch(match: MatchRow, result: GameResult | null): Promise<void> {
    const now = deps.now();
    if (!result) {
      await repo.finalize({
        matchId: match.id, status: "aborted", result: null, reason: "aborted", winnerSeat: null, rated: false,
        ratingsBefore: [null, null], ratingsAfter: [null, null], points: [0, 0], xp: [0, 0], countStats: false,
      });
      return;
    }
    const winner = result.winner;
    const since = dayStart(now);
    const humans = [match.player1Id, match.mode === "bot" ? null : match.player2Id] as const;
    let capped = false;
    if (match.mode !== "bot" && humans[0] && humans[1]) {
      capped = (await repo.countPairMatchesSince(humans[0], humans[1], since)) >= SAME_OPPONENT_DAILY_LIMIT;
    }
    const rated = match.mode === "ranked" && !capped && !!humans[0] && !!humans[1];
    for (let attempt = 0; attempt < 3; attempt++) {
      let before: [number | null, number | null] = [null, null];
      let after: [number | null, number | null] = [null, null];
      const ids = humans.filter((x): x is string => !!x);
      const ratings = ids.length ? await repo.getRatings(ids, match.gameId) : new Map();
      const r0 = humans[0] ? ratings.get(humans[0]) ?? { rating: 1000, placementGamesLeft: 10 } : null;
      const r1 = humans[1] ? ratings.get(humans[1]) ?? { rating: 1000, placementGamesLeft: 10 } : null;
      if (rated && r0 && r1) {
        const luck = (await repo.getLuckFactor(match.gameId)) ?? LUCK_FACTOR[match.gameId];
        const [d0, d1] = eloDeltas([r0, r1], winner, luck);
        before = [r0.rating, r1.rating];
        after = [r0.rating + d0, r1.rating + d1];
      }
      const points: [number | null, number | null] = [null, null];
      const xp: [number, number] = [0, 0];
      let bot: { played: number; won: number } | null = null;
      if (match.mode === "bot" && humans[0]) bot = await repo.botMatchesSince(humans[0], since);
      for (const seat of [0, 1] as Seat[]) {
        if (!humans[seat]) continue;
        const outcome = outcomeFor(seat, winner);
        points[seat] = rankingPoints({
          mode: match.mode,
          outcome,
          myRating: seat === 0 ? r0?.rating : r1?.rating,
          oppRating: seat === 0 ? r1?.rating : r0?.rating,
          botLevel: match.botLevel,
          capped: match.mode === "bot" ? (bot?.won ?? 0) >= 5 : capped,
        });
        xp[seat] = matchXp(match.mode, outcome, { capped, botXpToday: (bot?.played ?? 0) * 5 });
      }
      try {
        await repo.finalize({
          matchId: match.id, status: "finished", result: matchResultCode(winner, result.reason), reason: result.reason,
          winnerSeat: winner, rated, ratingsBefore: before, ratingsAfter: after, points, xp, countStats: match.mode !== "bot",
        });
        return;
      } catch (e) {
        if (e instanceof Error && e.message.includes("rating_conflict") && attempt < 2) continue;
        throw e;
      }
    }
  }

  /** Grava um estado novo; se a partida acabou, finaliza. */
  async function commitAndMaybeFinish(
    engine: AnyEngine,
    match: MatchRow,
    st: StateRow,
    next: { state: unknown; snap: ClockSnapshot; moveSeat: Seat | null; moveKind: "move" | "timeout" | "resign" | "disconnect" | "abort"; move: unknown; aborted?: boolean },
  ): Promise<number> {
    const result = next.aborted ? null : engine.result(next.state);
    const turn = turnInfo(engine, next.state);
    const status = next.aborted ? "aborted" : result ? "finished" : "active";
    const version = await repo.commit({
      matchId: match.id,
      expectedVersion: st.version,
      state: next.state,
      turnSeat: status === "active" ? turn.turnSeat : null,
      pendingSeats: status === "active" ? turn.pendingSeats : [],
      turnStartedAt: next.snap.turnStartedAt,
      phaseStartedAt: next.snap.phaseStartedAt,
      deadline: status === "active" ? next.snap.deadline : null,
      clocksMs: next.snap.clocksMs,
      moveSeat: next.moveSeat,
      moveKind: next.moveKind,
      move: next.move,
      views: bothViews(engine, next.state),
      status,
      result,
    });
    if (status !== "active") await finalizeMatch(match, result);
    return version;
  }

  function snapOf(st: StateRow): ClockSnapshot {
    return { turnStartedAt: st.turnStartedAt, phaseStartedAt: st.phaseStartedAt, deadline: st.deadline, clocksMs: st.clocksMs };
  }

  /** Aplica tempo esgotado / abandono. Devolve true se algo mudou. */
  async function forfeitSeats(engine: AnyEngine, match: MatchRow, st: StateRow, seats: Seat[], reason: "timeout" | "disconnect"): Promise<boolean> {
    const now = deps.now();
    const snap: ClockSnapshot = { ...snapOf(st), turnStartedAt: now };
    if (seats.length === 0) return false;
    if (st.clocksMs && reason === "timeout") {
      const clocks: [number, number] = [st.clocksMs[0], st.clocksMs[1]];
      for (const s of seats) clocks[s] = 0;
      snap.clocksMs = clocks;
    }
    // O motor decide o que um tempo esgotado significa: em alguns jogos (dominó, batalha naval)
    // as primeiras vezes ele joga sozinho e a partida CONTINUA. Só perde quando o motor diz.
    let state: unknown = st.state;
    for (const s of seats) {
      if (engine.result(state)) break;
      state = engine.forfeit(state, s, reason);
    }
    if (!engine.result(state)) {
      const turn = turnInfo(engine, state);
      if (reason === "timeout" && !turn.finished && (turn.turnSeat !== null || turn.pendingSeats.length > 0)) {
        const fresh = initialClock(CLOCKS[match.gameId], turn, now);
        const cont: ClockSnapshot = {
          ...fresh,
          phaseStartedAt: snap.phaseStartedAt,
          clocksMs: snap.clocksMs ?? fresh.clocksMs,
        };
        await commitAndMaybeFinish(engine, match, st, { state, snap: cont, moveSeat: seats.length === 1 ? seats[0]! : null, moveKind: "timeout", move: null });
        return true;
      }
      if (seats.length >= 2) {
        await commitAndMaybeFinish(engine, match, st, { state: st.state, snap, moveSeat: null, moveKind: "abort", move: null, aborted: true });
        return true;
      }
      state = engine.forfeit(st.state, seats[0]!, "resign");
      if (!engine.result(state)) throw new MatchError("internal", "forfeit_without_result");
    }
    await commitAndMaybeFinish(engine, match, st, { state, snap, moveSeat: seats.length === 1 ? seats[0]! : null, moveKind: reason, move: null });
    return true;
  }

  /** Resolve prazos vencidos e finalizações pendentes. Chamado em toda leitura (o "próximo a agir" aplica a regra). */
  async function settle(matchId: string): Promise<void> {
    for (let i = 0; i < 2; i++) {
      const { match, state: st } = await load(matchId);
      if (match.status !== "active") return;
      const engine = await loadEngine(match.gameId);
      const turn = turnInfo(engine, st.state);
      try {
        if (turn.finished || st.finalized) {
          if (!st.finalized) await finalizeMatch(match, engine.result(st.state));
          return;
        }
        const late = timedOutSeats(turn, st.deadline, deps.now());
        if (late.length) await forfeitSeats(engine, match, st, late, "timeout");
        return;
      } catch (e) {
        if (e instanceof MatchError && e.code === "stale_version") continue;
        throw e;
      }
    }
  }

  async function snapshot(matchId: string, userId: string, requestedSeat?: Seat): Promise<MatchSnapshot> {
    const { match, state: st } = await load(matchId);
    const seat = seatOf(match, userId, requestedSeat);
    const view = await repo.loadView(matchId, seat);
    if (!view) throw new MatchError("match_not_found");
    const ids = [match.player1Id, match.player2Id].filter((x): x is string => !!x);
    const [profiles, ratings] = await Promise.all([repo.getPlayers(ids), repo.getRatings(ids, match.gameId)]);
    const info = (id: string | null): MatchPlayerInfo => {
      if (!id) return BOT_PLAYER(match.botLevel);
      const p = profiles.find((x) => x.id === id);
      return { id, publicName: p?.publicName ?? "Jogador", avatarId: p?.avatarId ?? null, schoolName: p?.schoolName ?? null, rating: ratings.get(id)?.rating ?? null };
    };
    return {
      matchId,
      gameId: match.gameId,
      mode: match.mode,
      status: view.status,
      seat,
      view: view.view,
      version: view.version,
      turnSeat: view.turnSeat,
      pendingSeats: view.pendingSeats,
      turnDeadline: iso(view.deadline),
      clocksMs: view.clocksMs,
      players: [info(match.player1Id), info(match.mode === "bot" ? null : match.player2Id)],
      result: view.result,
      ratingDelta: view.ratingDelta,
      seedHash: st.seedHash,
      seedRevealed: match.status === "active" ? null : match.seedRevealed ?? (st.finalized ? st.seed : null),
      rematchOffers: view.rematchOffers,
      rematchMatchId: view.rematchMatchId,
      serverNow: new Date(deps.now()).toISOString(),
    };
  }

  // ---------- ações públicas ----------
  async function getMyView(userId: string, matchId: string, seat?: Seat): Promise<MatchSnapshot> {
    rate(userId);
    const { match } = await load(matchId);
    const s = seatOf(match, userId, seat);
    await settle(matchId);
    if (match.status === "active") await repo.heartbeat(matchId, s);
    return snapshot(matchId, userId, seat);
  }

  async function submitMove(userId: string, input: { matchId: string; version: number; move?: unknown; seat?: Seat | undefined }): Promise<MatchSnapshot> {
    rate(userId);
    const { match, state: st } = await load(input.matchId);
    const seat = seatOf(match, userId, input.seat);
    if (match.status !== "active" || st.finalized) throw new MatchError("match_over");
    if (input.version !== st.version) throw new MatchError("stale_version");
    const engine = await loadEngine(match.gameId);
    const now = deps.now();
    const turn = turnInfo(engine, st.state);
    if (turn.finished) {
      await settle(match.id);
      throw new MatchError("match_over");
    }
    const late = timedOutSeats(turn, st.deadline, now);
    if (late.length) {
      await forfeitSeats(engine, match, st, late, "timeout");
      throw new MatchError("time_up");
    }
    if (!turn.pendingSeats.includes(seat)) throw new MatchError("not_your_turn");
    let move: unknown;
    let nextState: unknown;
    try {
      move = engine.parseMove(input.move);
      nextState = engine.applyMove(st.state, seat, move);
    } catch (e) {
      if (e instanceof IllegalMoveError) throw new MatchError("illegal_move", e.code);
      throw new MatchError("illegal_move", "parse");
    }
    const nextTurn = turnInfo(engine, nextState);
    const clock = clockAfterMove(CLOCKS[match.gameId], snapOf(st), turn, seat, nextTurn, now);
    if (clock.timedOut) {
      await forfeitSeats(engine, match, st, [seat], "timeout");
      throw new MatchError("time_up");
    }
    await commitAndMaybeFinish(engine, match, st, { state: nextState, snap: clock.next, moveSeat: seat, moveKind: "move", move });
    await repo.heartbeat(match.id, seat).catch(() => undefined);
    return snapshot(match.id, userId, input.seat);
  }

  async function resign(userId: string, matchId: string): Promise<MatchSnapshot> {
    rate(userId);
    for (let i = 0; i < 3; i++) {
      const { match, state: st } = await load(matchId);
      const seat = seatOf(match, userId);
      if (match.status !== "active" || st.finalized) break;
      const engine = await loadEngine(match.gameId);
      if (turnInfo(engine, st.state).finished) {
        await settle(matchId);
        break;
      }
      const state = engine.forfeit(st.state, seat, "resign");
      try {
        await commitAndMaybeFinish(engine, match, st, { state, snap: { ...snapOf(st), turnStartedAt: deps.now() }, moveSeat: seat, moveKind: "resign", move: null });
        break;
      } catch (e) {
        if (e instanceof MatchError && e.code === "stale_version") continue;
        throw e;
      }
    }
    return snapshot(matchId, userId);
  }

  /** Reivindica a vitória por tempo esgotado ou abandono do adversário (o servidor confere). */
  async function claimTimeout(userId: string, matchId: string): Promise<MatchSnapshot> {
    rate(userId);
    const { match, state: st } = await load(matchId);
    const seat = seatOf(match, userId);
    if (match.status === "active" && !st.finalized) {
      const engine = await loadEngine(match.gameId);
      const turn = turnInfo(engine, st.state);
      const now = deps.now();
      const late = timedOutSeats(turn, st.deadline, now);
      if (turn.finished) await settle(matchId);
      else if (late.length) await forfeitSeats(engine, match, st, late, "timeout");
      else {
        const opp = other(seat);
        if (match.mode !== "bot" && isAbandoned(st.lastSeenAt[opp], st.disconnects[opp], now)) {
          await forfeitSeats(engine, match, st, [opp], "disconnect");
        } else throw new MatchError("not_timed_out");
      }
    }
    return snapshot(matchId, userId);
  }

  async function heartbeat(userId: string, matchId: string): Promise<{ ok: true }> {
    rate(userId);
    const { match } = await load(matchId);
    const seat = seatOf(match, userId);
    if (match.status === "active") {
      await repo.heartbeat(matchId, seat);
      await settle(matchId);
    }
    return { ok: true };
  }

  async function offerRematch(userId: string, matchId: string): Promise<{ matchId: string } | null> {
    rate(userId);
    await settle(matchId);
    const { match, state: st } = await load(matchId);
    const seat = seatOf(match, userId);
    if (match.status === "active" || !st.finalized) throw new MatchError("match_not_finished");
    if (match.mode === "bot") {
      if (st.rematchMatchId) return { matchId: st.rematchMatchId };
      const r = await repo.offerRematch(matchId, 0);
      const r2 = r.create || r.matchId ? r : await repo.offerRematch(matchId, 1);
      if (r2.create && r2.matchId) {
        await startMatch({ gameId: match.gameId, mode: "bot", players: [userId, null], botLevel: match.botLevel, matchId: r2.matchId, rematchOf: matchId });
        await repo.setRematchMatchId(matchId, r2.matchId);
      }
      return r2.matchId ? { matchId: r2.matchId } : null;
    }
    const p1 = match.player1Id;
    const p2 = match.player2Id;
    if (!p1 || !p2) throw new MatchError("challenge_unavailable");
    const r = await repo.offerRematch(matchId, seat);
    if (r.create && r.matchId) {
      const players = await repo.getPlayers([p1, p2]);
      if (players.length < 2 || players.some((p) => !p.eligible)) throw new MatchError("account_unavailable");
      // revanche: troca de lado (quem era assento 1 passa a ser 0)
      await startMatch({ gameId: match.gameId, mode: match.mode, players: [p2, p1], matchId: r.matchId, rematchOf: matchId, shuffleSeats: false });
      await repo.setRematchMatchId(matchId, r.matchId);
      return { matchId: r.matchId };
    }
    return r.matchId ? { matchId: r.matchId } : null;
  }

  // ---------- fila ranqueada ----------
  async function tryPair(userId: string, gameId: GameId): Promise<QueueStatus> {
    const me = await repo.queueGet(userId);
    if (!me) return { status: "idle", matchId: null };
    if (me.matchId) return { status: "matched", matchId: me.matchId };
    const now = deps.now();
    const [candidates, blocked] = await Promise.all([repo.queueCandidates(gameId, userId), repo.getBlockedIds(userId)]);
    const opp = pickOpponent(me, candidates, blocked, now);
    if (!opp) return { status: "searching", matchId: null };
    const matchId = deps.uuid();
    const claimed = await repo.queueClaim(userId, opp.userId, gameId, matchId).catch(() => false);
    if (!claimed) return { status: "searching", matchId: null };
    try {
      await startMatch({ gameId, mode: "ranked", players: [userId, opp.userId], matchId });
    } catch (e) {
      await repo.queueRelease(matchId);
      throw e;
    }
    return { status: "matched", matchId };
  }

  async function joinQueue(userId: string, gameId: GameId): Promise<QueueStatus> {
    rate(userId);
    await eligiblePlayer(userId);
    await loadEngine(gameId);
    let active = await repo.findActiveMatch(userId);
    if (active) {
      await settle(active); // partida esquecida com prazo vencido é encerrada antes
      active = await repo.findActiveMatch(userId);
      if (active) return { status: "matched", matchId: active };
    }
    const ratings = await repo.getRatings([userId], gameId);
    await repo.queueUpsert({ userId, gameId, rating: ratings.get(userId)?.rating ?? 1000 }, deps.now());
    return tryPair(userId, gameId);
  }

  async function pollQueue(userId: string): Promise<QueueStatus> {
    rate(userId);
    const me = await repo.queueGet(userId);
    if (!me) return { status: "idle", matchId: null };
    if (me.matchId) return { status: "matched", matchId: me.matchId };
    const now = deps.now();
    if (now - me.joinedAt > MATCHMAKING.expireMs) {
      await repo.queueRemove(userId);
      return { status: "idle", matchId: null };
    }
    await repo.queueTouch(userId, now);
    await repo.queueCleanup(now);
    return tryPair(userId, me.gameId);
  }

  async function leaveQueue(userId: string): Promise<QueueStatus> {
    rate(userId);
    const me = await repo.queueGet(userId);
    if (me?.matchId) return { status: "matched", matchId: me.matchId };
    await repo.queueRemove(userId);
    return { status: "idle", matchId: null };
  }

  // ---------- desafio por link ----------
  function newCode(): string {
    const bytes = deps.randomBytes(CHALLENGE.length);
    let out = "";
    for (const b of bytes) out += CHALLENGE.alphabet[b % CHALLENGE.alphabet.length];
    return out;
  }

  async function createChallenge(userId: string, gameId: GameId): Promise<{ code: string }> {
    rate(userId);
    await eligiblePlayer(userId);
    await loadEngine(gameId);
    const now = deps.now();
    if ((await repo.challengeCountSince(userId, now - 86_400_000)) >= CHALLENGE.maxPerDay) throw new MatchError("challenge_limit");
    for (let i = 0; i < 4; i++) {
      const code = newCode();
      if (await repo.challengeInsert({ code, creatorId: userId, gameId, expiresAt: now + CHALLENGE.ttlMs })) return { code };
    }
    throw new MatchError("internal", "challenge_code");
  }

  async function acceptChallenge(userId: string, code: string): Promise<{ matchId: string }> {
    rate(userId);
    const c = await repo.challengeGet(code);
    const now = deps.now();
    if (!c) throw new MatchError("challenge_unavailable");
    if (c.status === "accepted") {
      if (c.matchId && (c.acceptedBy === userId || c.creatorId === userId)) return { matchId: c.matchId };
      throw new MatchError("challenge_unavailable");
    }
    if (c.status !== "open" || c.expiresAt <= now) throw new MatchError("challenge_unavailable");
    if (c.creatorId === userId) throw new MatchError("challenge_own");
    const players = await repo.getPlayers([c.creatorId, userId]);
    const creator = players.find((p) => p.id === c.creatorId);
    const me = players.find((p) => p.id === userId);
    if (!me?.eligible) throw new MatchError("account_unavailable");
    if (!creator?.eligible) throw new MatchError("challenge_unavailable");
    if ((await repo.getBlockedIds(userId)).has(c.creatorId)) throw new MatchError("blocked");
    if (CHALLENGE.sameAgeBracketOnly && creator.isAdult !== me.isAdult) throw new MatchError("age_bracket");
    if (!(await repo.challengeAccept(code, userId, now))) throw new MatchError("challenge_unavailable");
    const matchId = await startMatch({ gameId: c.gameId, mode: "friend", players: [c.creatorId, userId] });
    await repo.challengeSetMatch(code, matchId);
    return { matchId };
  }

  async function getChallenge(userId: string, code: string): Promise<{ status: "open" | "accepted" | "expired" | "cancelled"; gameId: GameId; matchId: string | null; mine: boolean }> {
    rate(userId);
    const c = await repo.challengeGet(code);
    if (!c) throw new MatchError("challenge_unavailable");
    const mine = c.creatorId === userId;
    const status = c.status === "open" && c.expiresAt <= deps.now() ? "expired" : c.status;
    return { status, gameId: c.gameId, mine, matchId: mine || c.acceptedBy === userId ? c.matchId : null };
  }

  // ---------- contra o computador ----------
  async function startBotMatch(userId: string, gameId: GameId, level: BotLevel): Promise<{ matchId: string }> {
    rate(userId);
    await eligiblePlayer(userId);
    const matchId = await startMatch({ gameId, mode: "bot", players: [userId, null], botLevel: level });
    return { matchId };
  }

  return {
    startMatch, getMyView, submitMove, resign, claimTimeout, heartbeat, offerRematch,
    joinQueue, pollQueue, leaveQueue, createChallenge, acceptChallenge, getChallenge, startBotMatch,
  };
}

export type Judge = ReturnType<typeof createJudge>;
