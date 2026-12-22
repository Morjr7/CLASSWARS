import { describe, it, expect, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { sfx, getMix, setMix } from "@/lib/sfx";
import { music, setMusicEnabled, musicEnabled } from "@/lib/sfx-music";
import { decideSounds } from "@/lib/sfx-game";
import { useGameSounds } from "@/components/match/useGameSounds";

const names = (g: string, a: unknown, b: unknown) => decideSounds(g, a, b).map((c) => c.name);

describe("sons sem Web Audio", () => {
  beforeEach(() => localStorage.clear());
  it("todas as receitas não quebram", () => {
    sfx._reset();
    expect(() => sfx.names.forEach((n) => sfx.play(n))).not.toThrow();
  });
  it("mix salvo e limitado a 0..1", () => {
    setMix({ master: 2, ui: -1 });
    expect(getMix().master).toBe(1);
    expect(getMix().ui).toBe(0);
  });
  it("música desligada por padrão e segura sem áudio", () => {
    expect(musicEnabled()).toBe(false);
    expect(() => {
      setMusicEnabled(true);
      music.stop();
    }).not.toThrow();
  });
});

describe("decideSounds", () => {
  it("xadrez: lance, captura e xeque", () => {
    const h0 = { history: [] };
    expect(names("xadrez", h0, { history: [{}] })).toEqual(["move"]);
    expect(names("xadrez", h0, { history: [{ captured: "p", check: true }] })).toEqual(["capture", "check"]);
  });
  it("damas: captura múltipla e promoção", () => {
    expect(names("damas", { history: [] }, { history: [{ captures: ["a", "b"], promoted: true }] })).toEqual([
      "capture",
      "capture",
      "promote",
    ]);
  });
  it("dominó: pedra na mesa e compra do monte", () => {
    const a = { handNo: 1, boneyardCount: 14, line: { center: null, left: [], right: [] } };
    expect(names("domino", a, { ...a, line: { center: {}, left: [], right: [] } })).toEqual(["domino"]);
    expect(names("domino", a, { ...a, boneyardCount: 13 })).toEqual(["domino-draw"]);
    expect(names("domino", a, { ...a, handNo: 2 })).toEqual(["domino-shuffle"]);
  });
  it("truco: pedido de truco e carta jogada", () => {
    const a = { handNo: 1, stake: 1, pending: null, rounds: [{ plays: [null, null] }] };
    expect(names("truco-paulista", a, { ...a, pending: { by: 1, level: 1, value: 3 } })).toEqual(["truco"]);
    expect(names("truco-mineiro", a, { ...a, rounds: [{ plays: [{ card: null }, null] }] })).toEqual(["card"]);
  });
  it("batalha naval: água, acerto, afundou", () => {
    const a = { phase: "battle", myShots: [], incoming: [], lastShot: null };
    const shot = (result: string) => ({ ...a, myShots: [{}], lastShot: { by: 0, result } });
    expect(names("batalha-naval", a, shot("miss"))).toEqual(["shot", "miss"]);
    expect(names("batalha-naval", a, shot("hit"))).toEqual(["shot", "hit"]);
    expect(names("batalha-naval", a, shot("sunk"))).toEqual(["shot", "sink"]);
  });
  it("sem visão anterior ou jogo desconhecido: nada", () => {
    expect(names("xadrez", null, { history: [{}] })).toEqual([]);
    expect(names("_demo", {}, {})).toEqual([]);
  });
});

describe("useGameSounds", () => {
  it("roda sem quebrar ao trocar de visão", () => {
    const { rerender } = renderHook(({ v }) => useGameSounds("xadrez", v, 0, null), {
      initialProps: { v: { history: [] } as unknown },
    });
    expect(() => rerender({ v: { history: [{ captured: "p" }] } })).not.toThrow();
  });
});
