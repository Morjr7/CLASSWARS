import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import "@/lib/i18n";
import { Board } from "./Board";
import { engine } from "./engine";

describe("xadrez — tabuleiro", () => {
  it("joga e2-e4 pelo teclado e mostra rótulos acessíveis", () => {
    const onMove = vi.fn();
    const s = engine.init("s");
    const { container } = render(
      <Board view={engine.view(s, 0)} seat={0} canAct onMove={onMove} />,
    );
    const e2 = container.querySelector('[data-sq="e2"]')!;
    expect(e2.getAttribute("aria-label")).toContain("peão");
    fireEvent.keyDown(e2, { key: "Enter" });
    fireEvent.keyDown(container.querySelector('[data-sq="e4"]')!, { key: "Enter" });
    expect(onMove).toHaveBeenCalledWith({ from: "e2", to: "e4" });
  });

  it("abre a escolha de promoção e mostra o fim de jogo", () => {
    const onMove = vi.fn();
    const s = engine.init("s", { fen: "7k/P7/8/8/8/8/8/K7 w - - 0 1" });
    const { container, rerender, getByText } = render(
      <Board view={engine.view(s, 0)} seat={0} canAct onMove={onMove} />,
    );
    fireEvent.keyDown(container.querySelector('[data-sq="a7"]')!, { key: "Enter" });
    fireEvent.keyDown(container.querySelector('[data-sq="a8"]')!, { key: "Enter" });
    const btns = container.querySelectorAll(".cwx-promo-btn");
    expect(btns).toHaveLength(4);
    fireEvent.click(btns[3]!);
    expect(onMove).toHaveBeenCalledWith({ from: "a7", to: "a8", promotion: "n" });
    const over = engine.forfeit(s, 1, "resign");
    rerender(<Board view={engine.view(over, 0)} seat={0} canAct={false} onMove={onMove} />);
    expect(getByText("Vitória")).toBeTruthy();
  });
});
