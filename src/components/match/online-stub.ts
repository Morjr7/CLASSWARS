// Substituto do cliente online (src/lib/match-client.ts) com a MESMA assinatura.
// Usado só enquanto o backend de partidas não existir: tudo responde "indisponível",
// e a interface mostra a saída "jogar contra o computador".
import { useCallback, useState } from "react";
import type { GameId, GameResult, Seat } from "@/games/types";

export interface MatchPlayer {
  id: string;
  publicName: string;
  avatarId: string | null;
  schoolName: string | null;
  rating: number | null;
}
export interface OnlineMatchState {
  status: "loading" | "waiting" | "active" | "finished" | "error";
  matchId: string;
  gameId: GameId;
  seat: Seat | null;
  view: unknown;
  version: number;
  turnDeadline: string | null;
  clocksMs: [number, number] | null;
  players: [MatchPlayer, MatchPlayer] | null;
  result: GameResult | null;
  ratingDelta: number | null;
  opponentConnected: boolean;
  error: string | null;
  seedHash?: string | null;
  seedRevealed?: string | null;
  mode?: "ranked" | "friend" | "bot" | null;
  turnSeat?: Seat | null;
  pendingSeats?: Seat[];
  aborted?: boolean;
  rematchOffers?: Seat[];
  rematchMatchId?: string | null;
  serverOffsetMs?: number;
}

const UNAVAILABLE = "unavailable";

export function useOnlineMatch(matchId: string): OnlineMatchState & {
  sendMove(move: unknown): Promise<void>;
  resign(): Promise<void>;
  claimTimeout(): Promise<void>;
  offerRematch(): Promise<{ matchId: string } | null>;
} {
  const noop = useCallback(async () => {}, []);
  const none = useCallback(async () => null, []);
  return {
    status: "error",
    matchId,
    gameId: "xadrez",
    seat: null,
    view: null,
    version: 0,
    turnDeadline: null,
    clocksMs: null,
    players: null,
    result: null,
    ratingDelta: null,
    opponentConnected: true,
    error: UNAVAILABLE,
    sendMove: noop,
    resign: noop,
    claimTimeout: noop,
    offerRematch: none,
  };
}

export function useMatchmaking(gameId: GameId): {
  status: "idle" | "searching" | "matched" | "error";
  matchId: string | null;
  elapsedMs: number;
  join(): Promise<void>;
  leave(): Promise<void>;
  error: string | null;
} {
  void gameId;
  const [status, setStatus] = useState<"idle" | "error">("idle");
  const join = useCallback(async () => setStatus("error"), []);
  const leave = useCallback(async () => setStatus("idle"), []);
  return {
    status,
    matchId: null,
    elapsedMs: 0,
    join,
    leave,
    error: status === "error" ? UNAVAILABLE : null,
  };
}

export async function createChallenge(gameId: GameId): Promise<{ code: string; url: string }> {
  void gameId;
  throw new Error(UNAVAILABLE);
}

export async function acceptChallenge(code: string): Promise<{ matchId: string }> {
  void code;
  throw new Error(UNAVAILABLE);
}

export function watchChallenge(code: string, onMatched: (matchId: string) => void): () => void {
  void code;
  void onMatched;
  return () => {};
}
