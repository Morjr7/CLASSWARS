import { describe, expect, it } from "vitest";
import { createRng } from "./rng";
import { PERSONA_IDS, personaFromSeed, pickPersona, thinkTimeMs, type ThinkGame } from "./persona";
import type { BotLevel, Seat } from "./types";
import { engine as chess } from "./xadrez/engine";
import { bot as chessBot } from "./xadrez/bot";
import { engine as damas } from "./damas/engine";
import { bot as damasBot } from "./damas/bot";
import { chooseDominoMove } from "./domino/bot";
import { engine as domino } from "./domino/engine";
import { botFleet, FLEET_STYLES } from "./batalha-naval/bot";

const seedWith = (id: string) => {
  for (let i = 0; i < 500; i++) if (pickPersona(`m${i}`).id === id) return `m${i}`;
  throw new Error(id);
};

describe("persona", () => {
  it("é determinística e a mesma em todas as jogadas da partida", () => {
    expect(pickPersona("abc")).toEqual(pickPersona("abc"));
    expect(personaFromSeed("abc:bot:7")).toEqual(personaFromSeed("abc:bot:31"));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => pickPersona(`s${i}`).id));
    expect(seen.size).toBe(PERSONA_IDS.length);
    expect(pickPersona("abc").name).toMatch(/^Robô /);
  });

  it("tempo de pensar varia, respeita faixas e é rápido na jogada forçada", () => {
    for (const game of ["xadrez", "damas", "domino", "truco"] as ThinkGame[]) {
      const rng = createRng(`t-${game}`);
      const times: number[] = [];
      for (let i = 0; i < 300; i++) {
        times.push(
          thinkTimeMs({
            game,
            level: (["facil", "medio", "dificil"] as BotLevel[])[i % 3]!,
            persona: pickPersona(`p${i % 17}`),
            legalCount: 2 + (i % 30),
            moveIndex: i % 40,
            obvious: i % 11 === 0,
            critical: i % 7 === 0,
            rng,
          }),
        );
      }
      const mean = times.reduce((a, b) => a + b, 0) / times.length;
      const sd = Math.sqrt(times.reduce((a, b) => a + (b - mean) ** 2, 0) / times.length);
      expect(sd).toBeGreaterThan(200);
      expect(Math.min(...times)).toBeGreaterThanOrEqual(400);
      expect(Math.max(...times)).toBeLessThanOrEqual(8000);
      expect(new Set(times).size).toBeGreaterThan(200);
    }
    const rng = createRng("forced");
    const forced = Array.from({ length: 200 }, () =>
      thinkTimeMs({ game: "xadrez", level: "medio", persona: pickPersona("x"), legalCount: 1, moveIndex: 5, rng }),
    );
    expect(Math.max(...forced)).toBeLessThan(800);
    const fast = forced.filter((t) => t < 400).length / forced.length;
    expect(fast).toBeGreaterThan(0.15);
    expect(fast).toBeLessThan(0.45);
  });
});

describe("personas mudam as jogadas (e só jogam lances legais)", () => {
  it("xadrez: aberturas variam entre partidas", async () => {
    const firsts = new Set<string>();
    for (let i = 0; i < 12; i++) {
      let s = chess.init("x");
      for (let k = 0; k < 4; k++) {
        const seat = chess.turn(s) as Seat;
        const m = await chessBot.chooseMove(chess.view(s, seat), seat, "medio", `g${i}:bot:${k}`);
        s = chess.applyMove(s, seat, m);
      }
      firsts.add(s.history.map((h) => h.san).join(" "));
    }
    expect(firsts.size).toBeGreaterThan(3);
  }, 60_000);

  it("damas: aberturas variam e lances são legais", async () => {
    const lines = new Set<string>();
    for (let i = 0; i < 8; i++) {
      let s = damas.init("d");
      for (let k = 0; k < 4; k++) {
        const seat = damas.turn(s) as Seat;
        const m = await damasBot.chooseMove(damas.view(s, seat), seat, "dificil", `g${i}:bot:${k}`);
        s = damas.applyMove(s, seat, m); // lança erro se ilegal
      }
      lines.add(s.history.map((h) => h.path.join("-")).join(" "));
    }
    expect(lines.size).toBeGreaterThan(2);
  }, 60_000);

  it("dominó: personas diferentes escolhem saídas diferentes", () => {
    const picks = new Set<string>();
    for (const id of PERSONA_IDS) {
      for (let g = 0; g < 6; g++) {
        let s = domino.init(`dom${g}`);
        // avança algumas jogadas até haver escolha
        for (let k = 0; k < 6 && domino.turn(s) !== null; k++) {
          const t = domino.turn(s)!;
          if (domino.view(s, t).legal.length >= 2 && k >= 2) break;
          s = domino.applyMove(s, t, domino.legalMoves(s, t)[0]!);
        }
        const seat = domino.turn(s);
        if (seat === null) continue;
        const v = domino.view(s, seat);
        if (v.legal.length < 2) continue;
        const m = chooseDominoMove(v, seat, "medio", `${seedWith(id)}x${g}:bot:1`);
        expect(v.legal).toContainEqual(m);
        picks.add(`${g}:${JSON.stringify(m)}`);
      }
    }
    expect(picks.size).toBeGreaterThan(new Set([...picks].map((p) => p.split(":")[0])).size);
  });

  it("batalha naval: vários estilos de frota", () => {
    const fleets = new Set<string>();
    for (let st = 0; st < FLEET_STYLES; st++)
      fleets.add(JSON.stringify(botFleet(createRng(`f${st}`), "medio", st)));
    expect(fleets.size).toBe(FLEET_STYLES);
  });
});
