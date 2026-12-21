// Interface de acesso ao banco usada pelo juiz. A implementação real (service role) está em repo.server.ts;
// os testes usam uma implementação em memória (__fixtures__/memory-repo.ts).
import type { GameId, GameResult, Seat } from "@/games/types";
import type { BotLevel, MatchMode } from "./scoring";

export interface PlayerProfile {
  id: string;
  publicName: string | null;
  avatarId: string | null;
  schoolId: string | null;
  schoolName: string | null;
  isAdult: boolean;
  /** cadastro completo, conta ativa, não suspensa, não bloqueada por idade */
  eligible: boolean;
}

export interface RatingRow {
  rating: number;
  placementGamesLeft: number;
}

export interface MatchRow {
  id: string;
  gameId: GameId;
  mode: MatchMode;
  player1Id: string | null;
  player2Id: string | null;
  status: "active" | "finished" | "aborted";
  botLevel: BotLevel | null;
  rated: boolean;
  seedHash: string | null;
  seedRevealed: string | null;
}

export interface StateRow {
  matchId: string;
  gameId: GameId;
  state: unknown;
  version: number;
  turnSeat: Seat | null;
  pendingSeats: Seat[];
  phaseStartedAt: number;
  turnStartedAt: number;
  deadline: number | null;
  clocksMs: [number, number] | null;
  seed: string;
  seedHash: string;
  lastSeenAt: [number, number];
  disconnects: [number, number];
  rematchOffers: Seat[];
  rematchMatchId: string | null;
  finalized: boolean;
}

export interface ViewRow {
  matchId: string;
  seat: Seat;
  userId: string | null;
  view: unknown;
  version: number;
  status: "active" | "finished" | "aborted";
  turnSeat: Seat | null;
  pendingSeats: Seat[];
  deadline: number | null;
  clocksMs: [number, number] | null;
  result: GameResult | null;
  ratingDelta: number | null;
  rematchOffers: Seat[];
  rematchMatchId: string | null;
}

export interface CreateMatchArgs {
  matchId: string;
  gameId: GameId;
  mode: MatchMode;
  player1: string;
  player2: string | null;
  botLevel: BotLevel | null;
  rated: boolean;
  seed: string;
  seedHash: string;
  state: unknown;
  turnSeat: Seat | null;
  pendingSeats: Seat[];
  deadline: number | null;
  clockKind: "fischer" | "per-move";
  clocksMs: [number, number] | null;
  views: [unknown, unknown];
  rematchOf: string | null;
}

export interface CommitArgs {
  matchId: string;
  expectedVersion: number;
  state: unknown;
  turnSeat: Seat | null;
  pendingSeats: Seat[];
  turnStartedAt: number;
  phaseStartedAt: number;
  deadline: number | null;
  clocksMs: [number, number] | null;
  moveSeat: Seat | null;
  moveKind: "move" | "timeout" | "resign" | "disconnect" | "abort";
  move: unknown;
  views: [unknown, unknown];
  status: "active" | "finished" | "aborted";
  result: GameResult | null;
}

export interface FinalizeArgs {
  matchId: string;
  status: "finished" | "aborted";
  result: "p1" | "p2" | "draw" | "abandon_p1" | "abandon_p2" | null;
  reason: string;
  winnerSeat: Seat | null;
  rated: boolean;
  ratingsBefore: [number | null, number | null];
  ratingsAfter: [number | null, number | null];
  points: [number | null, number | null];
  xp: [number, number];
  countStats: boolean;
}

export interface QueueRow {
  userId: string;
  gameId: GameId;
  rating: number;
  joinedAt: number;
  lastPollAt: number;
  matchId: string | null;
}

export interface ChallengeRow {
  code: string;
  creatorId: string;
  gameId: GameId;
  status: "open" | "accepted" | "cancelled";
  acceptedBy: string | null;
  matchId: string | null;
  expiresAt: number;
}

export interface MatchRepo {
  getPlayers(ids: string[]): Promise<PlayerProfile[]>;
  getRatings(ids: string[], gameId: GameId): Promise<Map<string, RatingRow>>;
  getLuckFactor(gameId: GameId): Promise<number | null>;
  /** ids bloqueados nos dois sentidos */
  getBlockedIds(userId: string): Promise<Set<string>>;
  findActiveMatch(userId: string): Promise<string | null>;
  createMatch(args: CreateMatchArgs): Promise<void>;
  loadMatch(matchId: string): Promise<{ match: MatchRow; state: StateRow } | null>;
  loadView(matchId: string, seat: Seat): Promise<ViewRow | null>;
  /** lança MatchError("stale_version") se a versão mudou */
  commit(args: CommitArgs): Promise<number>;
  /** false = já finalizada; lança Error("rating_conflict") se o rating mudou no meio */
  finalize(args: FinalizeArgs): Promise<boolean>;
  heartbeat(matchId: string, seat: Seat): Promise<void>;
  offerRematch(matchId: string, seat: Seat): Promise<{ matchId: string | null; create: boolean }>;
  setRematchMatchId(matchId: string, newMatchId: string): Promise<void>;
  /** partidas terminadas (não bot) entre os dois desde `since` */
  countPairMatchesSince(a: string, b: string, since: number): Promise<number>;
  botMatchesSince(userId: string, since: number): Promise<{ played: number; won: number }>;
  queueGet(userId: string): Promise<QueueRow | null>;
  queueUpsert(row: { userId: string; gameId: GameId; rating: number }, now: number): Promise<void>;
  queueTouch(userId: string, now: number): Promise<void>;
  queueCandidates(gameId: GameId, excludeUserId: string): Promise<QueueRow[]>;
  queueRemove(userId: string): Promise<void>;
  queueRelease(matchId: string): Promise<void>;
  queueCleanup(now: number): Promise<void>;
  /** atômico: true só se os dois ainda estavam esperando */
  queueClaim(a: string, b: string, gameId: GameId, matchId: string): Promise<boolean>;
  challengeCountSince(userId: string, since: number): Promise<number>;
  challengeInsert(row: { code: string; creatorId: string; gameId: GameId; expiresAt: number }): Promise<boolean>;
  challengeGet(code: string): Promise<ChallengeRow | null>;
  /** atômico: true só se ainda estava aberto e dentro do prazo */
  challengeAccept(code: string, userId: string, now: number): Promise<boolean>;
  challengeSetMatch(code: string, matchId: string): Promise<void>;
}
