import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { engine } from "./engine";
import type { DominoState } from "./engine";
import { layoutLine } from "./layout";

function rect(t: { x: number; y: number; orient: "h" | "v" }) {
  return {
    x0: t.x,
    y0: t.y,
    x1: t.x + (t.orient === "h" ? 2 : 1),
    y1: t.y + (t.orient === "h" ? 1 : 2),
  };
}
function overlap(a: ReturnType<typeof rect>, b: ReturnType<typeof rect>) {
  return (
    Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-9 &&
    Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1e-9
  );
}

describe("dominó — cobrinha na mesa", () => {
  it("pedras nunca se sobrepõem e ficam dentro da largura, em várias larguras", () => {
    for (const width of [12, 14, 18, 26]) {
      for (let g = 0; g < 60; g++) {
        let s: DominoState = engine.init(`lay-${g}`);
        const rng = createRng(`lay-${g}`);
        const hand = s.handNo;
        while (!s.result && s.handNo === hand) {
          const t = s.turn!;
          const legal = engine.legalMoves(s, t);
          const next = engine.applyMove(s, t, legal[rng.int(legal.length)]!);
          if (next.handNo !== hand) break;
          s = next;
          const lay = layoutLine(s.line, width);
          const all = [...lay.tiles, ...lay.ghosts].map(rect);
          for (let i = 0; i < all.length; i++) {
            expect(all[i]!.x0).toBeGreaterThanOrEqual(-Math.floor(width / 2) - 1e-9);
            expect(all[i]!.x1).toBeLessThanOrEqual(Math.floor(width / 2) + 1e-9);
            for (let j = i + 1; j < all.length; j++) expect(overlap(all[i]!, all[j]!)).toBe(false);
          }
          expect(lay.tiles).toHaveLength(1 + s.line.left.length + s.line.right.length);
        }
      }
    }
  }, 30_000);

  it("pedras vizinhas mostram o mesmo número encostado", () => {
    let s: DominoState = engine.init("vizinhas");
    const rng = createRng("vizinhas");
    for (let i = 0; i < 12 && !s.result; i++) {
      const t = s.turn!;
      const legal = engine.legalMoves(s, t);
      const next = engine.applyMove(s, t, legal[rng.int(legal.length)]!);
      if (next.handNo !== s.handNo) break;
      s = next;
    }
    const lay = layoutLine(s.line, 14);
    for (const t of lay.tiles) {
      expect([t.first, t.second].sort()).toEqual([t.tile[0], t.tile[1]].sort());
    }
  });
});
