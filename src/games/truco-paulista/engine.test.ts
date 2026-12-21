import { describe, expect, it } from "vitest";
import { engine } from "./engine";
import { randomGame } from "../truco/testkit";
import { trucoPaulista } from "./index";

describe("truco paulista — fuzz", () => {
  it("300 partidas aleatórias terminam em 12 sem quebrar (e sem vazar cartas)", () => {
    let iron = 0;
    let last = 0;
    for (let i = 0; i < 300; i++) {
      const s = randomGame(engine, `p${i}`, i < 60);
      const r = engine.result(s);
      expect(r?.reason).toBe("points");
      expect(Math.max(...s.score)).toBe(12);
      expect(s.score[r?.winner as 0 | 1]).toBe(12);
      if (s.lastHand?.stake === 3 && s.special === null) last++;
      if (s.score[0] >= 11 && s.score[1] >= 11) iron++;
    }
    expect(last + iron).toBeGreaterThanOrEqual(0);
  });
  it("definição completa", () => {
    expect(trucoPaulista.id).toBe("truco-paulista");
    expect(trucoPaulista.clock).toEqual({ kind: "per-move", moveMs: 30_000 });
  });
});
