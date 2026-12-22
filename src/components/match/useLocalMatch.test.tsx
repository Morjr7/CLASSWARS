import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { demo } from "@/games/_demo";
import type { DemoMove } from "@/games/_demo/engine";
import { useLocalMatch } from "./useLocalMatch";
import "@/lib/i18n";

describe("useLocalMatch (jogo de teste)", () => {
  it("joga uma partida inteira contra o bot e termina com resultado", async () => {
    const { result } = renderHook(() =>
      useLocalMatch(demo, "dificil", { seat: 0, seed: "teste-1", botDelay: [0, 0] }),
    );
    expect(result.current.status).toBe("waiting");
    act(() => result.current.begin?.());
    expect(result.current.status).toBe("active");
    for (let i = 0; i < 20 && result.current.status !== "finished"; i++) {
      await waitFor(
        () =>
          expect(result.current.status === "finished" || result.current.active.includes(0)).toBe(
            true,
          ),
        { timeout: 2000 },
      );
      if ((result.current.status as string) === "finished") break;
      const move = result.current.legalMoves[0] as DemoMove;
      act(() => result.current.sendMove(move));
    }
    await waitFor(() => expect(result.current.status).toBe("finished"));
    expect(result.current.result).not.toBeNull();
    expect(["three-in-row", "board-full"]).toContain(result.current.result?.reason);
    expect(result.current.ratingDelta).toBeNull();
  });

  it("recusa jogada inválida sem mudar o estado", () => {
    const { result } = renderHook(() =>
      useLocalMatch(demo, "facil", { seat: 0, seed: "x", botDelay: [0, 0], autoStart: true }),
    );
    const before = result.current.view;
    act(() => result.current.sendMove({ cell: 99 }));
    expect(result.current.moveErrorAt).toBe(1);
    expect(result.current.view).toEqual(before);
  });

  it("desistir dá a vitória ao computador", () => {
    const { result } = renderHook(() =>
      useLocalMatch(demo, "medio", { seat: 1, seed: "y", botDelay: [5000, 5000], autoStart: true }),
    );
    act(() => result.current.resign());
    expect(result.current.status).toBe("finished");
    expect(result.current.result).toEqual({ winner: 0, reason: "resign" });
  });

  it("tempo esgotado encerra a partida", async () => {
    let now = 1_000;
    const { result } = renderHook(() =>
      useLocalMatch(demo, "medio", {
        seat: 0,
        seed: "z",
        botDelay: [0, 0],
        autoStart: true,
        now: () => now,
      }),
    );
    await waitFor(() => expect(result.current.active).toContain(0), { timeout: 2000 });
    now += 61_000; // contra o computador o tempo por jogada é 60 s
    await waitFor(() => expect(result.current.status).toBe("finished"), { timeout: 3000 });
    expect(result.current.result).toEqual({ winner: 1, reason: "timeout" });
  });

  it("revanche troca os lados e começa de novo", () => {
    const { result } = renderHook(() =>
      useLocalMatch(demo, "medio", { seat: 0, seed: "w", botDelay: [5000, 5000] }),
    );
    act(() => result.current.resign());
    act(() => result.current.rematch());
    expect(result.current.seat).toBe(1);
    expect(result.current.status).toBe("waiting");
    expect(result.current.result).toBeNull();
  });
});
