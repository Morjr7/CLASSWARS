import { describe, expect, it } from "vitest";
import { createRng } from "../rng";
import { IllegalMoveError } from "../types";
import type { Seat } from "../types";
import { chooseDominoMove, determinize, opponentVoids } from "./bot";
import { engine, fullSet, handPips, lineEnds, lineTiles, tileKey, DEFAULT_TARGET } from "./engine";
import type { DominoState, Tile } from "./engine";

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

function allTilesInState(s: DominoState): string[] {
  return [...s.hands[0], ...s.hands[1], ...s.boneyard, ...lineTiles(s.line)].map(tileKey).sort();
}

describe("dominó — distribuição", () => {
  it("28 pedras, 7 para cada, 14 no monte, sem repetição", () => {
    const s = engine.init("abc");
    expect(s.hands[0]).toHaveLength(7);
    expect(s.hands[1]).toHaveLength(7);
    expect(s.boneyard).toHaveLength(14);
    expect(new Set(allTilesInState(s)).size).toBe(28);
    expect(allTilesInState(s)).toEqual(fullSet().map(tileKey).sort());
  });

  it("é determinístico pela semente", () => {
    expect(engine.init("x1")).toEqual(engine.init("x1"));
    expect(engine.init("x1").hands).not.toEqual(engine.init("x2").hands);
  });

  it("espelhado: mesmas mãos trocadas entre os jogadores", () => {
    const a = engine.init("torneio-7");
    const b = engine.init("torneio-7", { mirror: true });
    expect(b.hands[0]).toEqual(a.hands[1]);
    expect(b.hands[1]).toEqual(a.hands[0]);
    expect(b.boneyard).toEqual(a.boneyard);
    expect(b.handStarter).toBe(other(a.handStarter));
  });

  it("meta padrão 50 e opção de torneio 100", () => {
    expect(engine.init("s").target).toBe(DEFAULT_TARGET);
    expect(engine.init("s", { target: 100 }).target).toBe(100);
    expect(engine.init("s", { target: "lixo" }).target).toBe(DEFAULT_TARGET);
  });
});

describe("dominó — saída", () => {
  it("primeira mão: sai quem tem a maior bucha, obrigatoriamente com ela", () => {
    for (let i = 0; i < 50; i++) {
      const s = engine.init(`saida-${i}`);
      const starter = s.turn!;
      const doubles = [...s.hands[0], ...s.hands[1]].filter((t) => t[0] === t[1]);
      if (doubles.length) {
        const max = Math.max(...doubles.map((t) => t[0]));
        expect(s.opener).toEqual([max, max]);
        expect(s.hands[starter].some((t) => tileKey(t) === `${max}-${max}`)).toBe(true);
      }
      const legal = engine.legalMoves(s, starter);
      expect(legal).toHaveLength(1);
      expect(legal[0]!.tile).toEqual(s.opener);
      expect(engine.legalMoves(s, other(starter))).toEqual([]);
      const wrong = s.hands[starter].find((t) => tileKey(t) !== tileKey(s.opener!));
      if (wrong) {
        expect(() =>
          engine.applyMove(s, starter, { type: "play", tile: wrong, side: "left" }),
        ).toThrow(IllegalMoveError);
      }
    }
  });
});

describe("dominó — jogadas", () => {
  it("recusa vez errada, pedra fora da mão, pedra que não encaixa", () => {
    const s = engine.init("regras-1");
    const p = s.turn!;
    const q = other(p);
    expect(() =>
      engine.applyMove(s, q, { type: "play", tile: s.hands[q][0]!, side: "left" }),
    ).toThrow("not-your-turn");
    const s1 = engine.applyMove(s, p, engine.legalMoves(s, p)[0]!);
    const t = s1.turn!;
    const notMine = s1.hands[other(t)][0]!;
    expect(() => engine.applyMove(s1, t, { type: "play", tile: notMine, side: "left" })).toThrow(
      "tile-not-in-hand",
    );
    const ends = lineEnds(s1.line)!;
    const misfit = s1.hands[t].find((x) => !x.includes(ends[0]) && !x.includes(ends[1]));
    if (misfit) {
      expect(() => engine.applyMove(s1, t, { type: "play", tile: misfit, side: "left" })).toThrow(
        "tile-does-not-fit",
      );
    }
  });

  it("applyMove não altera o estado original", () => {
    const s = engine.init("puro");
    const copy = JSON.parse(JSON.stringify(s));
    engine.applyMove(s, s.turn!, engine.legalMoves(s, s.turn!)[0]!);
    expect(s).toEqual(copy);
  });

  it("compra do monte até conseguir jogar; quando não há jogada a vez nunca fica presa", () => {
    // Monta uma situação: pontas 6|6 e o jogador 1 sem 6 na mão.
    const s = engine.init("compra");
    const st: DominoState = JSON.parse(JSON.stringify(s));
    const all = fullSet();
    const take = (k: string) => all.find((t) => tileKey(t) === k)! as Tile;
    st.hands = [
      [take("6-6"), take("0-0")],
      [take("1-2"), take("1-3")],
    ];
    st.boneyard = [take("2-3"), take("4-5"), take("5-6"), take("0-1")];
    st.line = { center: null, left: [], right: [] };
    st.turn = 0;
    st.opener = [6, 6];
    st.log = [];
    const after = engine.applyMove(st, 0, { type: "play", tile: [6, 6], side: "left" });
    // jogador 1 comprou 2-3, 4-5 e 5-6 (essa encaixa) e agora é a vez dele
    expect(after.turn).toBe(1);
    expect(after.hands[1].map(tileKey)).toEqual(["1-2", "1-3", "2-3", "4-5", "5-6"]);
    expect(after.boneyard.map(tileKey)).toEqual(["0-1"]);
    expect(after.log.at(-1)).toEqual({ t: "draw", seat: 1, count: 3, ends: [6, 6] });
  });

  it("passa quando o monte acabou e tranca quando ninguém joga (menos pontos vence)", () => {
    const s = engine.init("tranca");
    const st: DominoState = JSON.parse(JSON.stringify(s));
    const all = fullSet();
    const take = (k: string) => all.find((t) => tileKey(t) === k)! as Tile;
    st.hands = [
      [take("6-6"), take("0-1")],
      [take("2-3"), take("4-5")],
    ];
    st.boneyard = [];
    st.line = { center: null, left: [], right: [] };
    st.turn = 0;
    st.opener = [6, 6];
    st.score = [0, 0];
    st.log = [];
    const after = engine.applyMove(st, 0, { type: "play", tile: [6, 6], side: "left" });
    // 1 passa, 0 passa -> trancado; 0 tem 1 ponto, 1 tem 14 -> 0 vence e soma 14
    expect(after.lastHand).toMatchObject({
      winner: 0,
      reason: "blocked",
      points: 14,
      pips: [1, 14],
    });
    expect(after.score).toEqual([14, 0]);
    expect(after.handNo).toBe(2);
    expect(after.turn).toBe(0); // quem ganhou sai na próxima
    expect(after.opener).toBeNull();
  });

  it("trancado com empate na soma: ninguém pontua e alterna quem sai", () => {
    const s = engine.init("empate");
    const st: DominoState = JSON.parse(JSON.stringify(s));
    const all = fullSet();
    const take = (k: string) => all.find((t) => tileKey(t) === k)! as Tile;
    st.hands = [[take("6-6"), take("2-3")], [take("1-4")]];
    st.boneyard = [];
    st.line = { center: null, left: [], right: [] };
    st.turn = 0;
    st.handStarter = 0;
    st.opener = [6, 6];
    st.score = [3, 4];
    st.log = [];
    const after = engine.applyMove(st, 0, { type: "play", tile: [6, 6], side: "left" });
    expect(after.lastHand).toMatchObject({ winner: null, reason: "blocked", points: 0 });
    expect(after.score).toEqual([3, 4]);
    expect(after.turn).toBe(1);
  });

  it("batida: soma os pontos da mão do adversário e termina ao chegar na meta", () => {
    const s = engine.init("batida");
    const st: DominoState = JSON.parse(JSON.stringify(s));
    const all = fullSet();
    const take = (k: string) => all.find((t) => tileKey(t) === k)! as Tile;
    st.hands = [[take("5-6")], [take("0-1"), take("6-6")]];
    st.boneyard = [];
    st.line = { center: { tile: [6, 6], a: 6, b: 6, seat: 1 }, left: [], right: [] };
    st.turn = 0;
    st.score = [45, 10];
    const after = engine.applyMove(st, 0, { type: "play", tile: [5, 6], side: "right" });
    expect(after.lastHand).toMatchObject({ winner: 0, reason: "domino", points: 13 });
    expect(after.result).toEqual({ winner: 0, reason: "points", score: [58, 10] });
    expect(engine.turn(after)).toBeNull();
    expect(engine.legalMoves(after, 0)).toEqual([]);
    expect(() => engine.applyMove(after, 0, { type: "play", tile: [0, 1], side: "left" })).toThrow(
      "game-over",
    );
  });

  it("encaixa a pedra virando o número certo para fora", () => {
    const s = engine.init("vira");
    const st: DominoState = JSON.parse(JSON.stringify(s));
    st.hands = [
      [
        [2, 6],
        [0, 0],
      ],
      [[1, 2]],
    ];
    st.boneyard = [];
    st.line = { center: { tile: [6, 6], a: 6, b: 6, seat: 1 }, left: [], right: [] };
    st.turn = 0;
    const after = engine.applyMove(st, 0, { type: "play", tile: [6, 2], side: "left" });
    expect(after.line.left[0]).toMatchObject({ inner: 6, outer: 2 });
    expect(lineEnds(after.line)).toEqual([2, 6]);
  });
});

describe("dominó — parseMove (dados da rede)", () => {
  const bad: unknown[] = [
    null,
    undefined,
    1,
    "play",
    [],
    {},
    { type: "draw" },
    { type: "play" },
    { type: "play", tile: [1] },
    { type: "play", tile: [1, 7] },
    { type: "play", tile: [-1, 2] },
    { type: "play", tile: [1.5, 2] },
    { type: "play", tile: ["1", 2] },
    { type: "play", tile: [1, 2], side: "up" },
    { type: "play", tile: { 0: 1, 1: 2, length: 2 } },
  ];
  it.each(bad.map((b) => [JSON.stringify(b) ?? String(b), b]))("recusa %s", (_label, raw) => {
    expect(() => engine.parseMove(raw)).toThrow(IllegalMoveError);
  });
  it("normaliza e descarta campos extras", () => {
    expect(engine.parseMove({ type: "play", tile: [5, 2], side: "right", hack: true })).toEqual({
      type: "play",
      tile: [2, 5],
      side: "right",
    });
  });
});

describe("dominó — visão não vaza informação escondida", () => {
  it("a JSON da visão não contém pedras do adversário nem do monte, nem a semente", () => {
    for (let g = 0; g < 40; g++) {
      let s = engine.init(`vaza-${g}`);
      const rng = createRng(`vaza-moves-${g}`);
      for (let step = 0; step < 60 && !s.result; step++) {
        for (const seat of [0, 1] as Seat[]) {
          const v = engine.view(s, seat);
          const json = JSON.stringify(v);
          expect(json).not.toContain(s.seed);
          expect(v.myHand.map(tileKey).sort()).toEqual(s.hands[seat].map(tileKey).sort());
          expect(v.opponentCount).toBe(s.hands[other(seat)].length);
          expect(v.boneyardCount).toBe(s.boneyard.length);
          // nenhuma pedra escondida aparece em lugar nenhum da visão atual (exceto lastHand, já revelado)
          const { lastHand: _lh, ...rest } = v;
          const visible = new Set<string>();
          const walk = (o: unknown) => {
            if (
              Array.isArray(o) &&
              o.length === 2 &&
              typeof o[0] === "number" &&
              typeof o[1] === "number"
            ) {
              visible.add(tileKey(o as [number, number]));
            } else if (Array.isArray(o)) o.forEach(walk);
            else if (o && typeof o === "object") Object.values(o).forEach(walk);
          };
          walk({
            myHand: rest.myHand,
            line: rest.line,
            legal: rest.legal,
            log: rest.log.filter((e) => e.t === "play"),
          });
          const hidden = [...s.hands[other(seat)], ...s.boneyard].map(tileKey);
          for (const h of hidden) expect(visible.has(h)).toBe(false);
          expect(JSON.stringify(rest)).not.toContain('"hands"');
          expect(JSON.stringify(rest)).not.toContain('"boneyard"');
        }
        const t = s.turn!;
        const legal = engine.legalMoves(s, t);
        s = engine.applyMove(s, t, legal[rng.int(legal.length)]!);
      }
    }
  }, 30_000);
});

describe("dominó — tempo esgotado e desistência", () => {
  it("duas primeiras vezes o motor joga sozinho; na terceira perde", () => {
    let s = engine.init("relogio");
    const p = s.turn!;
    s = engine.forfeit(s, p, "timeout");
    expect(s.result).toBeNull();
    expect(s.timeouts[p]).toBe(1);
    // espera a vez de p de novo
    let guard = 0;
    while (s.turn !== p && !s.result && guard++ < 50) {
      const t = s.turn!;
      s = engine.applyMove(s, t, engine.legalMoves(s, t)[0]!);
    }
    if (!s.result) {
      s = engine.forfeit(s, p, "timeout");
      expect(s.timeouts[p]).toBe(2);
      guard = 0;
      while (s.turn !== p && !s.result && guard++ < 50) {
        const t = s.turn!;
        s = engine.applyMove(s, t, engine.legalMoves(s, t)[0]!);
      }
      if (!s.result) {
        s = engine.forfeit(s, p, "timeout");
        expect(s.result).toMatchObject({ winner: other(p), reason: "timeout" });
      }
    }
  });
  it("timeout fora da vez não faz nada; desistência perde na hora", () => {
    const s = engine.init("desiste");
    const q = other(s.turn!);
    expect(engine.forfeit(s, q, "timeout")).toBe(s);
    expect(engine.forfeit(s, q, "resign").result).toMatchObject({
      winner: s.turn,
      reason: "resign",
    });
    expect(engine.forfeit(s, s.turn!, "disconnect").result).toMatchObject({
      winner: q,
      reason: "disconnect",
    });
  });
});

describe("dominó — bot", () => {
  it("determinização respeita contagens e números que o adversário não tem", () => {
    let s = engine.init("det");
    const rng = createRng("det-moves");
    for (let i = 0; i < 12 && !s.result; i++) {
      const t = s.turn!;
      const legal = engine.legalMoves(s, t);
      s = engine.applyMove(s, t, legal[rng.int(legal.length)]!);
    }
    if (s.result) return;
    const seat = s.turn!;
    const view = engine.view(s, seat);
    const voids = opponentVoids(view);
    for (let i = 0; i < 20; i++) {
      const d = determinize(view, createRng(`d${i}`), voids);
      expect(d.hands[other(seat)]).toHaveLength(view.opponentCount);
      expect(d.boneyard).toHaveLength(view.boneyardCount);
      expect(new Set(allTilesInState(d)).size).toBe(28);
      expect(d.hands[seat].map(tileKey).sort()).toEqual(s.hands[seat].map(tileKey).sort());
    }
  });

  it("os três níveis sempre devolvem jogadas válidas", () => {
    for (const level of ["facil", "medio", "dificil"] as const) {
      let s = engine.init(`bot-${level}`);
      for (let i = 0; i < 200 && !s.result; i++) {
        const t = s.turn!;
        const m = chooseDominoMove(engine.view(s, t), t, level, `r${i}`);
        s = engine.applyMove(s, t, m);
      }
      expect(s.result).not.toBeNull();
    }
  }, 30_000);

  it("difícil vence o fácil na maioria das partidas", () => {
    let hardWins = 0;
    const games = 16;
    for (let g = 0; g < games; g++) {
      let s = engine.init(`duelo-${g}`, { target: 30 });
      const hardSeat: Seat = (g % 2) as Seat;
      for (let i = 0; i < 400 && !s.result; i++) {
        const t = s.turn!;
        const lvl = t === hardSeat ? "dificil" : "facil";
        s = engine.applyMove(s, t, chooseDominoMove(engine.view(s, t), t, lvl, `g${g}m${i}`));
      }
      if (s.result?.winner === hardSeat) hardWins++;
    }
    expect(hardWins).toBeGreaterThanOrEqual(games / 2);
  }, 60_000);
});

describe("dominó — fuzz", () => {
  it("300 partidas aleatórias nunca quebram, conservam as 28 pedras e terminam", () => {
    for (let g = 0; g < 300; g++) {
      const mirror = g % 3 === 0;
      let s = engine.init(`fuzz-${g}`, { mirror });
      const rng = createRng(`fuzz-moves-${g}`);
      let steps = 0;
      while (!engine.result(s)) {
        steps++;
        expect(steps).toBeLessThan(5000);
        const t = engine.turn(s);
        expect(t === 0 || t === 1).toBe(true);
        const legal = engine.legalMoves(s, t!);
        expect(legal.length).toBeGreaterThan(0);
        expect(engine.legalMoves(s, other(t!))).toEqual([]);
        // às vezes manda lixo para o motor
        if (rng.next() < 0.05) {
          expect(() => engine.applyMove(s, other(t!), legal[0]!)).toThrow(IllegalMoveError);
        }
        // de vez em quando o tempo esgota (motor joga sozinho)
        if (rng.next() < 0.01) s = engine.forfeit(s, t!, "timeout");
        else s = engine.applyMove(s, t!, legal[rng.int(legal.length)]!);
        if (!s.result) {
          expect(allTilesInState(s)).toEqual(fullSet().map(tileKey).sort());
          expect(handPips(s.hands[0]) + handPips(s.hands[1])).toBeGreaterThan(0);
        }
      }
      const r = engine.result(s)!;
      if (r.reason === "points") {
        expect(s.score[r.winner!]).toBeGreaterThanOrEqual(s.target);
        expect(r.score).toEqual(s.score);
      }
      expect(engine.turn(s)).toBeNull();
    }
  }, 120_000);
});
