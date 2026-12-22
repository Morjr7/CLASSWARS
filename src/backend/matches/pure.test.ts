import { describe, expect, it } from "vitest";
import { eloDeltas, expectedScore, kFactor } from "./elo";
import { pickOpponent, ratingWindow, type QueueEntry } from "./pairing";
import { clockAfterMove, initialClock, isAbandoned, timedOutSeats } from "./timing";
import { CLOCKS } from "./config";
import { matchResultCode, matchXp, rankingPoints } from "./scoring";
import { submitMoveSchema, challengeCodeSchema } from "./schemas";

describe("Elo", () => {
  it("expectativa é simétrica e 0,5 entre iguais", () => {
    expect(expectedScore(1000, 1000)).toBeCloseTo(0.5);
    expect(expectedScore(1200, 1000) + expectedScore(1000, 1200)).toBeCloseTo(1);
  });
  it("vencer alguém melhor vale mais; bons perdem mais contra fracos", () => {
    const p = (rating: number) => ({ rating, placementGamesLeft: 0 });
    const [upset] = eloDeltas([p(1000), p(1400)], 0, 0);
    const [expected] = eloDeltas([p(1400), p(1000)], 0, 0);
    expect(upset).toBeGreaterThan(expected);
    const [, strongLoses] = eloDeltas([p(1000), p(1400)], 0, 0);
    expect(strongLoses).toBeLessThan(-20);
  });
  it("K maior nas partidas de classificação e menor em jogos de sorte", () => {
    expect(kFactor({ rating: 1000, placementGamesLeft: 3 }, 0)).toBe(64);
    expect(kFactor({ rating: 1000, placementGamesLeft: 0 }, 0)).toBe(32);
    expect(kFactor({ rating: 1000, placementGamesLeft: 0 }, 0.6)).toBeCloseTo(22.4);
    const [skill] = eloDeltas([{ rating: 1000, placementGamesLeft: 0 }, { rating: 1000, placementGamesLeft: 0 }], 0, 0);
    const [luck] = eloDeltas([{ rating: 1000, placementGamesLeft: 0 }, { rating: 1000, placementGamesLeft: 0 }], 0, 0.6);
    expect(skill).toBe(16);
    expect(luck).toBeLessThan(skill);
  });
  it("empate entre iguais não muda; nunca abaixo do piso", () => {
    expect(eloDeltas([{ rating: 1000, placementGamesLeft: 0 }, { rating: 1000, placementGamesLeft: 0 }], null, 0)).toEqual([0, 0]);
    const [, d] = eloDeltas([{ rating: 105, placementGamesLeft: 0 }, { rating: 105, placementGamesLeft: 10 }], 0, 0);
    expect(105 + d).toBe(100);
  });
});

describe("Pareamento", () => {
  const e = (userId: string, rating: number, joinedAt = 0, lastPollAt = 0): QueueEntry => ({ userId, rating, joinedAt, lastPollAt, matchId: null });
  it("janela abre a cada 10 s", () => {
    expect(ratingWindow(0)).toBe(100);
    expect(ratingWindow(9_999)).toBe(100);
    expect(ratingWindow(10_000)).toBe(150);
    expect(ratingWindow(10_000_000)).toBe(800);
  });
  it("não pareia consigo mesmo, com bloqueado, nem com quem saiu", () => {
    const me = e("a", 1000);
    expect(pickOpponent(me, [e("a", 1000)], new Set(), 1000)).toBeNull();
    expect(pickOpponent(me, [e("b", 1000)], new Set(["b"]), 1000)).toBeNull();
    expect(pickOpponent(me, [e("b", 1000, 0, 0)], new Set(), 60_000)).toBeNull(); // sem consultar há 60 s
  });
  it("prefere o rating mais próximo e respeita a janela dos dois", () => {
    const me = e("a", 1000, 0, 0);
    expect(pickOpponent(me, [e("b", 1090), e("c", 1020)], new Set(), 1000)?.userId).toBe("c");
    expect(pickOpponent(me, [e("b", 1300)], new Set(), 1000)).toBeNull();
    // depois de 40 s os dois aceitam ±300
    expect(pickOpponent(e("a", 1000, 0, 40_000), [e("b", 1300, 0, 40_000)], new Set(), 40_000)?.userId).toBe("b");
  });
});

describe("Relógio", () => {
  it("fischer desconta o tempo gasto e soma o incremento", () => {
    const c = CLOCKS.xadrez;
    const turn = { turnSeat: 0 as const, pendingSeats: [0 as const], finished: false };
    const snap = initialClock(c, turn, 0);
    expect(snap.deadline).toBe(300_000);
    const r = clockAfterMove(c, snap, turn, 0, { turnSeat: 1, pendingSeats: [1], finished: false }, 10_000);
    expect(r.timedOut).toBe(false);
    expect(r.next.clocksMs).toEqual([293_000, 300_000]);
    expect(r.next.deadline).toBe(310_000);
  });
  it("lance depois do prazo estoura o tempo (com tolerância de rede)", () => {
    const c = CLOCKS.domino;
    const turn = { turnSeat: 0 as const, pendingSeats: [0 as const], finished: false };
    const snap = initialClock(c, turn, 0);
    expect(clockAfterMove(c, snap, turn, 0, { turnSeat: 1, pendingSeats: [1], finished: false }, 31_000).timedOut).toBe(false);
    expect(clockAfterMove(c, snap, turn, 0, { turnSeat: 1, pendingSeats: [1], finished: false }, 32_000).timedOut).toBe(true);
    expect(timedOutSeats(turn, snap.deadline, 32_000)).toEqual([0]);
    expect(timedOutSeats(turn, snap.deadline, 30_500)).toEqual([]);
  });
  it("fase simultânea usa setupMs e o prazo não reinicia quando um termina", () => {
    const c = CLOCKS["batalha-naval"];
    const both = { turnSeat: null, pendingSeats: [0, 1] as (0 | 1)[], finished: false };
    const snap = initialClock(c, both, 0);
    expect(snap.deadline).toBe(90_000);
    const one = clockAfterMove(c, snap, both, 0, { turnSeat: null, pendingSeats: [1], finished: false }, 30_000);
    expect(one.next.deadline).toBe(90_000);
    const done = clockAfterMove(c, one.next, { turnSeat: null, pendingSeats: [1], finished: false }, 1, { turnSeat: 0, pendingSeats: [0], finished: false }, 60_000);
    expect(done.next.deadline).toBe(80_000);
    expect(timedOutSeats(both, 90_000, 100_000)).toEqual([0, 1]);
  });
  it("reconexão: 60 s, e 20 s depois de 2 desconexões", () => {
    expect(isAbandoned(0, 0, 59_000)).toBe(false);
    expect(isAbandoned(0, 0, 61_000)).toBe(true);
    expect(isAbandoned(0, 2, 21_000)).toBe(true);
  });
});

describe("Pontos, XP e validação", () => {
  it("computador vale menos; limite contra farm zera", () => {
    expect(rankingPoints({ mode: "ranked", outcome: "win", capped: false })).toBe(3);
    expect(rankingPoints({ mode: "ranked", outcome: "win", myRating: 1000, oppRating: 1150, capped: false })).toBe(4);
    expect(rankingPoints({ mode: "bot", outcome: "win", botLevel: "dificil", capped: false })).toBe(2);
    expect(rankingPoints({ mode: "ranked", outcome: "win", capped: true })).toBe(0);
    expect(matchXp("ranked", "win", { capped: false })).toBe(30);
    expect(matchXp("bot", "win", { capped: false, botXpToday: 48 })).toBe(2);
    expect(matchResultCode(1, "disconnect")).toBe("abandon_p1");
  });
  it("rejeita entradas malformadas", () => {
    expect(submitMoveSchema.safeParse({ matchId: "x", version: 0, move: {} }).success).toBe(false);
    expect(submitMoveSchema.safeParse({ matchId: crypto.randomUUID(), version: -1, move: {} }).success).toBe(false);
    expect(submitMoveSchema.safeParse({ matchId: crypto.randomUUID(), version: 0, move: "x".repeat(9000) }).success).toBe(false);
    expect(submitMoveSchema.safeParse({ matchId: crypto.randomUUID(), version: 0, move: { cell: 1 }, hack: 1 }).success).toBe(false);
    expect(challengeCodeSchema.safeParse({ code: "abcd2345" }).success).toBe(true);
    expect(challengeCodeSchema.safeParse({ code: "ABCD1234" }).success).toBe(false);
  });
});
