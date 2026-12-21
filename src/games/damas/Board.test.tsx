import { describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import "@/lib/i18n";
import { Board } from "./Board";
import { engine } from "./engine";
import { sqIndex } from "./rules";

describe("damas — tabuleiro", () => {
  it("move pelo teclado e completa sozinho a captura múltipla única", () => {
    const onMove = vi.fn();
    const s = engine.init("s");
    const { container } = render(
      <Board view={engine.view(s, 0)} seat={0} canAct onMove={onMove} />,
    );
    fireEvent.keyDown(container.querySelector('[data-sq="c3"]')!, { key: "Enter" });
    fireEvent.keyDown(container.querySelector('[data-sq="d4"]')!, { key: "Enter" });
    expect(onMove).toHaveBeenCalledWith({ path: ["c3", "d4"] });

    const arr = Array.from({ length: 64 }, () => ".");
    for (const [sq, p] of Object.entries({ c1: "w", d2: "b", f4: "b", f6: "b", d6: "b", b8: "b" }))
      arr[sqIndex(sq)] = p;
    const multi = engine.init("x", { board: arr.join("") });
    const onMove2 = vi.fn();
    const r = render(<Board view={engine.view(multi, 0)} seat={0} canAct onMove={onMove2} />);
    fireEvent.keyDown(r.container.querySelector('[data-sq="c1"]')!, { key: "Enter" });
    fireEvent.keyDown(r.container.querySelector('[data-sq="e3"]')!, { key: "Enter" });
    expect(onMove2).toHaveBeenCalledWith({ path: ["c1", "e3", "g5", "e7", "c5"] });
  });
});
