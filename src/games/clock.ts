// Relógio das partidas (docs/arquitetura-partidas.md §2.8). Lógica pura: sem React, sem Date.now.
// Quem usa passa o "agora" (ms). O mesmo código serve para o modo local (contra o computador)
// e para mostrar a contagem no modo online (lá o servidor é o juiz do tempo).
import type { GameDefinition, Seat } from "./types";

export type ClockConfig = GameDefinition["clock"];

export interface ClockState {
  config: ClockConfig;
  /** Tempo restante de cada assento no instante `since` (para quem está correndo) ou congelado (para quem está parado). */
  bankMs: [number, number];
  /** Assentos com o relógio correndo agora. Fases simultâneas (posicionar navios) têm os dois. */
  running: Seat[];
  /** Instante (ms) em que os relógios de `running` começaram a correr. */
  since: number | null;
  /** Fase simultânea (usa setupMs no relógio por jogada). */
  setup: boolean;
}

const SEATS: Seat[] = [0, 1];

function freshBank(config: ClockConfig, setup: boolean): number {
  if (config.kind === "fischer") return config.initialMs;
  return setup && config.setupMs ? config.setupMs : config.moveMs;
}

/** Cria o relógio parado, com o tempo inicial dos dois lados. */
export function createClock(config: ClockConfig): ClockState {
  const ms = freshBank(config, false);
  return { config, bankMs: [ms, ms], running: [], since: null, setup: false };
}

/** Tempo restante de `seat` no instante `now` (nunca negativo). */
export function remainingMs(clock: ClockState, seat: Seat, now: number): number {
  const bank = clock.bankMs[seat];
  if (!clock.running.includes(seat) || clock.since === null) return Math.max(0, bank);
  return Math.max(0, bank - Math.max(0, now - clock.since));
}

/** Os dois tempos restantes no instante `now`. */
export function snapshotMs(clock: ClockState, now: number): [number, number] {
  return [remainingMs(clock, 0, now), remainingMs(clock, 1, now)];
}

/** Congela os tempos no instante `now` (pausa). */
function settle(clock: ClockState, now: number): [number, number] {
  return snapshotMs(clock, now);
}

/**
 * Liga o relógio para os assentos que precisam agir.
 * `simultaneous` = fase em que os dois agem ao mesmo tempo (ex.: posicionar a frota).
 */
export function startClock(
  clock: ClockState,
  active: Seat[],
  now: number,
  simultaneous = false,
): ClockState {
  const bank = settle(clock, now);
  const next: [number, number] = [bank[0], bank[1]];
  for (const s of active) {
    if (clock.config.kind === "per-move") next[s] = freshBank(clock.config, simultaneous);
  }
  return { ...clock, bankMs: next, running: [...active], since: now, setup: simultaneous };
}

/**
 * Registra que `mover` jogou no instante `now` e liga o relógio de quem age em seguida.
 * - Fischer: desconta o tempo gasto e soma o incremento de quem jogou.
 * - Por jogada: quem jogou para; quem passa a agir recebe o tempo cheio da jogada.
 * - Quem já estava correndo e continua precisando agir (fase simultânea) NÃO é reiniciado.
 */
export function applyMoveToClock(
  clock: ClockState,
  mover: Seat,
  active: Seat[],
  now: number,
  simultaneous = false,
): ClockState {
  const bank = settle(clock, now);
  const next: [number, number] = [bank[0], bank[1]];
  const config = clock.config;
  if (config.kind === "fischer" && clock.running.includes(mover)) next[mover] += config.incrementMs;
  const phaseChanged = simultaneous !== clock.setup;
  for (const s of SEATS) {
    if (!active.includes(s)) continue;
    const continuing = clock.running.includes(s) && s !== mover && !phaseChanged;
    if (!continuing && config.kind === "per-move") next[s] = freshBank(config, simultaneous);
  }
  if (config.kind === "per-move") {
    for (const s of SEATS) if (!active.includes(s)) next[s] = freshBank(config, simultaneous);
  }
  return { ...clock, bankMs: next, running: [...active], since: now, setup: simultaneous };
}

/** Para tudo (fim de partida). */
export function stopClock(clock: ClockState, now: number): ClockState {
  return { ...clock, bankMs: settle(clock, now), running: [], since: null };
}

/** Primeiro assento cujo tempo acabou (ou null). */
export function expiredSeat(clock: ClockState, now: number): Seat | null {
  for (const s of clock.running) if (remainingMs(clock, s, now) <= 0) return s;
  return null;
}

/** Quanto tempo falta até alguém zerar (para agendar a próxima checagem). */
export function msUntilExpiry(clock: ClockState, now: number): number | null {
  if (!clock.running.length) return null;
  return Math.min(...clock.running.map((s) => remainingMs(clock, s, now)));
}

/** Tempo restante até um prazo ISO vindo do servidor (modo online). */
export function msUntilDeadline(deadlineIso: string | null, now: number): number | null {
  if (!deadlineIso) return null;
  const t = Date.parse(deadlineIso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, t - now);
}

/** "4:59", "0:09"; abaixo de 10 s com décimos ("9.4") quando `tenths`. */
export function formatClock(ms: number, tenths = false): string {
  const safe = Math.max(0, ms);
  if (tenths && safe < 10_000) {
    const d = Math.floor(safe / 100);
    return `${Math.floor(d / 10)}.${d % 10}`;
  }
  const total = Math.ceil(safe / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Texto curto do controle de tempo para o saguão: "5+3", "30 s". */
export function describeClock(config: ClockConfig): string {
  if (config.kind === "fischer")
    return `${Math.round(config.initialMs / 60_000)}+${Math.round(config.incrementMs / 1000)}`;
  return `${Math.round(config.moveMs / 1000)} s`;
}

/** Nível de alerta para pintar o relógio. */
export function clockAlert(ms: number, config: ClockConfig): "ok" | "low" | "critical" {
  if (ms <= 10_000) return "critical";
  const low = config.kind === "fischer" ? 30_000 : Math.min(15_000, config.moveMs * 0.6);
  return ms <= low ? "low" : "ok";
}
