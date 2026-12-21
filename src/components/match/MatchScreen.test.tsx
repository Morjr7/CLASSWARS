import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@/lib/i18n";
import { demo } from "@/games/_demo";
import { MatchScreen } from "./MatchScreen";
import type { MatchSource } from "./types";

function source(over: Partial<MatchSource> = {}): MatchSource {
  return {
    status: "active",
    seat: 0,
    view: { cells: [0, null, null, null, 1, null, null, null, null], turn: 0, line: null },
    lastMove: null,
    turn: 0,
    active: [0],
    players: [
      {
        id: "a",
        publicName: "Lucas Martins Oliveira",
        avatarId: null,
        schoolName: "EE Ana Rosa",
        rating: 1032,
      },
      { id: "b", publicName: "Bia Souza", avatarId: null, schoolName: "Colégio Sol", rating: 990 },
    ],
    clockConfig: { kind: "fischer", initialMs: 300_000, incrementMs: 3_000 },
    readClock: () => ({ ms: [295_000, 300_000], running: [0] }),
    result: null,
    ratingDelta: null,
    opponentConnected: true,
    thinking: false,
    pending: false,
    moveError: null,
    moveErrorAt: 0,
    error: null,
    sendMove: vi.fn(),
    resign: vi.fn(),
    ...over,
  };
}

describe("MatchScreen", () => {
  it("mostra jogadores, relógio, vez e envia jogada", () => {
    const s = source();
    render(
      <MatchScreen
        definition={demo}
        source={s}
        mode="ranked"
        gameName="Teste"
        intro={false}
        onExit={() => {}}
      />,
    );
    expect(screen.getByText("Lucas M. Oliveira")).toBeInTheDocument();
    expect(screen.getByText("Bia Souza")).toBeInTheDocument();
    expect(screen.getByText("4:55")).toBeInTheDocument();
    expect(screen.getByText("Sua vez")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("gridcell", { name: /Casa 2/ }));
    expect(s.sendMove).toHaveBeenCalledWith({ cell: 1 });
  });

  it("pede confirmação antes de desistir", () => {
    const s = source();
    render(
      <MatchScreen
        definition={demo}
        source={s}
        mode="ranked"
        gameName="Teste"
        intro={false}
        onExit={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Desistir/ }));
    expect(s.resign).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Sim, desistir/ }));
    expect(s.resign).toHaveBeenCalled();
  });

  it("avisa reconexão do adversário", () => {
    render(
      <MatchScreen
        definition={demo}
        source={source({ opponentConnected: false })}
        mode="ranked"
        gameName="Teste"
        intro={false}
        onExit={() => {}}
      />,
    );
    expect(screen.getByText(/Reconectando/)).toBeInTheDocument();
  });

  it("mostra o resultado com variação de rating e motivo traduzido", async () => {
    render(
      <MatchScreen
        definition={demo}
        source={source({
          status: "finished",
          active: [],
          turn: null,
          result: { winner: 1, reason: "timeout" },
          ratingDelta: -12,
        })}
        mode="ranked"
        gameName="Teste"
        intro={false}
        onExit={() => {}}
      />,
    );
    expect(await screen.findByRole("dialog", {}, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.getByText("Tempo esgotado")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Derrota" })).toBeInTheDocument();
    expect(await screen.findByText("-12", {}, { timeout: 3000 })).toBeInTheDocument();
  });
});
