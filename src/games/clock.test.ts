import { describe, expect, it } from "vitest";
import {
  applyMoveToClock,
  clockAlert,
  createClock,
  describeClock,
  expiredSeat,
  formatClock,
  msUntilDeadline,
  msUntilExpiry,
  remainingMs,
  snapshotMs,
  startClock,
  stopClock,
} from "./clock";

const fischer = { kind: "fischer", initialMs: 300_000, incrementMs: 3_000 } as const;
const perMove = { kind: "per-move", moveMs: 20_000, setupMs: 90_000 } as const;

describe("relógio Fischer (xadrez/damas 5+3)", () => {
  it("começa parado com o tempo inicial dos dois", () => {
    const c = createClock(fischer);
    expect(snapshotMs(c, 999_999)).toEqual([300_000, 300_000]);
    expect(expiredSeat(c, 999_999)).toBeNull();
  });

  it("desconta só de quem está com a vez", () => {
    let c = startClock(createClock(fischer), [0], 1_000);
    expect(remainingMs(c, 0, 11_000)).toBe(290_000);
    expect(remainingMs(c, 1, 11_000)).toBe(300_000);
    c = applyMoveToClock(c, 0, [1], 11_000);
    // 290 s + 3 s de incremento
    expect(remainingMs(c, 0, 50_000)).toBe(293_000);
    expect(remainingMs(c, 1, 16_000)).toBe(295_000);
  });

  it("marca tempo esgotado e nunca fica negativo", () => {
    const c = startClock(createClock(fischer), [1], 0);
    expect(expiredSeat(c, 299_999)).toBeNull();
    expect(expiredSeat(c, 300_000)).toBe(1);
    expect(remainingMs(c, 1, 400_000)).toBe(0);
    expect(msUntilExpiry(c, 100_000)).toBe(200_000);
  });

  it("para no fim da partida", () => {
    let c = startClock(createClock(fischer), [0], 0);
    c = stopClock(c, 5_000);
    expect(remainingMs(c, 0, 900_000)).toBe(295_000);
    expect(msUntilExpiry(c, 0)).toBeNull();
  });
});

describe("relógio por jogada (dominó, truco, batalha naval)", () => {
  it("reinicia o tempo cheio a cada vez", () => {
    let c = startClock(createClock(perMove), [0], 0);
    expect(remainingMs(c, 0, 15_000)).toBe(5_000);
    c = applyMoveToClock(c, 0, [1], 15_000);
    expect(remainingMs(c, 1, 15_000)).toBe(20_000);
    expect(remainingMs(c, 0, 30_000)).toBe(20_000);
    c = applyMoveToClock(c, 1, [1], 20_000);
    // mesma pessoa joga de novo (ex.: comprou do monte): tempo cheio outra vez
    expect(remainingMs(c, 1, 20_000)).toBe(20_000);
  });

  it("fase simultânea usa setupMs e não reinicia quem ainda está posicionando", () => {
    let c = startClock(createClock(perMove), [0, 1], 0, true);
    expect(snapshotMs(c, 10_000)).toEqual([80_000, 80_000]);
    // assento 0 terminou de posicionar; o 1 continua com o relógio dele
    c = applyMoveToClock(c, 0, [1], 10_000, true);
    expect(remainingMs(c, 1, 30_000)).toBe(60_000);
    // assento 1 terminou: começa a fase de tiros, vez do 0 com 20 s
    c = applyMoveToClock(c, 1, [0], 30_000, false);
    expect(remainingMs(c, 0, 30_000)).toBe(20_000);
    expect(c.setup).toBe(false);
  });

  it("detecta tempo esgotado na jogada", () => {
    const c = startClock(createClock(perMove), [1], 0);
    expect(expiredSeat(c, 19_999)).toBeNull();
    expect(expiredSeat(c, 20_000)).toBe(1);
  });
});

describe("formatação e alertas", () => {
  it("formata minutos e segundos", () => {
    expect(formatClock(300_000)).toBe("5:00");
    expect(formatClock(59_001)).toBe("1:00");
    expect(formatClock(9_400)).toBe("0:10");
    expect(formatClock(9_400, true)).toBe("9.4");
    expect(formatClock(-5)).toBe("0:00");
  });

  it("descreve o controle de tempo", () => {
    expect(describeClock(fischer)).toBe("5+3");
    expect(describeClock(perMove)).toBe("20 s");
  });

  it("alerta nos últimos segundos", () => {
    expect(clockAlert(9_000, fischer)).toBe("critical");
    expect(clockAlert(25_000, fischer)).toBe("low");
    expect(clockAlert(120_000, fischer)).toBe("ok");
    expect(clockAlert(12_000, perMove)).toBe("low");
  });

  it("calcula prazo vindo do servidor", () => {
    const now = Date.parse("2026-12-21T12:00:00.000Z");
    expect(msUntilDeadline("2026-12-21T12:00:30.000Z", now)).toBe(30_000);
    expect(msUntilDeadline("2026-12-21T11:59:00.000Z", now)).toBe(0);
    expect(msUntilDeadline(null, now)).toBeNull();
    expect(msUntilDeadline("lixo", now)).toBeNull();
  });
});
