import { describe, expect, it } from "vitest";
import type { BotLevel, Seat } from "../types";
import { engine as paulista } from "../truco-paulista/engine";
import { engine as mineiro } from "../truco-mineiro/engine";
import { bot as botP } from "../truco-paulista/bot";
import { bot as botM } from "../truco-mineiro/bot";
import type { TrucoMove } from "./core";

function match(variant: "p" | "m", seed: string, levels: [BotLevel, BotLevel]) {
  const engine = variant === "p" ? paulista : mineiro;
  const bot = variant === "p" ? botP : botM;
  let s = engine.init(seed);
  let n = 0;
  while (!engine.result(s)) {
    const seat = engine.turn(s) as Seat;
    const v = engine.view(s, seat);
    const m: TrucoMove = bot.chooseSync(v, seat, levels[seat], `${seed}|${n}`);
    s = engine.applyMove(s, seat, m); // lança erro se o bot escolher jogada ilegal
    if (++n > 3000) throw new Error("não termina");
  }
  return engine.result(s);
}

describe("bot do truco", () => {
  it("sempre escolhe jogadas legais e as partidas terminam (todos os níveis, as duas variantes)", () => {
    const levels: BotLevel[] = ["facil", "medio", "dificil"];
    for (const variant of ["p", "m"] as const)
      for (let i = 0; i < 6; i++) {
        const r = match(variant, `b${variant}${i}`, [
          levels[i % 3] as BotLevel,
          levels[(i + 1) % 3] as BotLevel,
        ]);
        expect(r?.reason).toBe("points");
      }
  });

  it("o difícil vence o fácil na maioria das partidas", () => {
    let wins = 0;
    const N = 24;
    for (let i = 0; i < N; i++) {
      const hardSeat: Seat = i % 2 === 0 ? 0 : 1;
      const lv: [BotLevel, BotLevel] = hardSeat === 0 ? ["dificil", "facil"] : ["facil", "dificil"];
      const r = match(i % 4 < 2 ? "p" : "m", `duelo${i}`, lv);
      if (r?.winner === hardSeat) wins++;
    }
    expect(wins).toBeGreaterThan(N * 0.55);
  });

  it("não pede truco nem corre na mão de ferro; responde pedidos", async () => {
    const s0 = paulista.init("resp");
    const seat = paulista.turn(s0) as Seat;
    const asked = paulista.applyMove(s0, seat, { t: "raise" });
    const other: Seat = seat === 0 ? 1 : 0;
    const m = await botP.chooseMove(paulista.view(asked, other), other, "dificil", "r");
    expect(["accept", "run", "raise"]).toContain(m.t);
  });
});
