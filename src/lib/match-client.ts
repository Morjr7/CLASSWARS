// Cliente das partidas online (navegador). O servidor é o juiz: aqui só enviamos intenções
// ("quero jogar X") e mostramos a visão que o servidor manda para o NOSSO assento.
// Atualizações chegam pelo Supabase Realtime (linha própria de match_views, protegida por RLS)
// e a presença do adversário pelo Presence do canal da partida.
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import type { GameId, GameResult, Seat } from "@/games/types";
import { supabase } from "@/integrations/supabase/client";
import {
  acceptMatchChallenge,
  claimMatchTimeout,
  createMatchChallenge,
  getMatchChallenge,
  getMatchView,
  joinMatchQueue,
  leaveMatchQueue,
  matchHeartbeat,
  offerMatchRematch,
  pollMatchQueue,
  resignMatch,
  startBotMatch as startBotMatchFn,
  submitMatchMove,
} from "@/backend/matches/matches.functions";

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
  /** SHA-256 (hex minúsculo) da semente, público desde o início. */
  seedHash?: string | null;
  /** Semente revelada no fim (para /verificar?semente=...&hash=...). */
  seedRevealed?: string | null;
  /** extras úteis para a tela */
  mode?: "ranked" | "friend" | "bot" | null;
  turnSeat?: Seat | null;
  pendingSeats?: Seat[];
  aborted?: boolean;
  rematchOffers?: Seat[];
  rematchMatchId?: string | null;
  /** diferença relógio do servidor − relógio local (ms), para a contagem regressiva ficar certa */
  serverOffsetMs?: number;
}

/** Formato que o servidor devolve (MatchSnapshot em src/server/matches/judge.server.ts). */
interface Snapshot {
  matchId: string;
  gameId: GameId;
  mode: "ranked" | "friend" | "bot";
  status: "active" | "finished" | "aborted";
  seat: Seat;
  view: unknown;
  version: number;
  turnSeat: Seat | null;
  pendingSeats: Seat[];
  turnDeadline: string | null;
  clocksMs: [number, number] | null;
  players: [MatchPlayer, MatchPlayer];
  result: GameResult | null;
  ratingDelta: number | null;
  seedHash: string | null;
  seedRevealed: string | null;
  rematchOffers: Seat[];
  rematchMatchId: string | null;
  serverNow: string;
}

interface ViewRowPayload {
  match_id: string;
  seat: number;
  view: unknown;
  version: number;
  status: "active" | "finished" | "aborted";
  turn_seat: number | null;
  pending_seats: number[] | null;
  turn_deadline: string | null;
  clocks_ms: number[] | null;
  result: GameResult | null;
  rating_delta: number | null;
  rematch_offers: number[] | null;
  rematch_match_id: string | null;
}

const HEARTBEAT_MS = 20_000;
const CLAIM_GRACE_MS = 2_000;
const RECONNECT_MS = 60_000;

function errCode(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  const code = msg.split(":")[0]?.trim() ?? "";
  if (/unauthorized/i.test(msg)) return "auth_required";
  return /^[a-z_]+$/.test(code) ? code : "internal";
}

const parse = (raw: unknown): Snapshot => (typeof raw === "string" ? JSON.parse(raw) : raw) as Snapshot;
const asSeat = (n: number | null | undefined): Seat | null => (n === 0 || n === 1 ? n : null);
const asSeats = (v: number[] | null | undefined): Seat[] => (v ?? []).filter((x): x is Seat => x === 0 || x === 1);

function fromSnapshot(s: Snapshot, prev: OnlineMatchState): OnlineMatchState {
  return {
    ...prev,
    status: s.status === "active" ? "active" : "finished",
    matchId: s.matchId,
    gameId: s.gameId,
    seat: s.seat,
    view: s.view,
    version: s.version,
    turnDeadline: s.turnDeadline,
    clocksMs: s.clocksMs,
    players: s.players,
    result: s.result,
    ratingDelta: s.ratingDelta,
    error: null,
    seedHash: s.seedHash,
    seedRevealed: s.seedRevealed,
    mode: s.mode,
    turnSeat: s.turnSeat,
    pendingSeats: s.pendingSeats,
    aborted: s.status === "aborted",
    rematchOffers: s.rematchOffers,
    rematchMatchId: s.rematchMatchId,
    serverOffsetMs: Date.parse(s.serverNow) - Date.now(),
    opponentConnected: s.mode === "bot" ? true : prev.opponentConnected,
  };
}

function initial(matchId: string): OnlineMatchState {
  return {
    status: "loading", matchId, gameId: "xadrez", seat: null, view: null, version: -1, turnDeadline: null, clocksMs: null,
    players: null, result: null, ratingDelta: null, opponentConnected: true, error: null, seedHash: null, seedRevealed: null,
  };
}

export function useOnlineMatch(matchId: string): OnlineMatchState & {
  sendMove(move: unknown): Promise<void>;
  resign(): Promise<void>;
  claimTimeout(): Promise<void>;
  offerRematch(): Promise<{ matchId: string } | null>;
} {
  const [state, setState] = useState<OnlineMatchState>(() => initial(matchId));
  const ref = useRef(state);
  ref.current = state;
  const inFlight = useRef(false);
  const claimed = useRef<string | null>(null);
  const opponentGoneAt = useRef<number | null>(null);

  const apply = useCallback((s: Snapshot) => {
    setState((prev) => (s.matchId !== matchId || (s.version < prev.version && prev.status !== "loading") ? prev : fromSnapshot(s, prev)));
  }, [matchId]);

  const resync = useCallback(async () => {
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        apply(parse(await getMatchView({ data: { matchId } })));
        return;
      } catch (e) {
        const code = errCode(e);
        // partida recém-criada (revanche/pareamento) pode levar alguns ms para existir
        if (code === "match_not_found" && attempt < 5) {
          setState((p) => ({ ...p, status: p.status === "loading" ? "waiting" : p.status }));
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        if (code === "rate_limited") {
          await new Promise((r) => setTimeout(r, 1000));
          continue;
        }
        setState((p) => ({ ...p, status: p.status === "active" || p.status === "finished" ? p.status : "error", error: code }));
        return;
      }
    }
  }, [apply, matchId]);

  // carga inicial + Realtime + Presence
  useEffect(() => {
    setState(initial(matchId));
    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    void resync();
    void (async () => {
      const { data } = await supabase.auth.getSession();
      const me = data.session?.user.id ?? "anon";
      if (cancelled) return;
      channel = supabase.channel(`match:${matchId}`, { config: { presence: { key: me } } });
      channel
        .on("postgres_changes", { event: "*", schema: "public", table: "match_views", filter: `match_id=eq.${matchId}` }, (payload) => {
          const row = payload.new as Partial<ViewRowPayload> | undefined;
          if (!row || row.match_id !== matchId) return;
          setState((prev) => {
            if (prev.seat === null || row.seat !== prev.seat) return prev;
            if (typeof row.version !== "number" || row.version < prev.version) return prev;
            return {
              ...prev,
              status: row.status === "active" ? "active" : "finished",
              aborted: row.status === "aborted",
              view: row.view,
              version: row.version,
              turnSeat: asSeat(row.turn_seat),
              pendingSeats: asSeats(row.pending_seats),
              turnDeadline: row.turn_deadline ?? null,
              clocksMs: row.clocks_ms && row.clocks_ms.length === 2 ? [Number(row.clocks_ms[0]), Number(row.clocks_ms[1])] : null,
              result: row.result ?? null,
              ratingDelta: row.rating_delta ?? null,
              rematchOffers: asSeats(row.rematch_offers),
              rematchMatchId: row.rematch_match_id ?? null,
            };
          });
          // a semente só é revelada no fim: busca o retrato completo
          if (row.status && row.status !== "active") void resync();
        })
        .on("presence", { event: "sync" }, () => {
          const keys = Object.keys(channel?.presenceState() ?? {});
          const connected = ref.current.mode === "bot" || keys.some((k) => k !== me);
          opponentGoneAt.current = connected ? null : opponentGoneAt.current ?? Date.now();
          setState((p) => (p.opponentConnected === connected ? p : { ...p, opponentConnected: connected }));
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            void channel?.track({ online_at: new Date().toISOString() });
            void resync(); // reconectou: pega o estado atual
          }
        });
    })();
    const onVisible = () => {
      if (document.visibilityState === "visible") void resync();
    };
    window.addEventListener("online", resync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("online", resync);
      document.removeEventListener("visibilitychange", onVisible);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [matchId, resync]);

  // sinal de vida (o servidor usa para decidir abandono) enquanto a partida está ativa
  useEffect(() => {
    if (state.status !== "active") return;
    const id = setInterval(() => {
      void matchHeartbeat({ data: { matchId } }).catch(() => undefined);
    }, HEARTBEAT_MS);
    return () => clearInterval(id);
  }, [matchId, state.status]);

  const claimTimeout = useCallback(async () => {
    try {
      apply(parse(await claimMatchTimeout({ data: { matchId } })));
    } catch (e) {
      const code = errCode(e);
      if (code !== "not_timed_out") setState((p) => ({ ...p, error: code }));
    }
  }, [apply, matchId]);

  // prazo do adversário venceu (ou ele sumiu além da janela de reconexão): pede ao juiz para aplicar a regra
  useEffect(() => {
    if (state.status !== "active") return;
    const id = setInterval(() => {
      const s = ref.current;
      const offset = s.serverOffsetMs ?? 0;
      const now = Date.now() + offset;
      const key = `${s.version}`;
      const deadline = s.turnDeadline ? Date.parse(s.turnDeadline) : null;
      const late = deadline !== null && now > deadline + CLAIM_GRACE_MS;
      const gone = opponentGoneAt.current !== null && Date.now() - opponentGoneAt.current > RECONNECT_MS + CLAIM_GRACE_MS;
      if ((late || gone) && claimed.current !== key) {
        claimed.current = key;
        void claimTimeout();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state.status, claimTimeout]);

  const sendMove = useCallback(async (move: unknown) => {
    const s = ref.current;
    if (inFlight.current || s.status !== "active" || s.seat === null) return; // clique duplo / fora de hora
    inFlight.current = true;
    try {
      apply(parse(await submitMatchMove({ data: { matchId, version: s.version, move } })));
    } catch (e) {
      const code = errCode(e);
      if (code === "stale_version" || code === "time_up" || code === "match_over") await resync();
      setState((p) => ({ ...p, error: code }));
      throw new Error(code);
    } finally {
      inFlight.current = false;
    }
  }, [apply, matchId, resync]);

  const resign = useCallback(async () => {
    try {
      apply(parse(await resignMatch({ data: { matchId } })));
    } catch (e) {
      setState((p) => ({ ...p, error: errCode(e) }));
    }
  }, [apply, matchId]);

  const offerRematch = useCallback(async () => {
    try {
      const r = await offerMatchRematch({ data: { matchId } });
      return r ?? null;
    } catch (e) {
      setState((p) => ({ ...p, error: errCode(e) }));
      return null;
    }
  }, [matchId]);

  return { ...state, sendMove, resign, claimTimeout, offerRematch };
}

export function useMatchmaking(gameId: GameId): {
  status: "idle" | "searching" | "matched" | "error";
  matchId: string | null;
  elapsedMs: number;
  join(): Promise<void>;
  leave(): Promise<void>;
  error: string | null;
} {
  const [status, setStatus] = useState<"idle" | "searching" | "matched" | "error">("idle");
  const [matchId, setMatchId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsed] = useState(0);
  const statusRef = useRef(status);
  const requestRef = useRef(0);
  const joinPending = useRef(false);
  const leavePromiseRef = useRef<Promise<void> | null>(null);
  statusRef.current = status;

  const handle = useCallback((r: { status: "idle" | "searching" | "matched"; matchId: string | null }) => {
    statusRef.current = r.status;
    setStatus(r.status);
    setMatchId(r.matchId);
    setError(null);
    if (r.status !== "searching") {
      setStartedAt(null);
      setElapsed(0);
    }
  }, []);

  const join = useCallback(async () => {
    // A referência síncrona impede dois cliques antes do próximo render.
    if (statusRef.current === "searching" || joinPending.current) return;
    const request = ++requestRef.current;
    joinPending.current = true;
    statusRef.current = "searching";
    setError(null);
    setMatchId(null);
    setStartedAt(Date.now());
    setElapsed(0);
    setStatus("searching");
    try {
      // Se a pessoa reabrir a busca imediatamente, espera o cancelamento anterior
      // terminar antes de criar uma nova entrada para o mesmo usuário.
      const pendingLeave = leavePromiseRef.current;
      if (pendingLeave) await pendingLeave;
      if (request !== requestRef.current) return;
      const result = await joinMatchQueue({ data: { gameId } });
      if (request !== requestRef.current) return; // uma saída/cancelamento venceu a corrida
      if (result.status === "idle") {
        statusRef.current = "error";
        setError("queue_lost");
        setStatus("error");
        setStartedAt(null);
        setElapsed(0);
        return;
      }
      handle(result);
    } catch (e) {
      if (request !== requestRef.current) return;
      statusRef.current = "error";
      setError(errCode(e));
      setStatus("error");
      setStartedAt(null);
      setElapsed(0);
    } finally {
      if (request === requestRef.current) joinPending.current = false;
    }
  }, [gameId, handle]);

  const leave = useCallback(async () => {
    // Invalida imediatamente qualquer resposta tardia de join/poll.
    const request = ++requestRef.current;
    joinPending.current = false;
    statusRef.current = "idle";
    setStatus("idle");
    setMatchId(null);
    setStartedAt(null);
    setElapsed(0);
    setError(null);
    const operation = (async () => {
      try {
        const result = await leaveMatchQueue();
        if (request === requestRef.current) handle(result);
      } catch (e) {
        if (request !== requestRef.current) return;
        statusRef.current = "idle";
        setError(errCode(e));
        setStatus("idle");
      }
    })();
    leavePromiseRef.current = operation;
    try {
      await operation;
    } finally {
      if (leavePromiseRef.current === operation) leavePromiseRef.current = null;
    }
  }, [handle]);

  // Polling sequencial: evita acumular requisições se a rede responder lentamente.
  useEffect(() => {
    if (status !== "searching") return;
    const generation = requestRef.current;
    let stopped = false;
    let polling = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;

    const schedule = () => {
      if (stopped || statusRef.current !== "searching") return;
      pollTimer = setTimeout(() => void poll(), 2_500);
    };

    const poll = async () => {
      if (stopped || polling || generation !== requestRef.current) return;
      polling = true;
      try {
        const result = await pollMatchQueue();
        if (stopped || generation !== requestRef.current || statusRef.current !== "searching") return;
        if (result.status === "idle") {
          // A fila sumiu no servidor; não deixa a interface fingir que ainda procura.
          statusRef.current = "error";
          setError("queue_lost");
          setStatus("error");
          setStartedAt(null);
          setElapsed(0);
        } else {
          handle(result);
        }
      } catch (e) {
        if (stopped || generation !== requestRef.current) return;
        const code = errCode(e);
        if (code !== "rate_limited") {
          statusRef.current = "error";
          setError(code);
          setStatus("error");
          setStartedAt(null);
          setElapsed(0);
        }
      } finally {
        polling = false;
        schedule();
      }
    };

    schedule();
    const tick = setInterval(() => {
      if (startedAt !== null) setElapsed(Math.max(0, Date.now() - startedAt));
    }, 250);
    return () => {
      stopped = true;
      if (pollTimer) clearTimeout(pollTimer);
      clearInterval(tick);
    };
  }, [status, startedAt, handle]);

  // Se a tela for desmontada enquanto procura, remove a entrada no servidor.
  useEffect(() => () => {
    requestRef.current += 1;
    joinPending.current = false;
    if (statusRef.current === "searching") void leaveMatchQueue().catch(() => undefined);
  }, []);

  return { status, matchId, elapsedMs, join, leave, error };
}

export async function createChallenge(gameId: GameId): Promise<{ code: string; url: string }> {
  try {
    const { code } = await createMatchChallenge({ data: { gameId } });
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return { code, url: `${origin}/desafio/${code}` };
  } catch (e) {
    throw new Error(errCode(e));
  }
}

export async function acceptChallenge(code: string): Promise<{ matchId: string }> {
  try {
    return await acceptMatchChallenge({ data: { code: code.trim().toUpperCase() } });
  } catch (e) {
    throw new Error(errCode(e));
  }
}

// ---------- extras (fora da interface combinada, opcionais) ----------

/** Estado de um desafio criado por mim (para o criador saber quando o amigo aceitou). */
export async function getChallenge(code: string) {
  return getMatchChallenge({ data: { code } });
}

/** Avisa quando o desafio for aceito (consulta a cada 3 s). Devolve a função para parar. */
export function watchChallenge(
  code: string,
  onMatched: (matchId: string) => void,
  onExpired?: () => void,
): () => void {
  let stopped = false;
  let inFlight = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const stop = () => {
    stopped = true;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const tick = async () => {
    if (stopped || inFlight) return;
    inFlight = true;
    try {
      const challenge = await getMatchChallenge({ data: { code: code.trim().toUpperCase() } });
      if (stopped) return;
      if (challenge.matchId) {
        stop();
        onMatched(challenge.matchId);
        return;
      }
      if (challenge.status === "expired" || challenge.status === "cancelled") {
        stop();
        onExpired?.();
        return;
      }
    } catch {
      // Falhas transitórias de rede não encerram o convite; a próxima consulta tenta novamente.
    } finally {
      inFlight = false;
    }
    if (!stopped) timer = setTimeout(() => void tick(), 3_000);
  };

  void tick();
  return stop;
}

/** Partida registrada contra o computador (não vale rating). O bot roda no navegador e envia os lances do assento 1 com submitBotMove. */
export async function startBotMatch(gameId: GameId, level: "facil" | "medio" | "dificil"): Promise<{ matchId: string }> {
  try {
    return await startBotMatchFn({ data: { gameId, level } });
  } catch (e) {
    throw new Error(errCode(e));
  }
}

export async function submitBotMove(matchId: string, version: number, move: unknown): Promise<void> {
  try {
    await submitMatchMove({ data: { matchId, version, move, seat: 1 } });
  } catch (e) {
    throw new Error(errCode(e));
  }
}
