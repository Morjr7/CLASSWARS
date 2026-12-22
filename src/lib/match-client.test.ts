import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameId } from "@/games/types";

const api = vi.hoisted(() => ({
  join: vi.fn(),
  leave: vi.fn(),
  poll: vi.fn(),
  challenge: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

vi.mock("@/backend/matches/matches.functions", () => ({
  acceptMatchChallenge: vi.fn(),
  claimMatchTimeout: vi.fn(),
  createMatchChallenge: vi.fn(),
  getMatchChallenge: (...args: unknown[]) => api.challenge(...args),
  getMatchView: vi.fn(),
  joinMatchQueue: (...args: unknown[]) => api.join(...args),
  leaveMatchQueue: (...args: unknown[]) => api.leave(...args),
  matchHeartbeat: vi.fn(),
  offerMatchRematch: vi.fn(),
  pollMatchQueue: (...args: unknown[]) => api.poll(...args),
  resignMatch: vi.fn(),
  startBotMatch: vi.fn(),
  submitMatchMove: vi.fn(),
}));

import { useMatchmaking, watchChallenge } from "./match-client";

type QueueResponse = {
  status: "idle" | "searching" | "matched";
  matchId: string | null;
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("useMatchmaking — ciclo de vida da fila", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-22T12:00:00.000Z"));
    vi.clearAllMocks();
    api.join.mockResolvedValue({ status: "searching", matchId: null } satisfies QueueResponse);
    api.leave.mockResolvedValue({ status: "idle", matchId: null } satisfies QueueResponse);
    api.poll.mockResolvedValue({ status: "searching", matchId: null } satisfies QueueResponse);
    api.challenge.mockResolvedValue({ status: "pending", matchId: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("começa em estado ocioso, sem partida ou erro", () => {
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    expect(result.current.status).toBe("idle");
    expect(result.current.matchId).toBeNull();
    expect(result.current.elapsedMs).toBe(0);
    expect(result.current.error).toBeNull();
  });

  it("entra na fila do jogo solicitado", async () => {
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());
    expect(api.join).toHaveBeenCalledWith({ data: { gameId: "xadrez" } });
    expect(result.current.status).toBe("searching");
    expect(result.current.error).toBeNull();
  });

  it("não envia dois joins quando o jogador clica repetidamente", async () => {
    const pending = deferred<QueueResponse>();
    api.join.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useMatchmaking("damas"));
    let first!: Promise<void>;
    let second!: Promise<void>;

    act(() => {
      first = result.current.join();
      second = result.current.join();
    });

    expect(api.join).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ status: "searching", matchId: null });
      await Promise.all([first, second]);
    });
    expect(result.current.status).toBe("searching");
  });

  it("espera o cancelamento anterior terminar antes de entrar novamente", async () => {
    const pendingLeave = deferred<QueueResponse>();
    api.leave.mockReturnValue(pendingLeave.promise);
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    let leaving!: Promise<void>;
    let joining!: Promise<void>;
    act(() => {
      leaving = result.current.leave();
      joining = result.current.join();
    });

    // A segunda entrada aguarda o servidor confirmar a saída anterior.
    expect(api.join).toHaveBeenCalledTimes(1);
    await act(async () => {
      pendingLeave.resolve({ status: "idle", matchId: null });
      await Promise.all([leaving, joining]);
    });

    expect(api.join).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("searching");
  });

  it("ignora uma resposta tardia de join depois de cancelar", async () => {
    const pending = deferred<QueueResponse>();
    api.join.mockReturnValue(pending.promise);
    const { result } = renderHook(() => useMatchmaking("domino"));
    let joining!: Promise<void>;

    act(() => {
      joining = result.current.join();
    });
    await act(async () => result.current.leave());
    await act(async () => {
      pending.resolve({ status: "searching", matchId: null });
      await joining;
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.matchId).toBeNull();
  });

  it("leva o jogador para o estado matched quando o servidor encontra alguém", async () => {
    api.poll.mockResolvedValue({ status: "matched", matchId: "match-123" } satisfies QueueResponse);
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });

    expect(result.current.status).toBe("matched");
    expect(result.current.matchId).toBe("match-123");
    expect(result.current.elapsedMs).toBe(0);
  });

  it("mostra erro quando o servidor perdeu a entrada da fila", async () => {
    api.poll.mockResolvedValue({ status: "idle", matchId: null } satisfies QueueResponse);
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("queue_lost");
  });

  it("não trata rate limit transitório como falha definitiva", async () => {
    api.poll
      .mockRejectedValueOnce(new Error("rate_limited"))
      .mockResolvedValueOnce({ status: "matched", matchId: "match-after-limit" });
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });
    expect(result.current.status).toBe("searching");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });
    expect(result.current.status).toBe("matched");
    expect(result.current.matchId).toBe("match-after-limit");
  });

  it("encerra a busca e apresenta erros de rede não recuperáveis", async () => {
    api.poll.mockRejectedValue(new Error("internal"));
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("internal");
  });

  it("atualiza o tempo de espera sem usar contadores acumulativos", async () => {
    const { result } = renderHook(() => useMatchmaking("batalha-naval"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_250);
    });

    expect(result.current.elapsedMs).toBeGreaterThanOrEqual(1_000);
    expect(result.current.elapsedMs).toBeLessThanOrEqual(1_500);
  });

  it("zera o cronômetro e o adversário ao sair da fila", async () => {
    const { result } = renderHook(() => useMatchmaking("damas"));
    await act(async () => result.current.join());
    await act(async () => result.current.leave());

    expect(api.leave).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("idle");
    expect(result.current.matchId).toBeNull();
    expect(result.current.elapsedMs).toBe(0);
  });

  it("remove a entrada da fila quando o componente desmonta", async () => {
    const { result, unmount } = renderHook(() => useMatchmaking("truco-paulista"));
    await act(async () => result.current.join());
    unmount();
    expect(api.leave).toHaveBeenCalledTimes(1);
  });

  it("não permite que um poll antigo reative uma fila já cancelada", async () => {
    const pendingPoll = deferred<QueueResponse>();
    api.poll.mockReturnValue(pendingPoll.promise);
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
    });
    await act(async () => result.current.leave());
    await act(async () => {
      pendingPoll.resolve({ status: "matched", matchId: "stale-match" });
      await flushPromises();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.matchId).toBeNull();
  });

  it("não acumula polls enquanto uma consulta anterior ainda está pendente", async () => {
    const pendingPoll = deferred<QueueResponse>();
    api.poll.mockReturnValue(pendingPoll.promise);
    const { result } = renderHook(() => useMatchmaking("xadrez"));
    await act(async () => result.current.join());

    await act(async () => {
      await vi.advanceTimersByTimeAsync(7_500);
    });
    expect(api.poll).toHaveBeenCalledTimes(1);

    await act(async () => {
      pendingPoll.resolve({ status: "searching", matchId: null });
      await flushPromises();
    });
    expect(result.current.status).toBe("searching");
  });

  it("usa o identificador de jogo mais recente após uma troca de props", async () => {
    const { result, rerender } = renderHook(
      ({ gameId }: { gameId: GameId }) => useMatchmaking(gameId),
      { initialProps: { gameId: "xadrez" as GameId } },
    );
    rerender({ gameId: "domino" });
    await act(async () => result.current.join());
    expect(api.join).toHaveBeenCalledWith({ data: { gameId: "domino" } });
  });
});

describe("watchChallenge — convites de amigos", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    api.challenge.mockResolvedValue({ status: "pending", matchId: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("normaliza o código antes de consultar o servidor", async () => {
    const stop = watchChallenge("  abcd12  ", vi.fn());
    await flushPromises();
    expect(api.challenge).toHaveBeenCalledWith({ data: { code: "ABCD12" } });
    stop();
  });

  it("avisa uma única vez quando o amigo aceita o desafio", async () => {
    api.challenge.mockResolvedValue({ status: "accepted", matchId: "match-friend" });
    const onMatched = vi.fn();
    const stop = watchChallenge("ABCD12", onMatched);
    await flushPromises();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_000);
    });

    expect(onMatched).toHaveBeenCalledTimes(1);
    expect(onMatched).toHaveBeenCalledWith("match-friend");
    stop();
  });

  it("consulta novamente enquanto o desafio continua aguardando", async () => {
    const stop = watchChallenge("ABCD12", vi.fn());
    await flushPromises();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    expect(api.challenge).toHaveBeenCalledTimes(2);
    stop();
  });

  it("cancela o temporizador quando o componente fecha o convite", async () => {
    const stop = watchChallenge("ABCD12", vi.fn());
    await flushPromises();
    stop();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });
    expect(api.challenge).toHaveBeenCalledTimes(1);
  });

  it("informa quando o convite expirou e para de consultar", async () => {
    api.challenge.mockResolvedValue({ status: "expired", matchId: null });
    const onExpired = vi.fn();
    const stop = watchChallenge("ABCD12", vi.fn(), onExpired);
    await flushPromises();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_000);
    });

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(api.challenge).toHaveBeenCalledTimes(1);
    stop();
  });

  it("tenta novamente depois de uma falha transitória de rede", async () => {
    api.challenge
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ status: "accepted", matchId: "match-recovered" });
    const onMatched = vi.fn();
    const stop = watchChallenge("ABCD12", onMatched);
    await flushPromises();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });

    expect(onMatched).toHaveBeenCalledWith("match-recovered");
    stop();
  });
});
