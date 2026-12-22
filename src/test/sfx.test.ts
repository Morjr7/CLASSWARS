import { describe, it, expect, beforeEach } from "vitest";
import { sfx, setSoundEnabled, soundEnabled } from "@/lib/sfx";
describe("efeitos sonoros", () => {
  beforeEach(() => localStorage.clear());
  it("liga e desliga, salvo no aparelho", () => {
    expect(soundEnabled()).toBe(true);
    setSoundEnabled(false);
    expect(soundEnabled()).toBe(false);
  });
  it("nunca quebra sem Web Audio (jsdom)", () => {
    expect(() => {
      sfx.play("win");
      sfx.play("truco");
      sfx.buzz([20, 40]);
    }).not.toThrow();
  });
});
