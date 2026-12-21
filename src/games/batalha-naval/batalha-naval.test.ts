import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { IllegalMoveError } from "../types";
import type { Seat } from "../types";
import { chooseNavalMove, densityMap, knowledge } from "./bot";
import { FLEET, GRID, engine, randomFleet, shipCells, validateFleet } from "./engine";
import type { NavalState, ShipPlacement } from "./engine";

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

const FIXED: ShipPlacement[] = [
  { id: "porta-avioes", x: 0, y: 0, dir: "h" },
  { id: "encouracado", x: 0, y: 2, dir: "h" },
  { id: "cruzador", x: 0, y: 4, dir: "h" },
  { id: "submarino", x: 0, y: 6, dir: "h" },
  { id: "destroier", x: 0, y: 8, dir: "h" },
];

function placed(seed = "s"): NavalState {
  let s = engine.init(seed);
  s = engine.applyMove(s, 0, { type: "place", ships: FIXED });
  s = engine.applyMove(s, 1, { type: "place", ships: randomFleet(createRng("frota-1")) });
  return s;
}

describe("batalha naval — posicionamento", () => {
  it("começa na fase simultânea: turn() null e os dois pendentes", () => {
    const s = engine.init("a");
    expect(s.phase).toBe("setup");
    expect(engine.turn(s)).toBeNull();
    expect(engine.pendingSeats!(s)).toEqual([0, 1]);
    const s1 = engine.applyMove(s, 1, { type: "place", ships: FIXED });
    expect(engine.pendingSeats!(s1)).toEqual([0]);
    expect(engine.turn(s1)).toBeNull();
    const s2 = engine.applyMove(s1, 0, { type: "place", ships: FIXED });
    expect(s2.phase).toBe("battle");
    expect(engine.turn(s2)).toBe(s2.firstSeat);
    expect(engine.pendingSeats!(s2)).toEqual([s2.firstSeat]);
  });

  it("frota aleatória é sempre válida e varia", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const f = randomFleet(createRng(`rf-${i}`));
      expect(validateFleet(f)).toBeNull();
      seen.add(JSON.stringify(f));
    }
    expect(seen.size).toBeGreaterThan(290);
  });

  it("recusa navios encostados (inclusive na diagonal), sobrepostos, fora da grade, faltando ou repetidos", () => {
    const touching = FIXED.map((p) => (p.id === "encouracado" ? { ...p, y: 1 } : p));
    expect(validateFleet(touching)).toBe("touching");
    const diagonal = FIXED.map((p) => (p.id === "encouracado" ? { ...p, x: 5, y: 1 } : p));
    expect(validateFleet(diagonal)).toBe("touching");
    const overlap = FIXED.map((p) =>
      p.id === "encouracado" ? { ...p, y: 0, x: 1, dir: "v" as const } : p,
    );
    expect(validateFleet(overlap)).toBe("overlap");
    const out = FIXED.map((p) => (p.id === "porta-avioes" ? { ...p, x: 6 } : p));
    expect(validateFleet(out)).toBe("out-of-bounds");
    expect(validateFleet(FIXED.slice(0, 4))).toBe("fleet-size");
    const dup = FIXED.map((p) => (p.id === "destroier" ? { ...p, id: "cruzador" as const } : p));
    expect(validateFleet(dup)).toBe("fleet-ids");
    const s = engine.init("x");
    expect(() => engine.applyMove(s, 0, { type: "place", ships: touching })).toThrow(
      IllegalMoveError,
    );
    const s1 = engine.applyMove(s, 0, { type: "place", ships: FIXED });
    expect(() => engine.applyMove(s1, 0, { type: "place", ships: FIXED })).toThrow(
      "fleet-already-placed",
    );
    expect(() => engine.applyMove(s1, 0, { type: "fire", x: 0, y: 0 })).toThrow("not-battle-phase");
  });

  it("quem atira primeiro é sorteado pela semente (os dois lados aparecem)", () => {
    const firsts = new Set<number>();
    for (let i = 0; i < 40; i++) firsts.add(engine.init(`f${i}`).firstSeat);
    expect(firsts.size).toBe(2);
  });
});

describe("batalha naval — tiros", () => {
  it("água, acerto, afundou; um tiro por vez mesmo acertando; não repete casa", () => {
    let s = placed("tiros");
    const shooter = s.turn!;
    // garante que quem atira mira na frota FIXED
    if (shooter === 0) s = engine.applyMove(s, 0, { type: "fire", x: 9, y: 9 });
    const t = s.turn!;
    expect(t).toBe(1);
    s = engine.applyMove(s, 1, { type: "fire", x: 0, y: 8 });
    expect(s.lastShot).toMatchObject({ by: 1, x: 0, y: 8, result: "hit" });
    expect(s.lastShot!.ship).toBeUndefined();
    expect(s.turn).toBe(0);
    expect(() => engine.applyMove(s, 1, { type: "fire", x: 1, y: 8 })).toThrow("not-your-turn");
    const free0 = engine.legalMoves(s, 0)[0]!;
    s = engine.applyMove(s, 0, free0);
    s = engine.applyMove(s, 1, { type: "fire", x: 1, y: 8 });
    expect(s.lastShot).toMatchObject({ result: "sunk", ship: "destroier" });
    const free1 = engine.legalMoves(s, 0)[0]!;
    s = engine.applyMove(s, 0, free1);
    expect(() => engine.applyMove(s, 1, { type: "fire", x: 1, y: 8 })).toThrow("already-shot");
    s = engine.applyMove(s, 1, { type: "fire", x: 5, y: 5 });
    expect(s.lastShot).toMatchObject({ result: "miss" });
  });

  it("afundar a frota inteira termina a partida", () => {
    let s = placed("final");
    const cells = FIXED.flatMap(shipCells);
    let i = 0;
    while (!s.result) {
      const t = s.turn!;
      if (t === 1) {
        const [x, y] = cells[i++]!;
        s = engine.applyMove(s, 1, { type: "fire", x, y });
      } else {
        const legal = engine.legalMoves(s, 0);
        // seat 0 atira só em água para não ganhar antes
        const water = legal.find(
          (m) =>
            m.type === "fire" &&
            !s.fleets[1]!.flatMap(shipCells).some(([x, y]) => x === m.x && y === m.y),
        );
        s = engine.applyMove(s, 0, water!);
      }
    }
    expect(s.result).toEqual({ winner: 1, reason: "fleet-sunk", score: [0, 5] });
    expect(engine.turn(s)).toBeNull();
    expect(engine.view(s, 0).opponentFleet).toEqual(s.fleets[1]);
  });
});

describe("batalha naval — parseMove", () => {
  const bad: unknown[] = [
    null,
    "fire",
    [],
    { type: "fire" },
    { type: "fire", x: 10, y: 0 },
    { type: "fire", x: -1, y: 0 },
    { type: "fire", x: 1.2, y: 0 },
    { type: "fire", x: "1", y: 0 },
    { type: "nuke", x: 1, y: 1 },
    { type: "place" },
    { type: "place", ships: [] },
    { type: "place", ships: [1, 2, 3, 4, 5] },
    { type: "place", ships: FIXED.map((p) => ({ ...p, id: "__proto__" })) },
    { type: "place", ships: FIXED.map((p) => ({ ...p, dir: "d" })) },
    { type: "place", ships: FIXED.map((p) => ({ ...p, x: 99 })) },
  ];
  it.each(bad.map((b) => [JSON.stringify(b) ?? String(b), b]))("recusa %s", (_l, raw) => {
    expect(() => engine.parseMove(raw)).toThrow(IllegalMoveError);
  });
  it("descarta campos extras", () => {
    expect(engine.parseMove({ type: "fire", x: 3, y: 4, evil: 1 })).toEqual({
      type: "fire",
      x: 3,
      y: 4,
    });
  });
});

describe("batalha naval — visão não vaza a frota do adversário", () => {
  it("a JSON da visão nunca mostra navio inimigo não afundado nem a semente", () => {
    for (let g = 0; g < 30; g++) {
      let s = engine.init(`vaza-${g}`);
      const rng = createRng(`vaza-${g}`);
      s = engine.applyMove(s, 0, { type: "place", ships: randomFleet(createRng(`a${g}`)) });
      // antes do adversário posicionar
      expect(JSON.stringify(engine.view(s, 1))).not.toContain('"porta-avioes","x"');
      s = engine.applyMove(s, 1, { type: "place", ships: randomFleet(createRng(`b${g}`)) });
      while (!s.result) {
        for (const seat of [0, 1] as Seat[]) {
          const v = engine.view(s, seat);
          const json = JSON.stringify(v);
          expect(json).not.toContain(s.seed);
          expect(v.opponentFleet).toBeNull();
          expect(json).not.toContain('"fleets"');
          const oppFleet = s.fleets[other(seat)]!;
          const sunkIds = new Set(v.sunkEnemy.map((p) => p.id));
          // posições reveladas só dos afundados
          for (const p of v.sunkEnemy) expect(oppFleet).toContainEqual(p);
          const { myFleet: _mine, ...publicPart } = v;
          const publicJson = JSON.stringify(publicPart);
          for (const p of oppFleet) {
            if (!sunkIds.has(p.id)) {
              expect(publicJson).not.toContain(JSON.stringify(p));
            }
          }
          // acertos não dizem qual navio (só quando afunda)
          for (const shot of v.myShots)
            if (shot.result !== "sunk") expect(shot.ship).toBeUndefined();
          // cada tiro revela só a própria casa
          expect(v.myShots).toHaveLength(s.shots[seat].length);
        }
        const t = s.turn!;
        const legal = engine.legalMoves(s, t);
        s = engine.applyMove(s, t, legal[rng.int(legal.length)]!);
      }
    }
  }, 60_000);
});

describe("batalha naval — tempo", () => {
  it("tempo de posicionar acaba: frota posicionada sozinha, sem perder", () => {
    let s = engine.init("relogio");
    s = engine.forfeit(s, 0, "timeout");
    expect(s.result).toBeNull();
    expect(validateFleet(s.fleets[0]!)).toBeNull();
    s = engine.forfeit(s, 1, "timeout");
    expect(s.phase).toBe("battle");
  });
  it("tiro: duas vezes atira sozinho, na terceira perde", () => {
    let s = placed("relogio-tiro");
    const p = s.turn!;
    for (let k = 1; k <= 3; k++) {
      while (s.turn !== p && !s.result)
        s = engine.applyMove(s, s.turn!, engine.legalMoves(s, s.turn!)[0]!);
      const before = s.shots[p].length;
      s = engine.forfeit(s, p, "timeout");
      if (k < 3) {
        expect(s.result).toBeNull();
        expect(s.shots[p].length).toBe(before + 1);
        expect(s.timeouts[p]).toBe(k);
      } else {
        expect(s.result).toMatchObject({ winner: other(p), reason: "timeout" });
      }
    }
  });
  it("desistência perde na hora, em qualquer fase", () => {
    expect(engine.forfeit(engine.init("r"), 1, "resign").result).toMatchObject({
      winner: 0,
      reason: "resign",
    });
    expect(engine.forfeit(placed("r2"), 0, "disconnect").result).toMatchObject({
      winner: 1,
      reason: "disconnect",
    });
  });
});

describe("batalha naval — bot", () => {
  it("mapa de densidade no difícil nunca aponta casa vizinha de navio afundado", () => {
    let s = placed("dens");
    const rng = createRng("dens");
    for (let i = 0; i < 400 && !s.result; i++) {
      const t = s.turn!;
      const v = engine.view(s, t);
      const m = chooseNavalMove(v, t, "dificil", `x${i}`);
      if (m.type === "fire") {
        for (const p of v.sunkEnemy) {
          for (const [x, y] of shipCells(p)) {
            expect(Math.abs(x - m.x) <= 1 && Math.abs(y - m.y) <= 1).toBe(false);
          }
        }
      }
      s = engine.applyMove(s, t, m);
      void rng;
    }
    expect(s.result).not.toBeNull();
  });

  it("no modo mirar, atira ao lado do acerto", () => {
    let s = placed("mira");
    if (s.turn === 0) s = engine.applyMove(s, 0, { type: "fire", x: 9, y: 9 });
    s = engine.applyMove(s, 1, { type: "fire", x: 2, y: 0 }); // acerto no porta-aviões
    s = engine.applyMove(s, 0, engine.legalMoves(s, 0)[0]!);
    const v = engine.view(s, 1);
    const k = knowledge(v, true);
    const heat = densityMap(k, true);
    expect(Math.max(...heat)).toBeGreaterThan(0);
    const m = chooseNavalMove(v, 1, "dificil", "z");
    expect(m.type).toBe("fire");
    if (m.type === "fire") expect(Math.abs(m.x - 2) + Math.abs(m.y - 0)).toBe(1);
  });

  it("difícil afunda tudo em média com bem menos tiros que o fácil", () => {
    const shotsToWin = (level: "facil" | "dificil") => {
      let total = 0;
      const n = 12;
      for (let g = 0; g < n; g++) {
        let s = engine.init(`media-${level}-${g}`);
        s = engine.applyMove(s, 0, { type: "place", ships: randomFleet(createRng(`m0-${g}`)) });
        s = engine.applyMove(s, 1, { type: "place", ships: randomFleet(createRng(`m1-${g}`)) });
        // só o seat 0 atira "de verdade"; o 1 atira em sequência fixa sem ameaçar (casa a casa)
        let shots = 0;
        while (!s.result) {
          const t = s.turn!;
          if (t === 0) {
            s = engine.applyMove(
              s,
              0,
              chooseNavalMove(engine.view(s, 0), 0, level, `${g}-${shots}`),
            );
            shots++;
          } else {
            const legal = engine.legalMoves(s, 1);
            const safe = legal.find(
              (m) =>
                m.type === "fire" &&
                !s.fleets[0]!.flatMap(shipCells).some(([x, y]) => x === m.x && y === m.y),
            );
            s = engine.applyMove(s, 1, safe ?? legal[0]!);
          }
        }
        total += shots;
      }
      return total / n;
    };
    const hard = shotsToWin("dificil");
    const easy = shotsToWin("facil");
    expect(hard).toBeLessThan(easy);
    expect(hard).toBeLessThan(62);
  }, 60_000);

  it("posicionamento do bot é válido e variado em todos os níveis", () => {
    for (const level of ["facil", "medio", "dificil"] as const) {
      const seen = new Set<string>();
      for (let i = 0; i < 20; i++) {
        const m = chooseNavalMove(engine.view(engine.init(`p${i}`), 0), 0, level, `seed-${i}`);
        expect(m.type).toBe("place");
        if (m.type === "place") {
          expect(validateFleet(m.ships)).toBeNull();
          seen.add(JSON.stringify(m.ships));
        }
      }
      expect(seen.size).toBeGreaterThan(15);
    }
  });
});

describe("batalha naval — fuzz", () => {
  it("300 partidas (bots fáceis/médios e tiros aleatórios) nunca quebram e terminam", () => {
    for (let g = 0; g < 300; g++) {
      let s = engine.init(`fuzz-${g}`);
      const rng = createRng(`fuzz-${g}`);
      for (const seat of [0, 1] as Seat[]) {
        if (rng.next() < 0.1) s = engine.forfeit(s, seat, "timeout");
        else s = engine.applyMove(s, seat, engine.legalMoves(s, seat)[0]!);
      }
      expect(s.phase).toBe("battle");
      let steps = 0;
      while (!engine.result(s)) {
        steps++;
        expect(steps).toBeLessThanOrEqual(2 * GRID * GRID + 2);
        const t = engine.turn(s)!;
        expect(engine.legalMoves(s, other(t))).toEqual([]);
        if (rng.next() < 0.03) {
          expect(() => engine.applyMove(s, other(t), { type: "fire", x: 0, y: 0 })).toThrow(
            IllegalMoveError,
          );
        }
        const mode = g % 3;
        if (mode === 0) {
          const legal = engine.legalMoves(s, t);
          s = engine.applyMove(s, t, legal[rng.int(legal.length)]!);
        } else {
          const lvl = mode === 1 ? "facil" : "medio";
          s = engine.applyMove(s, t, chooseNavalMove(engine.view(s, t), t, lvl, `f${g}-${steps}`));
        }
      }
      const r = engine.result(s)!;
      expect(r.reason).toBe("fleet-sunk");
      expect(r.score![r.winner!]).toBe(FLEET.length);
    }
  }, 120_000);
});
