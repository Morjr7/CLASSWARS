import type { GameBot, Seat } from "@/games/types";
import { createRng } from "@/games/rng";
import { winningLine, type DemoMove, type DemoView } from "./engine";

function free(cells: DemoView["cells"]) {
  return cells.flatMap((c, i) => (c === null ? [i] : []));
}
function completes(cells: DemoView["cells"], seat: Seat) {
  return free(cells).find((i) => {
    const next = cells.slice();
    next[i] = seat;
    return winningLine(next) !== null;
  });
}

export const bot: GameBot<DemoView, DemoMove> = {
  async chooseMove(view, seat, level, rngSeed) {
    const rng = createRng(rngSeed);
    const options = free(view.cells);
    const blunder = level === "facil" ? 0.6 : level === "medio" ? 0.25 : 0;
    if (rng.next() >= blunder) {
      const win = completes(view.cells, seat);
      if (win !== undefined) return { cell: win };
      const block = completes(view.cells, (1 - seat) as Seat);
      if (block !== undefined) return { cell: block };
      if (view.cells[4] === null) return { cell: 4 };
    }
    return { cell: options[rng.int(options.length)] as number };
  },
};
