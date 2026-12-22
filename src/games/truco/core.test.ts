import { describe, expect, it } from "vitest";
import { IllegalMoveError } from "../types";
import { cardStrength, manilhaRankFromVira, DECK, type Card } from "./cards";
import { handWinnerFromRounds } from "./core";
import { engine as paulista } from "../truco-paulista/engine";
import { engine as mineiro } from "../truco-mineiro/engine";
import { assertNoLeak, cardsIn, play, rig } from "./testkit";

describe("baralho", () => {
  it("tem 40 cartas sem 8, 9 e 10", () => {
    expect(DECK).toHaveLength(40);
    expect(new Set(DECK).size).toBe(40);
    expect(DECK.some((c) => /^(8|9|10)/.test(c))).toBe(false);
  });
  it("manilha é a carta seguinte à vira (circular)", () => {
    expect(manilhaRankFromVira("7o")).toBe("Q");
    expect(manilhaRankFromVira("3p")).toBe("4");
    expect(manilhaRankFromVira("Qc")).toBe("J");
    expect(manilhaRankFromVira("Ke")).toBe("A");
  });
});

describe("regras de empate das rodadas", () => {
  it.each([
    [[0, 0], 0],
    [[1, 1], 1],
    [[0, "tie"], 0],
    [["tie", 1], 1],
    [[0, 1], undefined],
    [["tie", "tie"], undefined],
    [[0, 1, 1], 1],
    [[0, 1, "tie"], 0],
    [[1, 0, "tie"], 1],
    [["tie", "tie", 0], 0],
    [["tie", "tie", "tie"], null],
  ] as const)("%j → %s", (rounds, expected) => {
    expect(handWinnerFromRounds(rounds as unknown as (0 | 1 | "tie")[])).toBe(expected);
  });
});

for (const [name, engine] of [
  ["paulista", paulista],
  ["mineiro", mineiro],
] as const) {
  const base = name === "paulista" ? 1 : 2;
  const ladder = name === "paulista" ? [1, 3, 6, 9, 12] : [2, 4, 6, 10, 12];
  const last = name === "paulista" ? 11 : 10;
  const lastStake = name === "paulista" ? 3 : 4;
  // vira 7c → manilha Q (paulista); nenhuma das cartas abaixo é manilha em nenhuma variante
  const hands: [Card[], Card[]] = [
    ["3o", "Ko", "5e"],
    ["2o", "Jo", "6e"],
  ];

  describe(`motor ${name}`, () => {
    it("começa com 3 cartas para cada e alguém na vez", () => {
      const s = engine.init("abc");
      expect(s.hands[0]).toHaveLength(3);
      expect(s.hands[1]).toHaveLength(3);
      expect(engine.turn(s)).not.toBeNull();
      if (name === "paulista") expect(s.vira).not.toBeNull();
      else expect(s.vira).toBeNull();
      const all = [...s.hands[0], ...s.hands[1], ...(s.vira ? [s.vira] : [])];
      expect(new Set(all).size).toBe(all.length);
    });

    it("é determinístico pela semente", () => {
      expect(engine.init("x")).toEqual(engine.init("x"));
      expect(engine.init("x")).not.toEqual(engine.init("y"));
    });

    it("mão sem pedido vale o valor base", () => {
      let s = rig(engine, { hands, vira: "7c" });
      s = play(engine, s, 0, 0); // 3
      s = play(engine, s, 1, 0); // 2 → 0 ganha
      expect(s.rounds[0]?.winner).toBe(0);
      expect(s.toPlay).toBe(0);
      s = play(engine, s, 0, 1); // K
      s = play(engine, s, 1, 1); // J → 0 ganha
      expect(s.score).toEqual([base, 0]);
      expect(s.handNo).toBe(2);
      expect(s.lastHand?.reason).toBe("rounds");
    });

    it("truco aceito vale o próximo degrau; correr dá o valor anterior", () => {
      let s = rig(engine, { hands, vira: "7c" });
      s = engine.applyMove(s, 0, { t: "raise" });
      expect(engine.turn(s)).toBe(1);
      expect(engine.legalMoves(s, 0)).toEqual([]);
      const r = engine.applyMove(s, 1, { t: "run" });
      expect(r.score).toEqual([base, 0]);
      expect(r.lastHand?.reason).toBe("run");
      s = engine.applyMove(s, 1, { t: "accept" });
      expect(s.stake).toBe(ladder[1]);
      expect(engine.turn(s)).toBe(0);
      // quem pediu não pode pedir de novo
      expect(engine.legalMoves(s, 0).some((m) => m.t === "raise")).toBe(false);
      s = play(engine, s, 0, 0);
      // o outro pode pedir seis na vez dele
      expect(engine.legalMoves(s, 1).some((m) => m.t === "raise")).toBe(true);
      s = engine.applyMove(s, 1, { t: "raise" });
      expect(s.pending).toEqual({ by: 1, level: 2 });
      const ran = engine.applyMove(s, 0, { t: "run" });
      expect(ran.score).toEqual([0, ladder[1]]);
    });

    it("aumentar sobe a escada até doze e para", () => {
      let s = rig(engine, { hands, vira: "7c" });
      s = engine.applyMove(s, 0, { t: "raise" }); // truco
      s = engine.applyMove(s, 1, { t: "raise" }); // seis
      s = engine.applyMove(s, 0, { t: "raise" }); // nove
      s = engine.applyMove(s, 1, { t: "raise" }); // doze
      expect(s.pending).toEqual({ by: 1, level: 4 });
      expect(engine.legalMoves(s, 0).map((m) => m.t)).toEqual(["accept", "run"]);
      const ran = engine.applyMove(s, 0, { t: "run" });
      expect(ran.score).toEqual([0, ladder[3]]);
      s = engine.applyMove(s, 0, { t: "accept" });
      expect(s.stake).toBe(12);
      expect(engine.turn(s)).toBe(0);
      s = play(engine, s, 0, 0);
      s = play(engine, s, 1, 0);
      s = play(engine, s, 0, 1);
      s = play(engine, s, 1, 1);
      expect(s.result).toEqual({ winner: 0, reason: "points", score: [12, 0] });
    });

    it("empate: quem abriu a rodada empatada abre a próxima; empate na 1ª → quem ganhar a 2ª", () => {
      let s = rig(engine, {
        hands: [
          ["3o", "Ko", "5e"],
          ["3e", "Jo", "6e"],
        ],
        vira: "7c",
        starter: 1,
      });
      s = play(engine, s, 1, 0); // 3
      s = play(engine, s, 0, 0); // 3 → empate
      expect(s.rounds[0]?.winner).toBe("tie");
      expect(s.toPlay).toBe(1);
      s = play(engine, s, 1, 1); // J
      s = play(engine, s, 0, 1); // K → 0 ganha a mão
      expect(s.score).toEqual([base, 0]);
    });

    it("empate nas três: ninguém pontua", () => {
      let s = rig(engine, {
        hands: [
          ["3o", "Ko", "5o"],
          ["3e", "Ke", "5e"],
        ],
        vira: "7c",
      });
      for (let i = 0; i < 3; i++) {
        s = play(engine, s, s.toPlay, i);
        s = play(engine, s, s.toPlay, i);
      }
      expect(s.score).toEqual([0, 0]);
      expect(s.lastHand?.reason).toBe("all-tied");
      expect(s.handNo).toBe(2);
    });

    it("carta encoberta: só a partir da 2ª rodada, perde de qualquer carta e não aparece para o adversário", () => {
      let s = rig(engine, { hands, vira: "7c" });
      expect(engine.legalMoves(s, 0).some((m) => m.t === "play" && m.covered)).toBe(false);
      expect(() => play(engine, s, 0, 0, true)).toThrow(IllegalMoveError);
      s = play(engine, s, 0, 2); // 5e
      s = play(engine, s, 1, 2); // 6e → 1 ganha
      expect(engine.legalMoves(s, 1).some((m) => m.t === "play" && m.covered)).toBe(true);
      s = play(engine, s, 1, 0, true); // 2o encoberta
      const v0 = engine.view(s, 0);
      expect(v0.rounds[1]?.plays[1]).toEqual({ card: null, covered: true });
      expect(cardsIn(JSON.stringify(v0))).not.toContain("2o");
      expect(engine.view(s, 1).rounds[1]?.plays[1]).toEqual({ card: "2o", covered: true });
      s = play(engine, s, 0, 1); // K vence a encoberta
      expect(s.rounds[1]?.winner).toBe(0);
      assertNoLeak(s, engine.view(s, 0), 0);
    });

    it(`mão de ${last === 11 ? "onze" : "dez"}: decide jogar (vale ${lastStake}) ou correr (adversário ganha ${base})`, () => {
      let s = rig(engine, { hands, vira: "7c", score: [last - base, 0] });
      s = play(engine, s, 0, 0);
      s = play(engine, s, 1, 0);
      s = play(engine, s, 0, 1);
      s = play(engine, s, 1, 1);
      expect(s.score).toEqual([last, 0]);
      expect(s.special).toBe("last");
      expect(s.phase).toBe("decide");
      expect(engine.turn(s)).toBe(0);
      expect(engine.legalMoves(s, 0)).toEqual([{ t: "accept" }, { t: "run" }]);
      expect(engine.view(s, 0).hand.every((c) => c !== "hidden")).toBe(true);
      const ran = engine.applyMove(s, 0, { t: "run" });
      expect(ran.score).toEqual([last, base]);
      expect(ran.lastHand?.reason).toBe("last-run");
      const ok = engine.applyMove(s, 0, { t: "accept" });
      expect(ok.stake).toBe(lastStake);
      expect(ok.phase).toBe("play");
      const who = engine.turn(ok) as 0 | 1;
      expect(engine.legalMoves(ok, who).some((m) => m.t === "raise")).toBe(false);
    });

    it("mão de ferro: os dois na última mão jogam no escuro e sem truco", () => {
      let s = rig(engine, { hands, vira: "7c", score: [last - base, last] });
      s = play(engine, s, 0, 0);
      s = play(engine, s, 1, 0);
      s = play(engine, s, 0, 1);
      s = play(engine, s, 1, 1);
      expect(s.special).toBe("iron");
      expect(s.phase).toBe("play");
      const who = engine.turn(s) as 0 | 1;
      const v = engine.view(s, who);
      expect(v.hand).toEqual(["hidden", "hidden", "hidden"]);
      expect(cardsIn(JSON.stringify(v.hand))).toEqual([]);
      expect(v.legal.some((m) => m.t === "raise")).toBe(false);
      expect(v.legal.some((m) => m.t === "play" && m.covered)).toBe(false);
      assertNoLeak(s, v, who);
    });

    it("jogada fora da vez ou inválida é recusada", () => {
      const s = rig(engine, { hands, vira: "7c" });
      expect(() => play(engine, s, 1, 0)).toThrow(IllegalMoveError);
      expect(() => engine.applyMove(s, 0, { t: "accept" })).toThrow(IllegalMoveError);
      expect(() => play(engine, s, 0, 5)).toThrow(IllegalMoveError);
      const after = play(engine, s, 0, 0);
      expect(() => play(engine, play(engine, after, 1, 0), 0, 0)).toThrow(IllegalMoveError); // posição já jogada
    });

    it("applyMove não altera o estado original", () => {
      const s = rig(engine, { hands, vira: "7c" });
      const copy = JSON.parse(JSON.stringify(s));
      play(engine, s, 0, 0);
      engine.applyMove(s, 0, { t: "raise" });
      expect(s).toEqual(copy);
    });

    it("parseMove rejeita lixo", () => {
      expect(engine.parseMove({ t: "play", slot: 1 })).toEqual({
        t: "play",
        slot: 1,
        covered: false,
      });
      expect(engine.parseMove({ t: "raise" })).toEqual({ t: "raise" });
      for (const bad of [
        null,
        undefined,
        42,
        "play",
        [],
        {},
        { t: "play" },
        { t: "play", slot: 3 },
        { t: "play", slot: -1 },
        { t: "play", slot: 1.5 },
        { t: "play", slot: "1" },
        { t: "play", slot: 1, covered: "yes" },
        { t: "play", slot: 1, card: "3p" },
        { t: "raise", by: 1 },
        { t: "win" },
        { t: "__proto__" },
      ])
        expect(() => engine.parseMove(bad)).toThrow(IllegalMoveError);
    });

    it("desistência e tempo esgotado", () => {
      const s = rig(engine, { hands, vira: "7c" });
      expect(engine.forfeit(s, 0, "resign").result).toEqual({
        winner: 1,
        reason: "resign",
        score: [0, 0],
      });
      expect(engine.forfeit(s, 1, "disconnect").result?.winner).toBe(0);
      // 1º tempo esgotado: joga a primeira carta sozinho
      let t = engine.forfeit(s, 0, "timeout");
      expect(t.timeouts).toEqual([1, 0]);
      expect(t.hands[0][0]).toBeNull();
      expect(engine.turn(t)).toBe(1);
      // tempo esgotado ao responder truco = corre
      t = engine.applyMove(t, 1, { t: "raise" });
      t = engine.forfeit(t, 0, "timeout");
      expect(t.timeouts).toEqual([2, 0]);
      expect(t.score).toEqual([0, base]);
      // 3º = perde a partida
      const who = engine.turn(t) as 0 | 1;
      let u = { ...t, timeouts: [2, 2] as [number, number] };
      u = engine.forfeit(u, who, "timeout");
      expect(u.result).toEqual({ winner: who === 0 ? 1 : 0, reason: "timeout", score: [0, base] });
      // fora da vez: nada muda
      expect(engine.forfeit(s, 1, "timeout")).toBe(s);
    });

    it("visão não vaza mão do adversário, baralho nem semente", () => {
      const s = engine.init("semente-secreta-123");
      for (const seat of [0, 1] as const) {
        const v = engine.view(s, seat);
        assertNoLeak(s, v, seat);
        const opp = s.hands[seat === 0 ? 1 : 0];
        for (const c of opp) expect(cardsIn(JSON.stringify(v))).not.toContain(c);
        expect(JSON.stringify(v)).not.toContain("semente-secreta");
        expect(v.oppCards).toBe(3);
      }
    });
  });
}

describe("força das cartas", () => {
  it("paulista: manilhas pela vira, paus > copas > espadas > ouros, acima do 3", () => {
    const rule = { kind: "vira" } as const;
    const v: Card = "7o"; // manilha Q
    const order: Card[] = [
      "Qp",
      "Qc",
      "Qe",
      "Qo",
      "3o",
      "2o",
      "Ao",
      "Ko",
      "Jo",
      "7e",
      "6o",
      "5o",
      "4o",
    ];
    for (let i = 0; i + 1 < order.length; i++)
      expect(cardStrength(order[i] as Card, rule, v)).toBeGreaterThan(
        cardStrength(order[i + 1] as Card, rule, v),
      );
    expect(cardStrength("3o", rule, v)).toBe(cardStrength("3p", rule, v)); // comuns do mesmo valor empatam
    // vira 3 → manilha 4: o 4 de paus vira a carta mais forte
    expect(cardStrength("4p", rule, "3c")).toBeGreaterThan(cardStrength("3p", rule, "3c"));
    expect(cardStrength("4o", rule, "3c")).toBeGreaterThan(cardStrength("3p", rule, "3c"));
  });
  it("mineiro: zap (4♣) > 7♥ > espadilha (A♠) > pica-fumo (7♦) > 3 > 2 > A > K > J > Q > 7 > 6 > 5 > 4", () => {
    const rule = { kind: "fixed", cards: ["4p", "7c", "Ae", "7o"] } as const;
    const order: Card[] = [
      "4p",
      "7c",
      "Ae",
      "7o",
      "3o",
      "2o",
      "Ao",
      "Ko",
      "Jo",
      "Qo",
      "7e",
      "6o",
      "5o",
      "4o",
    ];
    for (let i = 0; i + 1 < order.length; i++)
      expect(cardStrength(order[i] as Card, rule, null)).toBeGreaterThan(
        cardStrength(order[i + 1] as Card, rule, null),
      );
    expect(cardStrength("7e", rule, null)).toBe(cardStrength("7p", rule, null));
    expect(cardStrength("Ap", rule, null)).toBe(cardStrength("Ac", rule, null));
  });
});
