// Partida contra o computador rodando 100% no navegador (sem backend, não vale ranking).
// Usa o mesmo motor e o mesmo bot do jogo; o bot só recebe a VISÃO dele (não trapaceia).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BotLevel, GameDefinition, GameResult, Seat } from "@/games/types";
import { IllegalMoveError } from "@/games/types";
import {
  applyMoveToClock,
  createClock,
  expiredSeat,
  msUntilExpiry,
  remainingMs,
  startClock,
  stopClock,
  type ClockState,
} from "@/games/clock";
import type { MatchSource, MatchStatus, PlayerInfo } from "./types";

/** Atraso "humano" do bot por nível (ms). Os mais fortes "pensam" um pouco mais. */
export const BOT_DELAY: Record<BotLevel, [number, number]> = {
  facil: [300, 700],
  medio: [450, 950],
  dificil: [650, 1200],
};

/** Semente local com gerador criptográfico do navegador. */
export function randomSeed(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return (buf[0] as number) % max;
}

export interface LocalMatchOptions {
  /** Meu assento. Padrão: sorteado. */
  seat?: Seat;
  seed?: string;
  /** Opções repassadas a engine.init */
  initOptions?: Record<string, unknown>;
  /** Atraso do bot (ms) em [mín, máx]. Use [0, 0] nos testes. */
  botDelay?: [number, number];
  /** Começa a valer sem esperar begin() (testes). */
  autoStart?: boolean;
  /** Relógio injetável (testes). */
  now?: () => number;
  human?: PlayerInfo;
  botPlayer?: PlayerInfo;
}

interface Core<S> {
  gen: number;
  seed: string;
  seat: Seat;
  state: S;
  clock: ClockState;
  status: MatchStatus;
  lastMove: unknown;
  moveError: string | null;
  moveErrorAt: number;
  version: number;
}

export function activeSeats<S>(
  def: GameDefinition<S>,
  state: S,
): { active: Seat[]; simultaneous: boolean } {
  if (def.engine.result(state) !== null) return { active: [], simultaneous: false };
  const turn = def.engine.turn(state);
  if (turn !== null) return { active: [turn], simultaneous: false };
  const pending = def.engine.pendingSeats?.(state) ?? [];
  return { active: pending, simultaneous: pending.length > 0 };
}

export interface LocalMatch extends MatchSource {
  seed: string;
  legalMoves: unknown[];
  /** Nova partida (troca os lados). */
  rematch(): void;
}

export function useLocalMatch<S, M, V>(
  definition: GameDefinition<S, M, V>,
  level: BotLevel,
  options: LocalMatchOptions = {},
): LocalMatch {
  const now = options.now ?? Date.now;
  const nowRef = useRef(now);
  nowRef.current = now;
  const optsRef = useRef(options);
  optsRef.current = options;

  const create = useCallback(
    (gen: number, seat: Seat, seed: string): Core<S> => {
      const state = definition.engine.init(seed, optsRef.current.initOptions);
      return {
        gen,
        seed,
        seat,
        state,
        clock: createClock(definition.clock),
        status: "waiting",
        lastMove: null,
        moveError: null,
        moveErrorAt: 0,
        version: 0,
      };
    },
    [definition],
  );

  const [core, setCore] = useState<Core<S>>(() => {
    const c = create(0, options.seat ?? (randomInt(2) as Seat), options.seed ?? randomSeed());
    return options.autoStart ? start(definition, c, now()) : c;
  });
  const coreRef = useRef(core);
  coreRef.current = core;

  // Trocou de jogo (outra definição): recomeça do zero.
  const defRef = useRef(definition);
  useEffect(() => {
    if (defRef.current === definition) return;
    defRef.current = definition;
    const c = create(coreRef.current.gen + 1, coreRef.current.seat, randomSeed());
    const next = optsRef.current.autoStart ? start(definition, c, nowRef.current()) : c;
    coreRef.current = next;
    setCore(next);
  }, [definition, create]);

  const commit = useCallback((updater: (c: Core<S>) => Core<S>) => {
    const next = updater(coreRef.current);
    if (next === coreRef.current) return;
    coreRef.current = next;
    setCore(next);
  }, []);

  /** Aplica a jogada de `seat`. Devolve o código do erro se for inválida. */
  const play = useCallback(
    (seat: Seat, move: unknown, gen: number): string | null => {
      let error: string | null = null;
      commit((c) => {
        if (c.gen !== gen || c.status !== "active") {
          error = "not-active";
          return c;
        }
        let state: S;
        try {
          const parsed = definition.engine.parseMove(move);
          state = definition.engine.applyMove(c.state, seat, parsed);
        } catch (e) {
          error = e instanceof IllegalMoveError ? e.code : "illegal";
          if (seat !== c.seat) return c;
          return { ...c, moveError: error, moveErrorAt: c.moveErrorAt + 1 };
        }
        return advance(definition, c, state, seat, move, nowRef.current());
      });
      return error;
    },
    [commit, definition],
  );

  const sendMove = useCallback(
    (move: unknown) => {
      const c = coreRef.current;
      play(c.seat, move, c.gen);
    },
    [play],
  );

  const resign = useCallback(() => {
    commit((c) => {
      if (c.status !== "active" && c.status !== "waiting") return c;
      const state = definition.engine.forfeit(c.state, c.seat, "resign");
      return {
        ...c,
        state,
        status: "finished",
        clock: stopClock(c.clock, nowRef.current()),
        version: c.version + 1,
      };
    });
  }, [commit, definition]);

  const begin = useCallback(() => {
    commit((c) => (c.status === "waiting" ? start(definition, c, nowRef.current()) : c));
  }, [commit, definition]);

  const rematch = useCallback(() => {
    const c = coreRef.current;
    const next = create(c.gen + 1, (1 - c.seat) as Seat, randomSeed());
    const started = optsRef.current.autoStart ? start(definition, next, nowRef.current()) : next;
    coreRef.current = started;
    setCore(started);
  }, [create, definition]);

  // ----- O computador joga -----
  const botSeat = (1 - core.seat) as Seat;
  const { active } = useMemo(() => activeSeats(definition, core.state), [definition, core.state]);
  const botMustAct = core.status === "active" && active.includes(botSeat);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    if (!botMustAct) return;
    let cancelled = false;
    const gen = core.gen;
    const started = nowRef.current();
    const [min, max] = optsRef.current.botDelay ?? BOT_DELAY[level];
    const target = min + (max > min ? randomInt(max - min + 1) : 0);
    setThinking(true);
    const view = definition.engine.view(core.state, botSeat);
    const botSeed = `${core.seed}:bot:${core.version}`;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const fallback = (): unknown => {
      const moves = definition.engine.legalMoves(coreRef.current.state, botSeat);
      return moves.length ? moves[randomInt(moves.length)] : null;
    };
    const finish = (move: unknown) => {
      if (cancelled) return;
      const cur = coreRef.current;
      if (cur.gen !== gen || cur.status !== "active") return;
      const err = move == null ? "no-move" : play(botSeat, move, gen);
      if (err) {
        // Bot devolveu jogada inválida: nunca trava a partida, joga uma válida qualquer.
        const alt = fallback();
        if (alt !== null) play(botSeat, alt, gen);
      }
      setThinking(false);
    };

    Promise.resolve()
      .then(() => definition.bot.chooseMove(view, botSeat, level, botSeed) as Promise<unknown>)
      .catch(() => fallback())
      .then((move) => {
        if (cancelled) return;
        const wait = Math.max(0, target - (nowRef.current() - started));
        timer = setTimeout(() => finish(move), wait);
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      setThinking(false);
    };
    // core.version muda a cada jogada: o bot recalcula a partir do estado novo.
  }, [botMustAct, core.gen, core.version, core.state, core.seed, botSeat, definition, level, play]);

  // ----- Tempo esgotado -----
  useEffect(() => {
    if (core.status !== "active") return;
    const wait = msUntilExpiry(core.clock, nowRef.current());
    if (wait === null) return;
    const gen = core.gen;
    const check = () => {
      commit((c) => {
        if (c.gen !== gen || c.status !== "active") return c;
        const seat = expiredSeat(c.clock, nowRef.current());
        if (seat === null) return { ...c, clock: { ...c.clock } }; // reagenda a checagem
        const state = definition.engine.forfeit(c.state, seat, "timeout");
        return {
          ...c,
          state,
          status: "finished",
          clock: stopClock(c.clock, nowRef.current()),
          version: c.version + 1,
        };
      });
    };
    const timer = setTimeout(check, Math.min(1000, Math.max(16, wait + 5)));
    return () => clearTimeout(timer);
  }, [core.status, core.clock, core.gen, commit, definition]);

  const result: GameResult | null = useMemo(
    () => definition.engine.result(core.state),
    [definition, core.state],
  );
  const view = useMemo(
    () => definition.engine.view(core.state, core.seat),
    [definition, core.state, core.seat],
  );
  const legalMoves = useMemo(
    () =>
      core.status === "active"
        ? (definition.engine.legalMoves(core.state, core.seat) as unknown[])
        : [],
    [definition, core.state, core.seat, core.status],
  );
  const turn = core.status === "finished" ? null : definition.engine.turn(core.state);

  const human = options.human;
  const botP = options.botPlayer;
  const players = useMemo<[PlayerInfo, PlayerInfo] | null>(() => {
    if (!human || !botP) return null;
    return core.seat === 0 ? [human, botP] : [botP, human];
  }, [human, botP, core.seat]);

  const clock = core.clock;
  const readClock = useCallback(
    (t: number) => ({
      ms: [remainingMs(clock, 0, t), remainingMs(clock, 1, t)] as [number, number],
      running: clock.running,
    }),
    [clock],
  );

  return {
    status: core.status,
    seat: core.seat,
    seed: core.seed,
    view,
    lastMove: core.lastMove,
    turn,
    active: core.status === "active" ? active : [],
    players,
    clockConfig: definition.clock,
    readClock,
    result,
    ratingDelta: null,
    opponentConnected: true,
    thinking: thinking && botMustAct,
    pending: false,
    moveError: core.moveError,
    moveErrorAt: core.moveErrorAt,
    error: null,
    legalMoves,
    sendMove,
    resign,
    begin,
    rematch,
  };
}

function start<S>(def: GameDefinition<S>, c: Core<S>, at: number): Core<S> {
  const { active, simultaneous } = activeSeats(def, c.state);
  return {
    ...c,
    status: "active",
    clock: startClock(c.clock, active, at, simultaneous),
    version: c.version + 1,
  };
}

function advance<S>(
  def: GameDefinition<S>,
  c: Core<S>,
  state: S,
  mover: Seat,
  move: unknown,
  at: number,
): Core<S> {
  const finished = def.engine.result(state) !== null;
  const { active, simultaneous } = activeSeats(def, state);
  // Jogadas de fase simultânea do computador (ex.: posição da frota) nunca viram "última jogada".
  const hidden = c.clock.setup && mover !== c.seat;
  return {
    ...c,
    state,
    status: finished ? "finished" : "active",
    clock: finished
      ? stopClock(c.clock, at)
      : applyMoveToClock(c.clock, mover, active, at, simultaneous),
    lastMove: hidden ? c.lastMove : move,
    moveError: null,
    version: c.version + 1,
  };
}
