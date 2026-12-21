// Motor da batalha naval (docs/arquitetura-partidas.md §3.4).
// TypeScript puro: roda no navegador (tabuleiro e bot) e no servidor (juiz).
// Sem React, sem Math.random, sem Date.now: toda a sorte vem de createRng(semente).
import { createRng } from "../rng";
import type { Rng } from "../rng";
import { IllegalMoveError } from "../types";
import type { GameEngine, GameResult, Seat } from "../types";

export const GRID = 10;
export const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"] as const;

export type ShipId = "porta-avioes" | "encouracado" | "cruzador" | "submarino" | "destroier";
export const FLEET: readonly { id: ShipId; size: number }[] = [
  { id: "porta-avioes", size: 5 },
  { id: "encouracado", size: 4 },
  { id: "cruzador", size: 3 },
  { id: "submarino", size: 3 },
  { id: "destroier", size: 2 },
];
export const SHIP_SIZE: Record<ShipId, number> = {
  "porta-avioes": 5,
  encouracado: 4,
  cruzador: 3,
  submarino: 3,
  destroier: 2,
};
export const TOTAL_SHIP_CELLS = FLEET.reduce((s, f) => s + f.size, 0);

export type Dir = "h" | "v";
/** x = coluna 0..9 (A–J), y = linha 0..9 (1–10). (x, y) é a ponta de cima/esquerda. */
export interface ShipPlacement {
  id: ShipId;
  x: number;
  y: number;
  dir: Dir;
}

export type NavalMove =
  { type: "place"; ships: ShipPlacement[] } | { type: "fire"; x: number; y: number };

/** Registro interno de um tiro. Só guarda o nome do navio quando ele afunda (o resto é segredo). */
export interface ShotRecord {
  x: number;
  y: number;
  hit: boolean;
  sunk?: ShipId;
}
export type ShotResult = "miss" | "hit" | "sunk";
export interface ShotView {
  x: number;
  y: number;
  result: ShotResult;
  ship?: ShipId;
}

export type NavalPhase = "setup" | "battle" | "over";

export interface NavalState {
  v: 1;
  seed: string;
  phase: NavalPhase;
  fleets: [ShipPlacement[] | null, ShipPlacement[] | null];
  /** shots[s] = tiros disparados PELO jogador s na frota do outro */
  shots: [ShotRecord[], ShotRecord[]];
  turn: Seat | null;
  firstSeat: Seat;
  timeouts: [number, number];
  result: GameResult | null;
  moveNo: number;
  lastShot: ({ by: Seat } & ShotView) | null;
}

export interface NavalView {
  game: "batalha-naval";
  seat: Seat;
  phase: NavalPhase;
  turn: Seat | null;
  myFleet: ShipPlacement[] | null;
  placed: [boolean, boolean];
  /** meus tiros na frota do adversário */
  myShots: ShotView[];
  /** tiros do adversário na minha frota */
  incoming: ShotView[];
  /** navios do adversário já afundados (posição revelada) */
  sunkEnemy: ShipPlacement[];
  /** meus navios já afundados */
  sunkMine: ShipId[];
  /** frota do adversário: só aparece quando a partida acaba */
  opponentFleet: ShipPlacement[] | null;
  lastShot: ({ by: Seat } & ShotView) | null;
  firstSeat: Seat | null;
  timeouts: [number, number];
  result: GameResult | null;
  moveNo: number;
}

/** Na 3ª vez que o tempo do tiro esgota o jogador perde; nas duas primeiras o motor atira por ele. */
export const MAX_TIMEOUTS = 3;

function other(s: Seat): Seat {
  return s === 0 ? 1 : 0;
}

export function shipCells(p: ShipPlacement): [number, number][] {
  const size = SHIP_SIZE[p.id];
  const out: [number, number][] = [];
  for (let i = 0; i < size; i++) out.push(p.dir === "h" ? [p.x + i, p.y] : [p.x, p.y + i]);
  return out;
}

export function cellLabel(x: number, y: number): string {
  return `${COLS[x] ?? "?"}${y + 1}`;
}

export type FleetError =
  "fleet-size" | "fleet-ids" | "out-of-bounds" | "overlap" | "touching" | "bad-ship";

/** Valida um navio contra os já aceitos. Devolve o erro ou null. */
export function shipProblem(p: ShipPlacement, others: readonly ShipPlacement[]): FleetError | null {
  if (!SHIP_SIZE[p.id]) return "bad-ship";
  const cells = shipCells(p);
  for (const [x, y] of cells) if (x < 0 || y < 0 || x >= GRID || y >= GRID) return "out-of-bounds";
  let touching = false;
  for (const o of others) {
    if (o.id === p.id) continue;
    for (const [ox, oy] of shipCells(o)) {
      for (const [x, y] of cells) {
        if (x === ox && y === oy) return "overlap";
        if (Math.abs(x - ox) <= 1 && Math.abs(y - oy) <= 1) touching = true;
      }
    }
  }
  return touching ? "touching" : null;
}

export function validateFleet(ships: readonly ShipPlacement[]): FleetError | null {
  if (ships.length !== FLEET.length) return "fleet-size";
  const ids = new Set(ships.map((s) => s.id));
  if (ids.size !== FLEET.length || FLEET.some((f) => !ids.has(f.id))) return "fleet-ids";
  for (let i = 0; i < ships.length; i++) {
    const err = shipProblem(ships[i]!, ships.slice(0, i));
    if (err) return err;
  }
  return null;
}

/** Frota aleatória válida (navios não se encostam). Determinística a partir do rng. */
export function randomFleet(
  rng: Rng,
  bias?: (p: ShipPlacement, placed: ShipPlacement[]) => number,
): ShipPlacement[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const placed: ShipPlacement[] = [];
    let ok = true;
    for (const f of FLEET) {
      const options: ShipPlacement[] = [];
      for (const dir of ["h", "v"] as Dir[]) {
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            const p: ShipPlacement = { id: f.id, x, y, dir };
            if (!shipProblem(p, placed)) options.push(p);
          }
        }
      }
      if (!options.length) {
        ok = false;
        break;
      }
      if (bias) {
        let total = 0;
        const w = options.map((o) => {
          const v = Math.max(0.0001, bias(o, placed));
          total += v;
          return v;
        });
        let r = rng.next() * total;
        let pick = options[options.length - 1]!;
        for (let i = 0; i < options.length; i++) {
          r -= w[i]!;
          if (r <= 0) {
            pick = options[i]!;
            break;
          }
        }
        placed.push(pick);
      } else {
        placed.push(options[rng.int(options.length)]!);
      }
    }
    if (ok && !validateFleet(placed)) return placed;
  }
  // Inalcançável na prática; frota fixa válida como reserva.
  return [
    { id: "porta-avioes", x: 0, y: 0, dir: "h" },
    { id: "encouracado", x: 0, y: 2, dir: "h" },
    { id: "cruzador", x: 0, y: 4, dir: "h" },
    { id: "submarino", x: 0, y: 6, dir: "h" },
    { id: "destroier", x: 0, y: 8, dir: "h" },
  ];
}

function cloneState(s: NavalState): NavalState {
  return {
    ...s,
    fleets: [
      s.fleets[0] ? s.fleets[0].map((p) => ({ ...p })) : null,
      s.fleets[1] ? s.fleets[1].map((p) => ({ ...p })) : null,
    ],
    shots: [s.shots[0].map((r) => ({ ...r })), s.shots[1].map((r) => ({ ...r }))],
    timeouts: [s.timeouts[0], s.timeouts[1]],
    lastShot: s.lastShot ? { ...s.lastShot } : null,
  };
}

function shotView(r: ShotRecord): ShotView {
  return r.sunk
    ? { x: r.x, y: r.y, result: "sunk", ship: r.sunk }
    : { x: r.x, y: r.y, result: r.hit ? "hit" : "miss" };
}

function sunkShips(
  fleet: readonly ShipPlacement[] | null,
  shots: readonly ShotRecord[],
): ShipPlacement[] {
  if (!fleet) return [];
  const hit = new Set(shots.filter((s) => s.hit).map((s) => s.y * GRID + s.x));
  return fleet.filter((p) => shipCells(p).every(([x, y]) => hit.has(y * GRID + x)));
}

function parseInt09(v: unknown, code: string): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v >= GRID)
    throw new IllegalMoveError(code);
  return v;
}

function parseMove(raw: unknown): NavalMove {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new IllegalMoveError("bad-move");
  const r = raw as { type?: unknown; x?: unknown; y?: unknown; ships?: unknown };
  if (r.type === "fire") {
    return { type: "fire", x: parseInt09(r.x, "bad-cell"), y: parseInt09(r.y, "bad-cell") };
  }
  if (r.type === "place") {
    if (!Array.isArray(r.ships) || r.ships.length !== FLEET.length)
      throw new IllegalMoveError("fleet-size");
    const ships: ShipPlacement[] = r.ships.map((s: unknown) => {
      if (!s || typeof s !== "object" || Array.isArray(s)) throw new IllegalMoveError("bad-ship");
      const o = s as { id?: unknown; x?: unknown; y?: unknown; dir?: unknown };
      if (typeof o.id !== "string" || !Object.prototype.hasOwnProperty.call(SHIP_SIZE, o.id)) {
        throw new IllegalMoveError("bad-ship");
      }
      if (o.dir !== "h" && o.dir !== "v") throw new IllegalMoveError("bad-dir");
      return {
        id: o.id as ShipId,
        x: parseInt09(o.x, "out-of-bounds"),
        y: parseInt09(o.y, "out-of-bounds"),
        dir: o.dir,
      };
    });
    return { type: "place", ships };
  }
  throw new IllegalMoveError("bad-move-type");
}

function autoFleet(state: NavalState, seat: Seat, tag: string): ShipPlacement[] {
  return randomFleet(createRng(`${state.seed}|naval|auto-fleet|${seat}|${tag}`));
}

function unshotCells(state: NavalState, seat: Seat): [number, number][] {
  const shot = new Set(state.shots[seat].map((s) => s.y * GRID + s.x));
  const out: [number, number][] = [];
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) if (!shot.has(y * GRID + x)) out.push([x, y]);
  return out;
}

function setFleet(s: NavalState, seat: Seat, ships: ShipPlacement[]): void {
  // Guarda na ordem canônica da frota.
  s.fleets[seat] = FLEET.map((f) => ({ ...ships.find((p) => p.id === f.id)! }));
  if (s.fleets[0] && s.fleets[1]) {
    s.phase = "battle";
    s.turn = s.firstSeat;
  }
}

function applyMove(state: NavalState, seat: Seat, rawMove: NavalMove): NavalState {
  if (state.result || state.phase === "over") throw new IllegalMoveError("game-over");
  if (seat !== 0 && seat !== 1) throw new IllegalMoveError("bad-seat");
  const move = parseMove(rawMove);
  if (move.type === "place") {
    if (state.phase !== "setup") throw new IllegalMoveError("not-setup-phase");
    if (state.fleets[seat]) throw new IllegalMoveError("fleet-already-placed");
    const err = validateFleet(move.ships);
    if (err) throw new IllegalMoveError(err);
    const s = cloneState(state);
    setFleet(s, seat, move.ships);
    s.moveNo++;
    return s;
  }
  if (state.phase !== "battle") throw new IllegalMoveError("not-battle-phase");
  if (state.turn !== seat) throw new IllegalMoveError("not-your-turn");
  if (state.shots[seat].some((r) => r.x === move.x && r.y === move.y))
    throw new IllegalMoveError("already-shot");
  const s = cloneState(state);
  const enemy = s.fleets[other(seat)]!;
  const target = enemy.find((p) => shipCells(p).some(([x, y]) => x === move.x && y === move.y));
  const rec: ShotRecord = { x: move.x, y: move.y, hit: !!target };
  s.shots[seat].push(rec);
  if (target) {
    const hits = new Set(s.shots[seat].filter((r) => r.hit).map((r) => r.y * GRID + r.x));
    if (shipCells(target).every(([x, y]) => hits.has(y * GRID + x))) rec.sunk = target.id;
  }
  s.lastShot = { by: seat, ...shotView(rec) };
  s.moveNo++;
  const sunkCount: [number, number] = [
    sunkShips(s.fleets[1], s.shots[0]).length,
    sunkShips(s.fleets[0], s.shots[1]).length,
  ];
  if (sunkCount[seat] === FLEET.length) {
    s.phase = "over";
    s.turn = null;
    s.result = { winner: seat, reason: "fleet-sunk", score: sunkCount };
    return s;
  }
  // Regra clássica: um tiro por vez, mesmo acertando.
  s.turn = other(seat);
  return s;
}

function end(state: NavalState, loser: Seat, reason: string): NavalState {
  const s = cloneState(state);
  s.phase = "over";
  s.turn = null;
  s.result = {
    winner: other(loser),
    reason,
    score: [sunkShips(s.fleets[1], s.shots[0]).length, sunkShips(s.fleets[0], s.shots[1]).length],
  };
  return s;
}

export const engine: GameEngine<NavalState, NavalMove, NavalView> = {
  id: "batalha-naval",
  init(seed) {
    return {
      v: 1,
      seed: String(seed),
      phase: "setup",
      fleets: [null, null],
      shots: [[], []],
      turn: null,
      // Quem dá o primeiro tiro é sorteado pela semente.
      firstSeat: createRng(`${seed}|naval|first`).int(2) as Seat,
      timeouts: [0, 0],
      result: null,
      moveNo: 0,
      lastShot: null,
    };
  },
  turn(state) {
    return state.phase === "battle" && !state.result ? state.turn : null;
  },
  pendingSeats(state) {
    if (state.result) return [];
    if (state.phase === "setup") return ([0, 1] as Seat[]).filter((s) => !state.fleets[s]);
    if (state.phase === "battle" && state.turn !== null) return [state.turn];
    return [];
  },
  legalMoves(state, seat) {
    if (state.result) return [];
    if (state.phase === "setup") {
      // Não dá para listar todas as frotas possíveis: devolve uma sugestão válida.
      return state.fleets[seat]
        ? []
        : [{ type: "place", ships: autoFleet(state, seat, "suggest") }];
    }
    if (state.phase !== "battle" || state.turn !== seat) return [];
    return unshotCells(state, seat).map(([x, y]) => ({ type: "fire" as const, x, y }));
  },
  applyMove,
  forfeit(state, seat, reason) {
    if (state.result) return state;
    if (reason === "timeout") {
      if (state.phase === "setup") {
        // Tempo de posicionar acabou: a frota é posicionada sozinha (não perde a partida).
        if (state.fleets[seat]) return state;
        const s = cloneState(state);
        setFleet(s, seat, autoFleet(state, seat, "timeout"));
        return s;
      }
      if (state.turn !== seat) return state;
      const used = state.timeouts[seat] + 1;
      if (used < MAX_TIMEOUTS) {
        const cells = unshotCells(state, seat);
        const [x, y] =
          cells[createRng(`${state.seed}|naval|auto-shot|${state.moveNo}`).int(cells.length)]!;
        const next = applyMove(state, seat, { type: "fire", x, y });
        const t: [number, number] = [next.timeouts[0], next.timeouts[1]];
        t[seat] = used;
        return { ...next, timeouts: t };
      }
      const s = end(state, seat, "timeout");
      s.timeouts[seat] = used;
      return s;
    }
    return end(state, seat, reason);
  },
  result(state) {
    return state.result;
  },
  view(state, seat) {
    const opp = other(seat);
    const over = state.phase === "over" || !!state.result;
    return {
      game: "batalha-naval",
      seat,
      phase: state.phase,
      turn: state.phase === "battle" && !state.result ? state.turn : null,
      myFleet: state.fleets[seat] ? state.fleets[seat]!.map((p) => ({ ...p })) : null,
      placed: [!!state.fleets[0], !!state.fleets[1]],
      myShots: state.shots[seat].map(shotView),
      incoming: state.shots[opp].map(shotView),
      sunkEnemy: sunkShips(state.fleets[opp], state.shots[seat]).map((p) => ({ ...p })),
      sunkMine: sunkShips(state.fleets[seat], state.shots[opp]).map((p) => p.id),
      opponentFleet: over && state.fleets[opp] ? state.fleets[opp]!.map((p) => ({ ...p })) : null,
      lastShot: state.lastShot ? { ...state.lastShot } : null,
      firstSeat: state.phase === "setup" ? null : state.firstSeat,
      timeouts: [state.timeouts[0], state.timeouts[1]],
      result: state.result ? { ...state.result } : null,
      moveNo: state.moveNo,
    };
  },
  parseMove,
};
