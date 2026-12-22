import { describe, expect, it } from "vitest";
import { engine } from "./engine";
import { bot } from "./bot";
import { sqIndex } from "./rules";
import type { BotLevel, Seat } from "../types";

function boardWith(pieces: Record<string, string>): string {
  const arr = Array.from({ length: 64 }, () => ".");
  for (const [sq, p] of Object.entries(pieces)) arr[sqIndex(sq)] = p;
  return arr.join("");
}

describe("damas — bot", () => {
  it("joga partidas inteiras legais contra si mesmo", async () => {
    const levels: BotLevel[] = ["facil", "medio"];
    let s = engine.init("g");
    let i = 0;
    while (!engine.result(s) && i < 300) {
      const seat = engine.turn(s) as Seat;
      const m = await bot.chooseMove(engine.view(s, seat), seat, levels[seat]!, `s${i}`);
      s = engine.applyMove(s, seat, m);
      i++;
    }
    expect(engine.result(s)).not.toBeNull();
  }, 60_000);

  it("difícil não entrega peça de graça e prefere a captura dupla", async () => {
    const s = engine.init("x", {
      board: boardWith({ a3: "w", e1: "w", b4: "b", f2: "b", f4: "b", h8: "b" }),
    });
    const m = await bot.chooseMove(engine.view(s, 0), 0, "dificil", "s");
    expect(m.path).toEqual(["e1", "g3", "e5"]);
  });

  it("médio vence fácil na maioria das vezes", async () => {
    let wins = 0;
    for (let g = 0; g < 4; g++) {
      let s = engine.init(`m${g}`);
      const hard: Seat = (g % 2) as Seat;
      let i = 0;
      while (!engine.result(s) && i < 400) {
        const seat = engine.turn(s) as Seat;
        const lvl: BotLevel = seat === hard ? "medio" : "facil";
        s = engine.applyMove(
          s,
          seat,
          await bot.chooseMove(engine.view(s, seat), seat, lvl, `g${g}-${i}`),
        );
        i++;
      }
      if (engine.result(s)?.winner === hard) wins++;
    }
    expect(wins).toBeGreaterThanOrEqual(3);
  }, 120_000);
});
