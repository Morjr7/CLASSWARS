// Relógio do juiz (docs §2.6 item 4 e §2.8). Lógica pura: recebe "agora" em ms.
// Fischer (xadrez, damas): cada assento tem um banco de tempo; ao jogar, desconta o tempo gasto e soma o incremento.
// Por jogada (dominó, truco, batalha naval): prazo fixo por jogada; fase simultânea (posicionar frota) usa setupMs.
import type { Seat } from "@/games/types";
import { DEADLINE_GRACE_MS, DISCONNECTS_BEFORE_SHORT_WINDOW, RECONNECT_MS, RECONNECT_MS_AFTER_LIMIT, type ServerClock } from "./config";

export interface TurnInfo {
  /** De quem é a vez (null em fase simultânea ou fim). */
  turnSeat: Seat | null;
  /** Quem ainda precisa agir (fase simultânea: os dois; vez normal: [turnSeat]). */
  pendingSeats: Seat[];
  finished: boolean;
}

export interface ClockSnapshot {
  turnStartedAt: number;
  phaseStartedAt: number;
  deadline: number | null;
  /** Fischer: banco de cada assento no início da vez atual. Por jogada: null. */
  clocksMs: [number, number] | null;
}

export function isSimultaneous(t: TurnInfo): boolean {
  return !t.finished && t.turnSeat === null && t.pendingSeats.length > 0;
}

/** Relógio no início da partida. */
export function initialClock(clock: ServerClock, turn: TurnInfo, now: number): ClockSnapshot {
  if (clock.kind === "fischer") {
    const clocks: [number, number] = [clock.initialMs, clock.initialMs];
    const seat = turn.turnSeat ?? turn.pendingSeats[0] ?? null;
    return { turnStartedAt: now, phaseStartedAt: now, clocksMs: clocks, deadline: seat === null ? null : now + clocks[seat] };
  }
  const ms = isSimultaneous(turn) ? clock.setupMs ?? clock.moveMs : clock.moveMs;
  return { turnStartedAt: now, phaseStartedAt: now, clocksMs: null, deadline: turn.finished ? null : now + ms };
}

/** Passou do prazo (com tolerância de rede)? */
export function isPastDeadline(deadline: number | null, now: number, grace = DEADLINE_GRACE_MS): boolean {
  return deadline !== null && now > deadline + grace;
}

export interface AfterMove {
  /** O assento que jogou estourou o tempo: o lance não vale, aplica-se o tempo esgotado. */
  timedOut: boolean;
  next: ClockSnapshot;
}

/** Calcula o relógio depois que `mover` jogou em `now`, levando a partida para `nextTurn`. */
export function clockAfterMove(
  clock: ServerClock,
  prev: ClockSnapshot,
  prevTurn: TurnInfo,
  mover: Seat,
  nextTurn: TurnInfo,
  now: number,
): AfterMove {
  if (clock.kind === "fischer") {
    const clocks: [number, number] = prev.clocksMs ? [prev.clocksMs[0], prev.clocksMs[1]] : [clock.initialMs, clock.initialMs];
    const used = Math.max(0, now - prev.turnStartedAt);
    const left = clocks[mover] - used;
    if (left + DEADLINE_GRACE_MS <= 0) {
      return { timedOut: true, next: prev };
    }
    clocks[mover] = Math.max(0, left) + clock.incrementMs;
    if (nextTurn.finished) return { timedOut: false, next: { turnStartedAt: now, phaseStartedAt: now, clocksMs: clocks, deadline: null } };
    const seat = nextTurn.turnSeat ?? nextTurn.pendingSeats[0] ?? null;
    return {
      timedOut: false,
      next: { turnStartedAt: now, phaseStartedAt: now, clocksMs: clocks, deadline: seat === null ? null : now + clocks[seat] },
    };
  }
  if (isPastDeadline(prev.deadline, now)) return { timedOut: true, next: prev };
  if (nextTurn.finished) return { timedOut: false, next: { turnStartedAt: now, phaseStartedAt: prev.phaseStartedAt, clocksMs: null, deadline: null } };
  const wasSim = isSimultaneous(prevTurn);
  const isSim = isSimultaneous(nextTurn);
  if (wasSim && isSim) {
    // um já posicionou, o outro ainda não: o prazo da fase continua o mesmo
    return { timedOut: false, next: { ...prev, turnStartedAt: now } };
  }
  if (isSim) {
    const ms = clock.setupMs ?? clock.moveMs;
    return { timedOut: false, next: { turnStartedAt: now, phaseStartedAt: now, clocksMs: null, deadline: now + ms } };
  }
  return { timedOut: false, next: { turnStartedAt: now, phaseStartedAt: wasSim ? now : prev.phaseStartedAt, clocksMs: null, deadline: now + clock.moveMs } };
}

/**
 * Quem estourou o tempo agora. [] = ninguém. Dois assentos = os dois deixaram passar a fase simultânea
 * (a partida é cancelada sem vencedor).
 */
export function timedOutSeats(turn: TurnInfo, deadline: number | null, now: number): Seat[] {
  if (turn.finished || !isPastDeadline(deadline, now)) return [];
  if (turn.turnSeat !== null) return [turn.turnSeat];
  return [...turn.pendingSeats];
}

/** Janela de reconexão do assento (docs §2.8: 60 s; depois de 2 desconexões, 20 s). */
export function reconnectWindowMs(disconnects: number): number {
  return disconnects >= DISCONNECTS_BEFORE_SHORT_WINDOW ? RECONNECT_MS_AFTER_LIMIT : RECONNECT_MS;
}

/** O assento sumiu (sem sinal de vida) por mais tempo que a janela de reconexão? */
export function isAbandoned(lastSeenAt: number, disconnects: number, now: number): boolean {
  return now - lastSeenAt > reconnectWindowMs(disconnects);
}

/** Tempo restante (ms) de cada assento AGORA, para mostrar. */
export function liveClocks(snap: ClockSnapshot, turn: TurnInfo, now: number): [number, number] | null {
  if (!snap.clocksMs) return null;
  const out: [number, number] = [snap.clocksMs[0], snap.clocksMs[1]];
  if (turn.turnSeat !== null && !turn.finished) out[turn.turnSeat] = Math.max(0, out[turn.turnSeat] - (now - snap.turnStartedAt));
  return out;
}
