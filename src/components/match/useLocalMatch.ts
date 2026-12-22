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
import { createRng } from "@/games/rng";
import { pickPersona, thinkTimeMs, type Persona, type ThinkGame } from "@/games/persona";

/** Tempo por jogada do humano contra o computador (jogos com relógio por jogada): mais folgado. */
export const LOCAL_MOVE_MS = 60_000;

/** Contra o computador: xadrez/damas (Fischer) ficam sem relógio; por jogada vira 60 s. */
export function localClockConfig(config: GameDefinition["clock"]): GameDefinition["clock"] | null {
  if (config.kind === "fischer") return null;
  return { ...config, moveMs: Math.max(LOCAL_MOVE_MS, config.moveMs) };
}

function thinkGame(id: string): ThinkGame {
  if (id === "xadrez" || id === "damas" || id === "domino" || id === "batalha-naval") return id;
  if (id.startsWith("truco")) return "truco";
  return "outro";
}

/** Pistas de complexidade a partir da visão do bot (duck typing; sem importar motores). */
function thinkHints(game: ThinkGame, view: unknown, legal: unknown[], move: unknown) {
  const v = (view ?? {}) as { history?: unknown[]; fen?: unknown; pending?: unknown };
  const hist = Array.isArray(v.history) ? v.history.length : 0;
  const out = { book: false, obvious: false, critical: false };
  if (game === "xadrez") {
    out.book = hist < 8;
    out.critical = legal.length <= 5 || (typeof v.fen === "string" && hist > 50);
    const m = move as { to?: string } | null;
    const fen = typeof v.fen === "string" ? v.fen : "";
    const last = Array.isArray(v.history) ? (v.history[hist - 1] as { to?: string } | undefined) : undefined;
    // recaptura na casa onde o adversário acabou de capturar/jogar: resposta "óbvia", rápida
    if (m?.to && fen && pieceAt(fen, m.to) && last?.to === m.to) out.obvious = true;
  } else if (game === "damas") {
    out.book = hist < 6;
    const jumps = legal.filter((l) => {
      const p = (l as { path?: string[] }).path ?? [];
      return p.length > 2 || (p.length === 2 && Math.abs(p[0]!.charCodeAt(0) - p[1]!.charCodeAt(0)) === 2);
    });
    out.obvious = jumps.length > 0 && jumps.length <= 2;
    out.critical = !out.obvious && legal.length <= 3;
  } else if (game === "truco") {
    out.critical = v.pending != null;
  } else if (game === "domino") {
    out.obvious = legal.length === 2;
  }
  return out;
}

function pieceAt(fen: string, sq: string): boolean {
  const rows = fen.split(" ")[0]!.split("/");
  const row = rows[8 - Number(sq[1])] ?? "";
  const file = sq.charCodeAt(0) - 97;
  let f = 0;
  for (const ch of row) {
    if (/\d/.test(ch)) f += Number(ch);
    else {
      if (f === file) return true;
      f++;
    }
  }
  return false;
}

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
  /** Atraso do bot (ms) em [mín, máx], no lugar do tempo humano. Use [0, 0] nos testes. */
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
  /** Personalidade sorteada do computador nesta partida */
  persona: Persona;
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
        clock: createClock(localClockConfig(definition.clock) ?? definition.clock),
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

  const noClock = localClockConfig(definition.clock) === null;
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
    const fixed = optsRef.current.botDelay;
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
        const legal = definition.engine.legalMoves(coreRef.current.state, botSeat) as unknown[];
        const game = thinkGame(definition.id);
        const persona = pickPersona(core.seed);
        const rng = createRng(`${botSeed}:think`);
        const target = fixed
          ? fixed[0] + (fixed[1] > fixed[0] ? randomInt(fixed[1] - fixed[0] + 1) : 0)
          : thinkTimeMs({
              game,
              level,
              persona,
              legalCount: legal.length,
              moveIndex: Math.floor(core.version / 2),
              bluffing: game === "truco" && rng.next() < persona.bluff * 0.25,
              rng,
              ...thinkHints(game, view, legal, move),
            });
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
    if (core.status !== "active" || noClock) return;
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
  }, [core.status, core.clock, core.gen, commit, definition, noClock]);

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
  const persona = useMemo(() => pickPersona(core.seed), [core.seed]);
  const botBase = options.botPlayer;
  const botP = useMemo(
    () => (botBase ? { ...botBase, publicName: persona.name } : botBase),
    [botBase, persona],
  );
  const players = useMemo<[PlayerInfo, PlayerInfo] | null>(() => {
    if (!human || !botP) return null;
    return core.seat === 0 ? [human, botP] : [botP, human];
  }, [human, botP, core.seat]);

  const clock = core.clock;
  const readClock = useCallback(
    (t: number) => {
      if (noClock) return { ms: [null, null] as [null, null], running: [] as Seat[] };
      // só o humano tem tempo contra o computador
      const ms: [number | null, number | null] = [remainingMs(clock, 0, t), remainingMs(clock, 1, t)];
      ms[botSeat] = null;
      return { ms, running: clock.running.filter((s) => s !== botSeat) };
    },
    [clock, noClock, botSeat],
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
    clockConfig: localClockConfig(definition.clock) ?? definition.clock,
    persona,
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
