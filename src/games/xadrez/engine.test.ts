import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { IllegalMoveError, type Seat } from "../types";
import {
  acceptDraw,
  canEverMate,
  fastMoves,
  START_FEN,
  declineDraw,
  engine,
  materialSummary,
  offerDraw,
  type ChessMove,
  type ChessState,
} from "./engine";

function play(state: ChessState, moves: [string, string, string?][]): ChessState {
  let s = state;
  for (const [from, to, promotion] of moves) {
    const seat = engine.turn(s);
    if (seat === null) throw new Error("game over");
    const m: ChessMove = promotion ? { from, to, promotion: promotion as "q" } : { from, to };
    s = engine.applyMove(s, seat, m);
  }
  return s;
}

const fromFen = (fen: string) => engine.init("x", { fen });

describe("xadrez — posições conhecidas", () => {
  it("começa com 20 lances e brancas (seat 0) jogam", () => {
    const s = engine.init("seed");
    expect(engine.turn(s)).toBe(0);
    expect(engine.legalMoves(s, 0)).toHaveLength(20);
    expect(engine.legalMoves(s, 1)).toHaveLength(0);
  });

  it("mate do pastor/louco: pretas vencem por xeque-mate", () => {
    const s = play(engine.init("s"), [
      ["f2", "f3"],
      ["e7", "e5"],
      ["g2", "g4"],
      ["d8", "h4"],
    ]);
    expect(engine.result(s)).toEqual({ winner: 1, reason: "checkmate" });
    expect(engine.turn(s)).toBeNull();
    expect(engine.legalMoves(s, 0)).toEqual([]);
    expect(s.history.at(-1)?.san).toBe("Qh4#");
  });

  it("afogamento é empate", () => {
    // Brancas: Rc6? Posição clássica: rei preto a8, brancas Kb6 e Qc7?? -> usamos Qb6 após lance
    const s = fromFen("k7/8/1K6/8/8/8/8/2Q5 w - - 0 1");
    const after = engine.applyMove(s, 0, { from: "c1", to: "c7" });
    expect(engine.result(after)).toEqual({ winner: null, reason: "stalemate" });
  });

  it("en passant", () => {
    const s = play(engine.init("s"), [
      ["e2", "e4"],
      ["a7", "a6"],
      ["e4", "e5"],
      ["d7", "d5"],
    ]);
    const moves = engine.legalMoves(s, 0);
    expect(moves).toContainEqual({ from: "e5", to: "d6" });
    const after = engine.applyMove(s, 0, { from: "e5", to: "d6" });
    expect(after.history.at(-1)?.enPassant).toBe(true);
    expect(after.history.at(-1)?.captured).toBe("p");
    expect(after.fen.split(" ")[0]).toBe("rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR");
  });

  it("roque dos dois lados e proibição de rocar passando por xeque", () => {
    const s = fromFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
    const moves = engine.legalMoves(s, 0);
    expect(moves).toContainEqual({ from: "e1", to: "g1" });
    expect(moves).toContainEqual({ from: "e1", to: "c1" });
    const ks = engine.applyMove(s, 0, { from: "e1", to: "g1" });
    expect(ks.history.at(-1)?.castle).toBe("k");
    expect(ks.fen.startsWith("r3k2r/8/8/8/8/8/8/R4RK1 b kq")).toBe(true);
    // torre preta em f8 ataca f1: roque pequeno das brancas proibido
    const blocked = fromFen("4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1");
    expect(engine.legalMoves(blocked, 0)).not.toContainEqual({ from: "e1", to: "g1" });
    expect(() => engine.applyMove(blocked, 0, { from: "e1", to: "g1" })).toThrow(IllegalMoveError);
  });

  it("promoção exige escolher a peça e aceita subpromoção", () => {
    const s = fromFen("7k/P7/8/8/8/8/8/K7 w - - 0 1");
    expect(() => engine.applyMove(s, 0, { from: "a7", to: "a8" })).toThrow("promotion-required");
    const moves = engine.legalMoves(s, 0).filter((m) => m.from === "a7");
    expect(moves.map((m) => m.promotion).sort()).toEqual(["b", "n", "q", "r"]);
    const n = engine.applyMove(s, 0, { from: "a7", to: "a8", promotion: "n" });
    expect(n.fen.split(" ")[0]).toBe("N6k/8/8/8/8/8/8/K7");
    // promoção em lance comum é recusada
    expect(() =>
      engine.applyMove(engine.init("s"), 0, { from: "e2", to: "e4", promotion: "q" }),
    ).toThrow("unexpected-promotion");
  });

  it("tripla repetição é empate", () => {
    const shuffle: [string, string][] = [
      ["g1", "f3"],
      ["g8", "f6"],
      ["f3", "g1"],
      ["f6", "g8"],
    ];
    let s = play(engine.init("s"), shuffle);
    expect(engine.result(s)).toBeNull();
    s = play(s, shuffle);
    expect(engine.result(s)).toEqual({ winner: null, reason: "threefold-repetition" });
  });

  it("regra dos 50 lances", () => {
    const s = fromFen("4k3/8/8/8/8/8/R7/4K3 w - - 99 80");
    const after = engine.applyMove(s, 0, { from: "a2", to: "a3" });
    expect(engine.result(after)).toEqual({ winner: null, reason: "fifty-moves" });
  });

  it("material insuficiente após captura", () => {
    const s = fromFen("4k3/8/8/8/8/8/3q4/4K3 w - - 0 1");
    const after = engine.applyMove(s, 0, { from: "e1", to: "d2" });
    expect(engine.result(after)).toEqual({ winner: null, reason: "insufficient-material" });
  });

  it("tempo esgotado: perde, mas empata se o adversário não tem como dar mate", () => {
    const s = engine.init("s");
    expect(engine.result(engine.forfeit(s, 0, "timeout"))).toEqual({
      winner: 1,
      reason: "timeout",
    });
    const lone = fromFen("4k3/8/8/8/8/8/8/R3K3 b - - 0 1"); // pretas só com o rei
    expect(engine.result(engine.forfeit(lone, 0, "timeout"))).toEqual({
      winner: null,
      reason: "timeout-vs-insufficient-material",
    });
    expect(engine.result(engine.forfeit(lone, 1, "timeout"))).toEqual({
      winner: 0,
      reason: "timeout",
    });
    expect(engine.result(engine.forfeit(s, 1, "resign"))).toEqual({ winner: 0, reason: "resign" });
    // partida encerrada não muda mais
    const done = engine.forfeit(s, 1, "resign");
    expect(engine.forfeit(done, 0, "timeout")).toBe(done);
  });

  it("canEverMate cobre cavalo e bispos", () => {
    expect(canEverMate("4k3/8/8/8/8/8/8/1N2K3 w - - 0 1", "w")).toBe(false);
    expect(canEverMate("4k3/4p3/8/8/8/8/8/1N2K3 w - - 0 1", "w")).toBe(true);
    expect(canEverMate("4k3/8/8/8/8/8/8/2B1K3 w - - 0 1", "w")).toBe(false);
    expect(canEverMate("4k3/8/8/8/8/8/8/2BBK3 w - - 0 1", "w")).toBe(true);
    expect(canEverMate("4k3/8/8/8/8/8/8/4K2Q w - - 0 1", "w")).toBe(true);
  });

  it("vez errada, partida encerrada e lixo da rede são recusados", () => {
    const s = engine.init("s");
    expect(() => engine.applyMove(s, 1, { from: "e7", to: "e5" })).toThrow("not-your-turn");
    expect(() => engine.applyMove(s, 0, { from: "e2", to: "e5" })).toThrow("illegal-move");
    const bad: unknown[] = [
      null,
      "e2e4",
      42,
      [],
      {},
      { from: "e2" },
      { from: "e9", to: "e4" },
      { from: "e2", to: "e4", promotion: "k" },
      { from: "E2", to: "e4" },
      { from: { toString: () => "e2" }, to: "e4" },
      { from: "e2", to: "e4; drop table" },
    ];
    for (const b of bad) expect(() => engine.parseMove(b)).toThrow(IllegalMoveError);
    expect(engine.parseMove({ from: "e2", to: "e4", extra: "x" })).toEqual({
      from: "e2",
      to: "e4",
    });
    const over = engine.forfeit(s, 0, "resign");
    expect(() => engine.applyMove(over, 0, { from: "e2", to: "e4" })).toThrow("game-over");
  });

  it("applyMove não altera o estado original", () => {
    const s = engine.init("s");
    const copy = JSON.stringify(s);
    engine.applyMove(s, 0, { from: "e2", to: "e4" });
    expect(JSON.stringify(s)).toBe(copy);
  });

  it("oferta de empate", () => {
    let s = engine.init("s");
    s = offerDraw(s, 0);
    expect(s.drawOffer).toBe(0);
    expect(() => acceptDraw(s, 0)).toThrow("no-draw-offer");
    expect(declineDraw(s, 1).drawOffer).toBeNull();
    s = engine.applyMove(s, 0, { from: "e2", to: "e4" });
    expect(s.drawOffer).toBe(0); // quem ofereceu jogou: oferta continua
    const accepted = acceptDraw(s, 1);
    expect(engine.result(accepted)).toEqual({ winner: null, reason: "agreement" });
    const ignored = engine.applyMove(s, 1, { from: "e7", to: "e5" });
    expect(ignored.drawOffer).toBeNull(); // adversário jogou: oferta caiu
  });

  it("fastMoves (gerador interno) bate com a API pública do chess.js", () => {
    const fens = [
      START_FEN,
      "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
      "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1",
      "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8",
      "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3",
    ];
    for (const fen of fens) {
      const c = new Chess(fen);
      const pub = c
        .moves({ verbose: true })
        .map((m) => `${m.from}${m.to}${m.promotion ?? ""}`)
        .sort();
      const fast = fastMoves(c)
        .map((m) => `${m.from}${m.to}${m.promotion ?? ""}`)
        .sort();
      expect(fast).toEqual(pub);
    }
  });

  it("resumo de material", () => {
    const m = materialSummary("4k3/8/8/8/8/8/8/R3K3 w - - 0 1");
    expect(m.balance).toBe(5);
    expect(m.capturedByWhite).toEqual([
      "q",
      "r",
      "r",
      "b",
      "b",
      "n",
      "n",
      "p",
      "p",
      "p",
      "p",
      "p",
      "p",
      "p",
      "p",
    ]);
  });
});

describe("xadrez — fuzz", () => {
  it("300 partidas aleatórias terminam sem erro e respeitam legalMoves", () => {
    const reasons: Record<string, number> = {};
    for (let g = 0; g < 300; g++) {
      const rng = createRng(`fuzz-${g}`);
      let s = engine.init(`seed-${g}`);
      let plies = 0;
      while (engine.result(s) === null) {
        const seat = engine.turn(s) as Seat;
        const moves = engine.legalMoves(s, seat);
        expect(moves.length).toBeGreaterThan(0);
        // de vez em quando, tenta um lance ilegal/lixo: deve ser recusado com IllegalMoveError
        if (rng.int(20) === 0) {
          expect(() => engine.applyMove(s, (1 - seat) as Seat, moves[0]!)).toThrow(
            IllegalMoveError,
          );
          expect(() => engine.applyMove(s, seat, { from: "a1", to: "a1" })).toThrow(
            IllegalMoveError,
          );
        }
        const move = moves[rng.int(moves.length)]!;
        s = engine.applyMove(s, seat, engine.parseMove(JSON.parse(JSON.stringify(move))));
        plies++;
        if (plies > 1200) throw new Error("partida não terminou");
        // desistência aleatória rara
        if (rng.int(2000) === 0) s = engine.forfeit(s, seat, "resign");
      }
      const res = engine.result(s)!;
      reasons[res.reason] = (reasons[res.reason] ?? 0) + 1;
      // visão serializável e idêntica nos dois lados (sem informação escondida)
      const v0 = JSON.parse(JSON.stringify(engine.view(s, 0)));
      expect(v0).toEqual(engine.view(s, 1));
      expect(engine.turn(s)).toBeNull();
    }
    expect(Object.keys(reasons).length).toBeGreaterThan(1);
  }, 120_000);
});
