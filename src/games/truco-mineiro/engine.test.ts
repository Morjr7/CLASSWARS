import { describe, expect, it } from "vitest";
import { engine } from "./engine";
import { randomGame } from "../truco/testkit";
import { trucoMineiro } from "./index";

describe("truco mineiro — fuzz", () => {
  it("300 partidas aleatórias terminam em 12 sem quebrar (e sem vazar cartas)", () => {
    for (let i = 0; i < 300; i++) {
      const s = randomGame(engine, `m${i}`, i < 60);
      const r = engine.result(s);
      expect(r?.reason).toBe("points");
      expect(s.score[r?.winner as 0 | 1]).toBe(12);
      // no mineiro todos os valores são pares
      expect(s.score[0] % 2).toBe(0);
      expect(s.score[1] % 2).toBe(0);
    }
  });
  it("sem vira; manilhas fixas na visão", () => {
    const s = engine.init("x");
    const v = engine.view(s, 0);
    expect(v.vira).toBeNull();
    expect(v.fixedManilhas).toEqual(["4p", "7c", "Ae", "7o"]);
    expect(v.ladder).toEqual([2, 4, 6, 10, 12]);
  });
  it("definição completa", () => {
    expect(trucoMineiro.id).toBe("truco-mineiro");
    expect(trucoMineiro.clock).toEqual({ kind: "per-move", moveMs: 30_000 });
  });
});
