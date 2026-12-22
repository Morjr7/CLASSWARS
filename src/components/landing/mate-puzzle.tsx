import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PieceSvg } from "@/games/xadrez/pieces";
import type { ChessColor, ChessPieceType } from "@/games/xadrez/engine";

/*
 * Desafio da primeira tela: mate em 1 (Td8#). O visitante toca na torre e depois
 * na casa. Acertou: carimbo de XEQUE-MATE e a escola dele sobe no ranking de exemplo.
 */

type Piece = { t: ChessPieceType; c: ChessColor };
const START: Record<string, Piece> = {
  g8: { t: "k", c: "b" },
  f7: { t: "p", c: "b" },
  g7: { t: "p", c: "b" },
  h7: { t: "p", c: "b" },
  a7: { t: "p", c: "b" },
  b5: { t: "n", c: "b" },
  d1: { t: "r", c: "w" },
  g1: { t: "k", c: "w" },
  f2: { t: "p", c: "w" },
  g2: { t: "p", c: "w" },
  h2: { t: "p", c: "w" },
  b2: { t: "p", c: "w" },
};
const FILES = "abcdefgh";
const ROOK_TARGETS = ["d2", "d3", "d4", "d5", "d6", "d7", "d8", "a1", "b1", "c1", "e1", "f1"];
const WIN = "d8";

export type PuzzleState = "idle" | "picked" | "miss" | "won";

export function MatePuzzle({ onState }: { onState?: (s: PuzzleState) => void }) {
  const { t } = useTranslation();
  const [pieces, setPieces] = useState(START);
  const [sel, setSel] = useState<string | null>(null);
  const [state, setState] = useState<PuzzleState>("idle");
  const [missAt, setMissAt] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const go = (s: PuzzleState) => {
    setState(s);
    onState?.(s);
  };

  const tap = (sq: string) => {
    if (state === "won") return;
    const p = pieces[sq];
    if (p?.c === "w") {
      if (p.t === "r") {
        setSel(sel === sq ? null : sq);
        go(sel === sq ? "idle" : "picked");
      } else {
        setSel(null);
        setMissAt(sq);
        go("miss");
        timer.current = window.setTimeout(() => setMissAt(null), 500);
      }
      return;
    }
    if (!sel) return;
    if (!ROOK_TARGETS.includes(sq)) return;
    const next = { ...pieces };
    delete next[sel];
    next[sq] = { t: "r", c: "w" };
    setPieces(next);
    setSel(null);
    if (sq === WIN) {
      go("won");
    } else {
      setMissAt(sq);
      go("miss");
      timer.current = window.setTimeout(() => {
        setPieces(START);
        setMissAt(null);
        go("idle");
      }, 900);
    }
  };

  const squares = [];
  for (let r = 8; r >= 1; r--) {
    for (let f = 0; f < 8; f++) {
      const sq = `${FILES[f]}${r}`;
      const p = pieces[sq];
      const dark = (f + r) % 2 === 1;
      const target = sel && ROOK_TARGETS.includes(sq);
      const mated = state === "won" && sq === "g8";
      squares.push(
        <button
          key={sq}
          type="button"
          className={[
            "hm-sq",
            dark ? "is-dark" : "is-light",
            sel === sq ? "is-sel" : "",
            target ? "is-target" : "",
            missAt === sq ? "is-miss" : "",
            mated ? "is-mated" : "",
            state === "won" && sq === WIN ? "is-hit" : "",
          ].join(" ")}
          aria-label={
            p
              ? t("home.puzzle.square", {
                  sq,
                  piece: t(`home.puzzle.pieces.${p.c}${p.t}`),
                })
              : sq
          }
          aria-pressed={sel === sq || undefined}
          disabled={state === "won"}
          onClick={() => tap(sq)}
        >
          {f === 0 && <span className="hm-coord hm-rank">{r}</span>}
          {r === 1 && <span className="hm-coord hm-file">{FILES[f]}</span>}
          {p && <PieceSvg type={p.t} color={p.c} className="hm-piece" />}
        </button>,
      );
    }
  }

  return (
    <div className={`hm-puzzle is-${state}`}>
      <div className="hm-board" role="group" aria-label={t("home.puzzle.aria")}>
        {squares}
        {state === "won" && (
          <div className="hm-stamp" aria-hidden="true">
            <span>{t("home.puzzle.stamp")}</span>
          </div>
        )}
      </div>
      <p className="hm-puzzle-status" role="status" aria-live="polite">
        {t(`home.puzzle.status.${state}`)}
      </p>
      {state === "won" && (
        <button
          type="button"
          className="hm-again"
          onClick={() => {
            setPieces(START);
            go("idle");
          }}
        >
          {t("home.puzzle.again")}
        </button>
      )}
    </div>
  );
}
