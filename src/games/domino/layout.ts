// Posições das pedras na mesa em "cobrinha" (puro, sem React).
// Unidade = meia pedra. Pedra deitada ocupa 2×1; em pé (bucha atravessada ou curva) 1×2.
// O ramo da direita dobra para baixo na borda; o da esquerda dobra para cima.
import type { DominoLine, Tile } from "./engine";
import type { Seat } from "../types";

export interface LaidTile {
  key: string;
  tile: Tile;
  /** valor da esquerda (deitada) ou de cima (em pé) */
  first: number;
  second: number;
  x: number;
  y: number;
  orient: "h" | "v";
  seat: Seat;
  branch: "center" | "left" | "right";
  /** posição no ramo (0 = encostada no centro) */
  index: number;
}

export interface Ghost {
  side: "left" | "right";
  x: number;
  y: number;
  orient: "h" | "v";
}

export interface LineLayout {
  tiles: LaidTile[];
  ghosts: Ghost[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface Seg {
  inner: number;
  outer: number;
  seat: Seat;
  tile: Tile;
}

function layoutBranch(
  segs: Seg[],
  startX: number,
  half: number,
  vert: 1 | -1,
  branch: "left" | "right",
): { tiles: LaidTile[]; next: { x: number; y: number; orient: "h" | "v" } } {
  const out: LaidTile[] = [];
  let dir: 1 | -1 = branch === "right" ? 1 : -1;
  // cursor = borda por onde a cobrinha cresce
  let cursor = startX;
  let cy = 0;
  let justTurned = false;
  const key = (t: Tile) => `${t[0]}-${t[1]}`;
  const place = (s: Seg | null, i: number): { x: number; y: number; orient: "h" | "v" } | null => {
    const double = s ? s.inner === s.outer : false;
    const w = double && !justTurned ? 1 : 2;
    const fitsRow = dir === 1 ? cursor + w <= half - 1 : cursor - w >= -half + 1;
    if (!fitsRow && !justTurned) {
      // curva: pedra em pé na ponta da fileira
      const cx = dir === 1 ? cursor : cursor - 1;
      const y = vert === 1 ? cy - 0.5 : cy - 1.5;
      if (s) {
        out.push({
          key: key(s.tile),
          tile: s.tile,
          first: vert === 1 ? s.inner : s.outer,
          second: vert === 1 ? s.outer : s.inner,
          x: cx,
          y,
          orient: "v",
          seat: s.seat,
          branch,
          index: i,
        });
      }
      const pos = { x: cx, y, orient: "v" as const };
      cy += 2 * vert;
      cursor = dir === 1 ? cx + 1 : cx;
      dir = dir === 1 ? -1 : 1;
      justTurned = true;
      return s ? null : pos;
    }
    const x = dir === 1 ? cursor : cursor - w;
    const orient: "h" | "v" = w === 1 ? "v" : "h";
    const y = orient === "v" ? cy - 1 : cy - 0.5;
    if (s) {
      const first = orient === "v" ? s.inner : dir === 1 ? s.inner : s.outer;
      const second = orient === "v" ? s.outer : dir === 1 ? s.outer : s.inner;
      out.push({
        key: key(s.tile),
        tile: s.tile,
        first,
        second,
        x,
        y,
        orient,
        seat: s.seat,
        branch,
        index: i,
      });
    }
    cursor = dir === 1 ? cursor + w : cursor - w;
    justTurned = false;
    return s ? null : { x, y, orient };
  };
  segs.forEach((s, i) => place(s, i));
  // posição da próxima pedra (fantasma) sem alterar o resultado
  const next = place(null, segs.length)!;
  return { tiles: out, next };
}

/** `width` = largura da mesa em unidades (meia pedra). */
export function layoutLine(line: DominoLine, width: number): LineLayout {
  const half = Math.max(6, Math.floor(width / 2));
  if (!line.center) {
    return {
      tiles: [],
      ghosts: [{ side: "left", x: -1, y: -0.5, orient: "h" }],
      minX: -half,
      maxX: half,
      minY: -1.5,
      maxY: 1.5,
    };
  }
  const c = line.center;
  const double = c.a === c.b;
  const center: LaidTile = {
    key: `${c.tile[0]}-${c.tile[1]}`,
    tile: c.tile,
    first: c.a,
    second: c.b,
    x: double ? -0.5 : -1,
    y: double ? -1 : -0.5,
    orient: double ? "v" : "h",
    seat: c.seat,
    branch: "center",
    index: 0,
  };
  const right = layoutBranch(line.right, double ? 0.5 : 1, half, 1, "right");
  const left = layoutBranch(line.left, double ? -0.5 : -1, half, -1, "left");
  const tiles = [center, ...left.tiles, ...right.tiles];
  const ghosts: Ghost[] = [
    { side: "left", ...left.next },
    { side: "right", ...right.next },
  ];
  let minX = -half;
  let maxX = half;
  let minY = -1.5;
  let maxY = 1.5;
  for (const t of [...tiles, ...ghosts]) {
    const w = t.orient === "h" ? 2 : 1;
    const h = t.orient === "h" ? 1 : 2;
    minX = Math.min(minX, t.x);
    maxX = Math.max(maxX, t.x + w);
    minY = Math.min(minY, t.y - 0.25);
    maxY = Math.max(maxY, t.y + h + 0.25);
  }
  return { tiles, ghosts, minX, maxX, minY, maxY };
}
