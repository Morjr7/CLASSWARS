import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Robot, WifiSlash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Loading } from "@/components/classwars/ui";
import { msUntilDeadline } from "@/games/clock";
import type { Seat } from "@/games/types";
import { isGameId } from "@/games/registry";
import { useOnlineMatch } from "./online";
import { MatchScreen } from "./MatchScreen";
import { useGameDefinition } from "./useGameDefinition";
import type { ClockReading, MatchMode, MatchSource, PlayerInfo } from "./types";

/**
 * Lê de quem é a vez a partir da visão do jogador. Combinado com os motores:
 * a visão traz `turn` (0 | 1 | null) e, em fases simultâneas, `pendingSeats`.
 * Devolve active = null quando a visão não diz nada (aí o tabuleiro decide).
 */
export function readTurn(view: unknown): { turn: Seat | null; active: Seat[] | null } {
  if (!view || typeof view !== "object") return { turn: null, active: null };
  const v = view as Record<string, unknown>;
  const raw = v["turn"] ?? v["toMove"] ?? v["currentSeat"];
  const turn = raw === 0 || raw === 1 ? (raw as Seat) : null;
  const pending = v["pendingSeats"];
  if (Array.isArray(pending) && turn === null) {
    return { turn: null, active: pending.filter((s): s is Seat => s === 0 || s === 1) };
  }
  if (turn !== null) return { turn, active: [turn] };
  return { turn: null, active: "turn" in v ? [] : null };
}

/** Partida online: o servidor é o juiz; aqui só mostramos e enviamos jogadas. */
export function OnlineMatchView({
  matchId,
  mode = "ranked",
  onExit,
  onRematch,
}: {
  matchId: string;
  mode?: MatchMode;
  onExit: () => void;
  onRematch?: (matchId: string) => void;
}) {
  const { t } = useTranslation();
  const m = useOnlineMatch(matchId);
  const load = useGameDefinition(m.status === "error" || !isGameId(m.gameId) ? null : m.gameId);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [moveErrorAt, setMoveErrorAt] = useState(0);
  const [moveError, setMoveError] = useState<string | null>(null);
  const receivedAt = useRef({ version: -1, at: Date.now() });
  if (receivedAt.current.version !== m.version)
    receivedAt.current = { version: m.version, at: Date.now() };

  const seat = (m.seat ?? 0) as Seat;
  const offset = m.serverOffsetMs ?? 0;
  const fromView = readTurn(m.view);
  // O servidor manda turnSeat/pendingSeats; a leitura pela visão fica só de reserva.
  const turn: Seat | null = m.turnSeat !== undefined ? m.turnSeat : fromView.turn;
  const active: Seat[] | null =
    m.pendingSeats && m.pendingSeats.length
      ? m.pendingSeats
      : m.turnSeat !== undefined
        ? m.turnSeat === null
          ? []
          : [m.turnSeat]
        : fromView.active;
  const known = active !== null;
  const activeKey = m.status !== "active" ? "" : known ? active.join(",") : "0,1";
  const activeSeats = useMemo<Seat[]>(
    () => (activeKey ? (activeKey.split(",").map(Number) as Seat[]) : []),
    [activeKey],
  );

  const readClock = useCallback(
    (now: number): ClockReading => {
      const deadline = msUntilDeadline(m.turnDeadline, now + offset);
      // Sem saber de quem é a vez, não dá para atribuir o prazo: relógios parados.
      const running = known ? activeSeats : [];
      const ms: [number | null, number | null] = [null, null];
      for (const s of [0, 1] as Seat[]) {
        if (running.includes(s) && deadline !== null) ms[s] = deadline;
        else if (m.clocksMs) {
          const base = m.clocksMs[s];
          ms[s] = running.includes(s) ? Math.max(0, base - (now - receivedAt.current.at)) : base;
        }
      }
      return { ms, running };
    },
    [m.turnDeadline, m.clocksMs, known, activeSeats, offset],
  );

  const players = useMemo<[PlayerInfo, PlayerInfo] | null>(
    () =>
      m.players
        ? (m.players.map((p) => ({
            id: p.id,
            publicName: p.publicName,
            avatarId: p.avatarId,
            schoolName: p.schoolName,
            rating: p.rating,
          })) as [PlayerInfo, PlayerInfo])
        : null,
    [m.players],
  );

  // Os dois pediram revanche: o servidor criou a partida nova, vamos para ela.
  const offered = m.rematchOffers?.includes(seat) ?? false;
  const nextId = m.rematchMatchId ?? null;
  const onRematchRef = useRef(onRematch);
  onRematchRef.current = onRematch;
  useEffect(() => {
    if (offered && nextId) onRematchRef.current?.(nextId);
  }, [offered, nextId]);

  if (m.status === "error") {
    return (
      <main className="app-main">
        <div className="ms-center">
          <div className="stack" style={{ alignItems: "center", maxWidth: 420 }}>
            <WifiSlash size={44} />
            <p className="muted">
              {m.error === "unavailable"
                ? t("match.queue.unavailable")
                : t(`online.errors.${m.error ?? ""}`, { defaultValue: t("match.screen.error") })}
            </p>
            <div className="ch-actions">
              <button type="button" className="btn cw-press" onClick={onExit}>
                {t("match.result.back")}
              </button>
              <Link to="/jogar" className="btn primary cw-press">
                <Robot size={16} weight="bold" />
                {t("match.queue.playBot")}
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }
  if (m.status === "loading" || !load.definition) return <Loading />;

  const definition = load.definition;
  // Campos opcionais do sorteio verificável (backend pode ainda não entregar).
  const source: MatchSource = {
    status: m.status,
    seat,
    view: m.view,
    lastMove: null,
    turn,
    active: activeSeats,
    players,
    clockConfig: definition.clock,
    readClock,
    result: m.result,
    ratingDelta: m.ratingDelta,
    opponentConnected: m.opponentConnected,
    thinking: false,
    pending,
    moveError,
    moveErrorAt,
    error: m.error,
    fairness: { hash: m.seedHash ?? null, seed: m.seedRevealed ?? null },
    sendMove: (move) => {
      if (pendingRef.current) return;
      pendingRef.current = true;
      setPending(true);
      m.sendMove(move)
        .catch((e: unknown) => {
          const code = e instanceof Error ? e.message : "illegal_move";
          setMoveError(code);
          setMoveErrorAt((n) => n + 1);
          if (code !== "illegal_move")
            toast.error(t(`online.errors.${code}`, { defaultValue: t("match.screen.illegal") }));
        })
        .finally(() => {
          pendingRef.current = false;
          setPending(false);
        });
    },
    resign: () => void m.resign(),
    claimTimeout: () => void m.claimTimeout(),
    rematch: async () => {
      if (m.rematchMatchId) {
        onRematch?.(m.rematchMatchId);
        return;
      }
      const next = await m.offerRematch();
      if (next) onRematch?.(next.matchId);
      else toast(t("online.rematchWaiting"));
    },
  };
  return (
    <MatchScreen
      definition={definition}
      source={source}
      mode={m.mode ?? mode}
      gameName={t(`games.${definition.id}`)}
      onExit={onExit}
    />
  );
}
