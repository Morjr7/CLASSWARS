// Computador adversário da batalha naval. Só enxerga a VISÃO (nunca a frota do aluno).
// Tiro: mapa de densidade de probabilidade (conta todas as posições possíveis de cada navio
// que ainda flutua) + caçar/mirar. O difícil usa a regra "navios não se encostam" para
// descartar casas vizinhas de navios afundados e as diagonais de acertos.
import { createRng } from "../rng";
import type { Rng } from "../rng";
import type { BotLevel, GameBot, Seat } from "../types";
import { FLEET, GRID, SHIP_SIZE, randomFleet, shipCells } from "./engine";
import type { Dir, NavalMove, NavalView, ShipPlacement } from "./engine";

const idx = (x: number, y: number) => y * GRID + x;
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < GRID && y < GRID;

/** Posicionamento variado: às vezes nas bordas, às vezes espalhado, às vezes no meio. */
export function botFleet(rng: Rng, level: BotLevel): ShipPlacement[] {
  if (level === "facil") return randomFleet(rng);
  const style = rng.int(4);
  if (style === 0) return randomFleet(rng);
  if (style === 1) {
    // bordas
    return randomFleet(rng, (p) => {
      const cells = shipCells(p);
      const edge = cells.filter(
        ([x, y]) => x === 0 || y === 0 || x === GRID - 1 || y === GRID - 1,
      ).length;
      return 1 + edge * 3;
    });
  }
  if (style === 2) {
    // espalhado: longe dos navios já colocados
    return randomFleet(rng, (p, placed) => {
      if (!placed.length) return 1;
      let min = 99;
      for (const [x, y] of shipCells(p)) {
        for (const o of placed)
          for (const [ox, oy] of shipCells(o))
            min = Math.min(min, Math.abs(x - ox) + Math.abs(y - oy));
      }
      return min * min;
    });
  }
  // misto: navios grandes nas bordas, pequenos no meio (pega quem só caça nas bordas)
  return randomFleet(rng, (p) => {
    const cells = shipCells(p);
    const edge = cells.filter(
      ([x, y]) => x === 0 || y === 0 || x === GRID - 1 || y === GRID - 1,
    ).length;
    return SHIP_SIZE[p.id] >= 4 ? 1 + edge * 2 : 1 + (cells.length - edge);
  });
}

export interface Knowledge {
  shot: Set<number>;
  /** casas que com certeza não têm navio flutuando */
  empty: Set<number>;
  /** acertos de navios ainda não afundados */
  hits: [number, number][];
  remaining: number[];
}

export function knowledge(view: NavalView, useNoTouch: boolean): Knowledge {
  const shot = new Set<number>();
  const empty = new Set<number>();
  const sunkCells = new Set<number>();
  for (const p of view.sunkEnemy) for (const [x, y] of shipCells(p)) sunkCells.add(idx(x, y));
  const hits: [number, number][] = [];
  for (const s of view.myShots) {
    shot.add(idx(s.x, s.y));
    if (s.result === "miss") empty.add(idx(s.x, s.y));
    else if (!sunkCells.has(idx(s.x, s.y))) hits.push([s.x, s.y]);
  }
  for (const c of sunkCells) empty.add(c);
  if (useNoTouch) {
    for (const p of view.sunkEnemy) {
      for (const [x, y] of shipCells(p)) {
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            if (inside(x + dx, y + dy)) empty.add(idx(x + dx, y + dy));
      }
    }
    for (const [x, y] of hits) {
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const) {
        if (inside(x + dx, y + dy)) empty.add(idx(x + dx, y + dy));
      }
    }
  }
  const sunkIds = new Set(view.sunkEnemy.map((p) => p.id));
  const remaining = FLEET.filter((f) => !sunkIds.has(f.id)).map((f) => f.size);
  return { shot, empty, hits, remaining };
}

/** Mapa de densidade: para cada casa, quantas posições possíveis de navios a cobrem. */
export function densityMap(k: Knowledge, useNoTouch: boolean): number[] {
  const heat = new Array<number>(GRID * GRID).fill(0);
  const hitSet = new Set(k.hits.map(([x, y]) => idx(x, y)));
  const targetMode = k.hits.length > 0;
  for (const size of k.remaining) {
    for (const dir of ["h", "v"] as Dir[]) {
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const cells: number[] = [];
          let ok = true;
          for (let i = 0; i < size; i++) {
            const cx = dir === "h" ? x + i : x;
            const cy = dir === "h" ? y : y + i;
            if (!inside(cx, cy) || k.empty.has(idx(cx, cy))) {
              ok = false;
              break;
            }
            cells.push(idx(cx, cy));
          }
          if (!ok) continue;
          let covered = 0;
          for (const c of cells) if (hitSet.has(c)) covered++;
          if (useNoTouch && k.hits.length) {
            // um acerto encostado neste navio (fora dele) seria outro navio encostando: impossível
            const own = new Set(cells);
            let touches = false;
            for (const c of cells) {
              const cx = c % GRID;
              const cy = Math.floor(c / GRID);
              for (let dy = -1; dy <= 1 && !touches; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                  const n = idx(cx + dx, cy + dy);
                  if (inside(cx + dx, cy + dy) && !own.has(n) && hitSet.has(n)) {
                    touches = true;
                    break;
                  }
                }
              if (touches) break;
            }
            if (touches) continue;
          }
          if (targetMode && covered === 0) continue;
          const w = targetMode ? Math.pow(40, covered) : 1;
          for (const c of cells) if (!k.shot.has(c)) heat[c]! += w;
        }
      }
    }
  }
  return heat;
}

function pickMax(heat: number[], shot: Set<number>, rng: Rng): number {
  let best = -1;
  let bestVal = -1;
  let ties = 0;
  for (let i = 0; i < heat.length; i++) {
    if (shot.has(i)) continue;
    const v = heat[i]!;
    if (v > bestVal) {
      bestVal = v;
      best = i;
      ties = 1;
    } else if (v === bestVal) {
      ties++;
      if (rng.int(ties) === 0) best = i;
    }
  }
  return best;
}

function randomUnshot(shot: Set<number>, rng: Rng): number {
  const free: number[] = [];
  for (let i = 0; i < GRID * GRID; i++) if (!shot.has(i)) free.push(i);
  return free[rng.int(free.length)]!;
}

export function chooseShot(view: NavalView, level: BotLevel, rng: Rng): { x: number; y: number } {
  const noTouch = level === "dificil";
  const k = knowledge(view, noTouch);
  let cell: number;
  if (level === "facil") {
    const neighbors: number[] = [];
    for (const [x, y] of k.hits) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        if (inside(x + dx, y + dy) && !k.shot.has(idx(x + dx, y + dy)))
          neighbors.push(idx(x + dx, y + dy));
      }
    }
    cell =
      neighbors.length && rng.next() < 0.7
        ? neighbors[rng.int(neighbors.length)]!
        : randomUnshot(k.shot, rng);
  } else if (level === "medio" && k.hits.length === 0 && rng.next() < 0.15) {
    cell = randomUnshot(k.shot, rng);
  } else {
    const heat = densityMap(k, noTouch);
    cell = pickMax(heat, k.shot, rng);
    if (cell < 0 || heat[cell] === 0) {
      // conhecimento incoerente (não deveria acontecer): cai para o mapa sem a regra de encostar
      const loose = knowledge(view, false);
      const h2 = densityMap(loose, false);
      cell = pickMax(h2, loose.shot, rng);
      if (cell < 0) cell = randomUnshot(k.shot, rng);
    }
  }
  return { x: cell % GRID, y: Math.floor(cell / GRID) };
}

export function chooseNavalMove(
  view: NavalView,
  seat: Seat,
  level: BotLevel,
  rngSeed: string,
): NavalMove {
  const rng = createRng(`${rngSeed}|naval-bot|${seat}|${view.moveNo}|${view.myShots.length}`);
  if (view.phase === "setup") {
    if (view.myFleet) throw new Error("already-placed");
    return { type: "place", ships: botFleet(rng, level) };
  }
  if (view.phase !== "battle" || view.turn !== seat) throw new Error("not-my-turn");
  const { x, y } = chooseShot(view, level, rng);
  return { type: "fire", x, y };
}

export const bot: GameBot<NavalView, NavalMove> = {
  async chooseMove(view, seat, level, rngSeed) {
    return chooseNavalMove(view, seat, level, rngSeed);
  },
};
