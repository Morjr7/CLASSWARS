import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, within } from "@testing-library/react";
import "@/lib/i18n";
import { TrucoBoard } from "@/games/truco/TrucoBoard";
import { engine as paulista } from "@/games/truco-paulista/engine";
import { engine as mineiro } from "@/games/truco-mineiro/engine";

for (const [name, engine] of [
  ["paulista", paulista],
  ["mineiro", mineiro],
] as const) {
  describe(`distribuição visual — ${name}`, () => {
    it("não revela a mão antes da chegada e mostra as três cartas ao pular", () => {
      const state = engine.init("visual-deal");
      const r = render(
        <TrucoBoard view={engine.view(state, 0)} seat={0} canAct onMove={vi.fn()} />,
      );
      const hand = within(r.getByLabelText("Sua mão"));
      expect(hand.queryAllByRole("button")).toHaveLength(0);
      fireEvent.click(r.getByRole("button", { name: "Embaralhando… toque para pular" }));
      expect(hand.getAllByRole("button")).toHaveLength(3);
    });
  });
}
