import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { IllegalMoveError, type Seat } from "../types";
import {
  acceptDraw,
  detailedMoves,
  engine,
  KING_ONLY_DRAW_PLIES,
  offerDraw,
  type DamasState,
} from "./engine";
import { sqIndex } from "./rules";

/** Monta um tabuleiro a partir de { "c3": "w", "d4": "B", ... } */
function boardWith(pieces: Record<string, "w" | "W" | "b" | "B">): string {
  const arr = Array.from({ length: 64 }, () => ".");
  for (const [sq, p] of Object.entries(pieces)) arr[sqIndex(sq)] = p;
  return arr.join("");
}
const pos = (pieces: Record<string, "w" | "W" | "b" | "B">, turn: Seat = 0) =>
  engine.init("x", { board: boardWith(pieces), turn });
const paths = (s: DamasState, seat: Seat) =>
  engine
    .legalMoves(s, seat)
    .map((m) => m.path.join("-"))
    .sort();

describe("damas — regras brasileiras", () => {
  it("posição inicial: 12 peças cada, brancas começam com 7 lances", () => {
    const s = engine.init("s");
    expect(s.board.split("").filter((c) => c === "w")).toHaveLength(12);
    expect(s.board.split("").filter((c) => c === "b")).toHaveLength(12);
    expect(engine.turn(s)).toBe(0);
    expect(engine.legalMoves(s, 0)).toHaveLength(7);
    expect(engine.legalMoves(s, 1)).toHaveLength(0);
    // a1 é casa escura e tem peça branca
    expect(s.board[sqIndex("a1")]).toBe("w");
    expect(s.board[sqIndex("h8")]).toBe("b");
  });

  it("peça comum anda só para frente", () => {
    const s = pos({ d4: "w", h8: "b" });
    expect(paths(s, 0)).toEqual(["d4-c5", "d4-e5"]);
    const b = pos({ d4: "b", a1: "w" }, 1);
    expect(paths(b, 1)).toEqual(["d4-c3", "d4-e3"]);
  });

  it("captura é obrigatória", () => {
    const s = pos({ c3: "w", g3: "w", d4: "b", h8: "b" });
    expect(paths(s, 0)).toEqual(["c3-e5"]);
    expect(() => engine.applyMove(s, 0, { path: ["g3", "h4"] })).toThrow("capture-required");
  });

  it("peça comum captura para trás", () => {
    const s = pos({ d4: "w", c3: "b", h8: "b" });
    expect(paths(s, 0)).toEqual(["d4-b2"]);
  });

  it("lei da maioria: obriga a sequência que captura mais peças", () => {
    // a3 pode capturar b4 (1 peça); e1 pode capturar f2 e depois f4 (2 peças)
    const s = pos({ a3: "w", e1: "w", b4: "b", f2: "b", f4: "b", h8: "b" });
    expect(paths(s, 0)).toEqual(["e1-g3-e5"]);
    expect(() => engine.applyMove(s, 0, { path: ["a3", "c5"] })).toThrow(IllegalMoveError);
    const after = engine.applyMove(s, 0, { path: ["e1", "g3", "e5"] });
    expect(after.history[0]!.captures).toEqual(["f2", "f4"]);
    expect(after.board[sqIndex("f2")]).toBe(".");
    expect(after.board[sqIndex("f4")]).toBe(".");
    expect(after.board[sqIndex("b4")]).toBe("b");
  });

  it("dama voadora anda longe e captura à distância, parando em qualquer casa livre depois", () => {
    const s = pos({ a1: "W", d4: "b", h2: "b" });
    // diagonal a1-h8 com peça em d4: pode parar em e5, f6, g7, h8
    expect(paths(s, 0)).toEqual(["a1-e5", "a1-f6", "a1-g7", "a1-h8"]);
    // sem captura: anda várias casas
    const free = pos({ a1: "W", h8: "b" });
    expect(paths(free, 0)).toEqual(["a1-b2", "a1-c3", "a1-d4", "a1-e5", "a1-f6", "a1-g7"]);
  });

  it("dama voadora deve escolher a casa de onde continua capturando (maioria)", () => {
    // a1 captura d4 e só a partir de f6 consegue capturar g5... f6xh4 pulando g5
    const s = pos({ a1: "W", d4: "b", g5: "b", b8: "b" });
    expect(paths(s, 0)).toEqual(["a1-f6-h4"]);
  });

  it("não se pode pular duas vezes a mesma peça e as capturadas só saem no fim", () => {
    // Dama branca em a1; peças pretas em c3 e c5 e e3 formando um "quadrado".
    const s = pos({ a1: "W", c3: "b", e5: "b", h8: "b" });
    // a1xc3 -> pode parar em d4 apenas (e5 ocupada). De d4 captura e5 → f6, g7 (h8 ocupada).
    expect(paths(s, 0)).toEqual(["a1-d4-f6", "a1-d4-g7"]);
    const after = engine.applyMove(s, 0, { path: ["a1", "d4", "g7"] });
    expect(after.history[0]!.captures).toEqual(["c3", "e5"]);
  });

  it("peça capturada continua bloqueando durante o lance (sem atravessar)", () => {
    // Peça branca em e1 captura d2? Montamos: peça branca c1, pretas d2, f4, f6, d6 → c1xe3xg5?
    // Sequência circular: c1-e3 (d2), e3-g5 (f4), g5-e7 (f6), e7-c5 (d6), c5-e3? já visitada e3 é livre mas d4 vazio.
    const s = pos({ c1: "w", d2: "b", f4: "b", f6: "b", d6: "b", b8: "b" });
    const m = paths(s, 0);
    expect(m).toEqual(["c1-e3-g5-e7-c5"]);
    const after = engine.applyMove(s, 0, { path: ["c1", "e3", "g5", "e7", "c5"] });
    expect(after.history[0]!.captures).toHaveLength(4);
    expect(after.board[sqIndex("c5")]).toBe("w");
  });

  it("vira dama ao terminar na última fileira", () => {
    const s = pos({ c7: "w", h2: "b" });
    const after = engine.applyMove(s, 0, { path: ["c7", "d8"] });
    expect(after.board[sqIndex("d8")]).toBe("W");
    expect(after.history[0]!.promoted).toBe(true);
  });

  it("chegando à última fileira no meio da captura e podendo continuar, continua como peça comum", () => {
    // Branca em b6 captura c7 → d8 (última fileira). De d8, como peça comum, captura e7 → f6 (para trás).
    const s = pos({ b6: "w", c7: "b", e7: "b", h2: "b" });
    expect(paths(s, 0)).toEqual(["b6-d8-f6"]);
    const after = engine.applyMove(s, 0, { path: ["b6", "d8", "f6"] });
    expect(after.board[sqIndex("f6")]).toBe("w"); // não virou dama
    expect(after.history[0]!.promoted).toBe(false);
  });

  it("captura que termina na última fileira promove", () => {
    const s = pos({ b6: "w", c7: "b", h2: "b" });
    const after = engine.applyMove(s, 0, { path: ["b6", "d8"] });
    expect(after.board[sqIndex("d8")]).toBe("W");
  });

  it("sem lances ou sem peças: perde", () => {
    const s = pos({ c3: "w", d4: "b", h8: "b" });
    const after = engine.applyMove(s, 0, { path: ["c3", "e5"] });
    // pretas ainda têm h8
    expect(engine.result(after)).toBeNull();
    const last = pos({ c3: "w", d4: "b" });
    const done = engine.applyMove(last, 0, { path: ["c3", "e5"] });
    expect(engine.result(done)).toEqual({ winner: 0, reason: "no-pieces" });
    // pretas bloqueadas: peça preta em h2 travada pela branca em g1
    const blocked = pos({ h2: "b", g1: "w", h4: "w" }, 0);
    const after2 = engine.applyMove(blocked, 0, { path: ["h4", "g5"] });
    expect(engine.result(after2)).toEqual({ winner: 0, reason: "no-moves" });
  });

  it("empate após 20 lances de cada lado só com damas e sem captura", () => {
    let s = pos({ a1: "W", h4: "B" });
    let i = 0;
    while (engine.result(s) === null && i < 100) {
      const seat = engine.turn(s)!;
      const moves = engine.legalMoves(s, seat);
      // escolhe um lance que não repita a posição pela 3ª vez e não entregue a dama
      const pick =
        moves.find((m) => {
          const nxt = engine.applyMove(s, seat, m);
          const r = engine.result(nxt);
          if (r) return r.reason === "kings-only-20";
          return detailedMoves(nxt).every((d) => d.captures.length === 0);
        }) ?? moves[0]!;
      s = engine.applyMove(s, seat, pick);
      i++;
    }
    expect(engine.result(s)).toEqual({ winner: null, reason: "kings-only-20" });
    expect(s.history).toHaveLength(KING_ONLY_DRAW_PLIES);
  });

  it("tripla repetição", () => {
    let s = pos({ a1: "W", h4: "B" });
    const cycle = [
      ["a1", "b2"],
      ["h4", "g5"],
      ["b2", "a1"],
      ["g5", "h4"],
    ];
    for (let k = 0; k < 2; k++)
      for (const p of cycle) s = engine.applyMove(s, engine.turn(s)!, { path: p });
    expect(engine.result(s)).toEqual({ winner: null, reason: "threefold-repetition" });
  });

  it("lance de peça comum zera a contagem de damas", () => {
    let s = pos({ a1: "W", h2: "B", a3: "w", h6: "b" });
    s = engine.applyMove(s, 0, { path: ["a1", "b2"] });
    expect(s.kingOnlyPlies).toBe(1);
    s = engine.applyMove(s, 1, { path: ["h6", "g5"] });
    expect(s.kingOnlyPlies).toBe(0);
  });

  it("lixo da rede é recusado", () => {
    const s = engine.init("s");
    const bad: unknown[] = [
      null,
      "c3-d4",
      { path: "c3d4" },
      { path: ["c3"] },
      { path: ["c3", "c4"] }, // casa clara
      { path: ["c3", "z9"] },
      { path: [1, 2] },
      { path: Array.from({ length: 20 }, () => "c3") },
      { path: [["c3"], "d4"] },
    ];
    for (const b of bad) expect(() => engine.parseMove(b)).toThrow(IllegalMoveError);
    expect(() => engine.applyMove(s, 0, { path: ["c3", "e5"] })).toThrow("illegal-move");
    expect(() => engine.applyMove(s, 1, { path: ["b6", "a5"] })).toThrow("not-your-turn");
  });

  it("acordo de empate e desistência", () => {
    let s = engine.init("s");
    s = offerDraw(s, 1);
    expect(engine.result(acceptDraw(s, 0))).toEqual({ winner: null, reason: "agreement" });
    expect(engine.result(engine.forfeit(engine.init("s"), 0, "timeout"))).toEqual({
      winner: 1,
      reason: "timeout",
    });
  });

  it("applyMove não altera o estado original", () => {
    const s = engine.init("s");
    const copy = JSON.stringify(s);
    engine.applyMove(s, 0, engine.legalMoves(s, 0)[0]!);
    expect(JSON.stringify(s)).toBe(copy);
  });
});

describe("damas — fuzz", () => {
  it("300 partidas aleatórias terminam sem erro e respeitam legalMoves", () => {
    const reasons: Record<string, number> = {};
    for (let g = 0; g < 300; g++) {
      const rng = createRng(`damas-fuzz-${g}`);
      let s = engine.init(`seed-${g}`);
      let plies = 0;
      while (engine.result(s) === null) {
        const seat = engine.turn(s) as Seat;
        const moves = engine.legalMoves(s, seat);
        expect(moves.length).toBeGreaterThan(0);
        if (rng.int(15) === 0) {
          expect(() => engine.applyMove(s, (1 - seat) as Seat, moves[0]!)).toThrow(
            IllegalMoveError,
          );
          // caminho truncado de uma captura múltipla é recusado
          const multi = moves.find((m) => m.path.length > 2);
          if (multi)
            expect(() => engine.applyMove(s, seat, { path: multi.path.slice(0, 2) })).toThrow(
              IllegalMoveError,
            );
        }
        const move = moves[rng.int(moves.length)]!;
        s = engine.applyMove(s, seat, engine.parseMove(JSON.parse(JSON.stringify(move))));
        plies++;
        if (plies > 2000) throw new Error("partida não terminou");
      }
      const res = engine.result(s)!;
      reasons[res.reason] = (reasons[res.reason] ?? 0) + 1;
      const v0 = JSON.parse(JSON.stringify(engine.view(s, 0)));
      expect(v0).toEqual(engine.view(s, 1));
      // contagem de peças consistente: nunca mais de 12 de cada cor
      const w = [...s.board].filter((c) => c === "w" || c === "W").length;
      const b = [...s.board].filter((c) => c === "b" || c === "B").length;
      expect(w).toBeLessThanOrEqual(12);
      expect(b).toBeLessThanOrEqual(12);
    }
    expect(Object.keys(reasons).length).toBeGreaterThan(1);
  }, 120_000);
});
