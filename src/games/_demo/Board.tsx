import { useTranslation } from "react-i18next";
import type { BoardProps } from "@/games/types";
import type { DemoMove, DemoView } from "./engine";

/** Tabuleiro do jogo de teste. Ocupa a largura disponível (quadrado). */
export function Board({ view, seat, canAct, onMove, lastMove }: BoardProps<DemoView, DemoMove>) {
  const { t } = useTranslation();
  return (
    <div className="demo-board" role="grid" aria-label={t("match.demo.board")}>
      {view.cells.map((c, i) => {
        const mine = c === seat;
        const isLast = lastMove?.cell === i;
        const inLine = view.line?.includes(i) ?? false;
        return (
          <button
            key={i}
            type="button"
            role="gridcell"
            className={`demo-cell${isLast ? " last" : ""}${inLine ? " line" : ""}`}
            disabled={!canAct || c !== null}
            aria-label={t("match.demo.cell", {
              n: i + 1,
              state:
                c === null
                  ? t("match.demo.empty")
                  : mine
                    ? t("match.demo.you")
                    : t("match.demo.them"),
            })}
            onClick={() => onMove({ cell: i })}
          >
            {c !== null && (
              <svg viewBox="0 0 40 40" aria-hidden="true" className={mine ? "mark mine" : "mark"}>
                {c === 0 ? (
                  <path d="M10 10 30 30M30 10 10 30" />
                ) : (
                  <circle cx="20" cy="20" r="11" />
                )}
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
