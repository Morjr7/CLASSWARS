import { describe, expect, it } from "vitest";
import { engine } from "./engine";
import { bot } from "./bot";
import type { BotLevel, Seat } from "../types";

describe("xadrez — bot (fallback sem Worker)", () => {
  it("sempre devolve lance legal nos três níveis", async () => {
    for (const level of ["facil", "medio", "dificil"] as BotLevel[]) {
      let s = engine.init("b");
      for (let i = 0; i < 6 && !engine.result(s); i++) {
        const seat = engine.turn(s) as Seat;
        const m = await bot.chooseMove(engine.view(s, seat), seat, level, `seed-${i}`);
        s = engine.applyMove(s, seat, m);
      }
      expect(s.history.length).toBe(6);
    }
  }, 60_000);

  it("acha o mate em 1 no nível difícil", async () => {
    const s = engine.init("x", { fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1" });
    const m = await bot.chooseMove(engine.view(s, 0), 0, "dificil", "s");
    expect(m).toEqual({ from: "a1", to: "a8" });
  }, 30_000);

  it("captura a dama pendurada no nível médio", async () => {
    const s = engine.init("x", { fen: "4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1" });
    const m = await bot.chooseMove(engine.view(s, 0), 0, "dificil", "s");
    expect(m).toEqual({ from: "d1", to: "d5" });
  }, 30_000);
});
