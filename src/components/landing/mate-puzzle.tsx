import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { sfx } from "@/lib/sfx";
import { confettiBurst, prefersReduced } from "./fx";
import { PieceSvg } from "@/games/xadrez/pieces";
import type { ChessColor, ChessPieceType } from "@/games/xadrez/engine";

/*
 * Desafio da primeira tela: mate em 1 (Td8#). O visitante toca na torre e depois
 * na casa. Acertou: a torre voa até d8, o tabuleiro treme, confete, o rei tomba em
 * câmera lenta e a escola dele sobe no ranking de exemplo. Parado por 6 s: a casa
 * certa começa a piscar (primeiro a torre, depois o destino).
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

const HINT_MS = 6000;

function delta(from: string, to: string) {
  return {
    x: FILES.indexOf(from[0]!) - FILES.indexOf(to[0]!),
    y: Number(to[1]) - Number(from[1]),
  };
}

export function MatePuzzle({
  onState,
  onHint,
}: {
  onState?: (s: PuzzleState) => void;
  onHint?: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const [pieces, setPieces] = useState(START);
  const [sel, setSel] = useState<string | null>(null);
  const [state, setState] = useState<PuzzleState>("idle");
  const [missAt, setMissAt] = useState<string | null>(null);
  const [flight, setFlight] = useState<{ to: string; x: number; y: number; n: number } | null>(null);
  const [hint, setHint] = useState(false);
  const [round, setRound] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const boardRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Dica: 6 s sem acertar e a casa certa pisca. Qualquer toque reinicia a contagem.
  useEffect(() => {
    setHint(false);
    onHint?.(false);
    if (state === "won" || state === "miss") return;
    const id = window.setTimeout(() => {
      setHint(true);
      onHint?.(true);
    }, HINT_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, sel, round]);

  const go = (s: PuzzleState) => {
    setState(s);
    onState?.(s);
  };

  const tap = (sq: string) => {
    if (state === "won") return;
    setRound((r) => r + 1);
    const p = pieces[sq];
    if (p?.c === "w") {
      if (p.t === "r") {
        setSel(sel === sq ? null : sq);
        go(sel === sq ? "idle" : "picked");
        sfx.play("click");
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
    const d = delta(sel, sq);
    setFlight({ to: sq, ...d, n: Math.max(Math.abs(d.x), Math.abs(d.y)) });
    setPieces(next);
    setSel(null);
    sfx.play("move", { delay: 260 });
    if (sq === WIN) {
      go("won");
      sfx.play("check", { delay: 320 });
      sfx.play("win", { delay: 900 });
      sfx.buzz([20, 40, 60]);
      const fire = () => confettiBurst(boardRef.current);
      if (prefersReduced()) fire();
      else window.setTimeout(fire, 420);
    } else {
      setMissAt(sq);
      go("miss");
      timer.current = window.setTimeout(() => {
        setPieces(START);
        setFlight(null);
        setMissAt(null);
        go("idle");
      }, 1100);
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
      const hinted = hint && ((!sel && sq === "d1") || (sel === "d1" && sq === WIN));
      const flying = flight?.to === sq;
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
            hinted ? "is-hint" : "",
            flying ? "is-fly" : "",
          ].join(" ")}
          style={
            flying
              ? ({ "--fx": flight.x, "--fy": flight.y, "--fn": flight.n } as CSSProperties)
              : undefined
          }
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
          {p && (
            <PieceSvg
              key={flying ? `fly-${flight.n}-${sq}` : sq}
              type={p.t}
              color={p.c}
              className="hm-piece"
            />
          )}
          {mated && <span className="hm-dust" aria-hidden="true" />}
        </button>,
      );
    }
  }

  return (
    <div className={`hm-puzzle is-${state} ${hint ? "has-hint" : ""}`}>
      <div className="hm-board" ref={boardRef} role="group" aria-label={t("home.puzzle.aria")}>
        {squares}
        {state === "won" && (
          <div className="hm-stamp" aria-hidden="true">
            <span>{t("home.puzzle.stamp")}</span>
            <i className="hm-stamp-ring" />
          </div>
        )}
      </div>
      <p className="hm-puzzle-status" role="status" aria-live="polite">
        {t(`home.puzzle.status.${hint && state !== "won" ? (sel ? "hint2" : "hint") : state}`)}
      </p>
      {/* Sempre no layout (evita o pulo da página no acerto); só aparece depois do mate. */}
      <button
        type="button"
        className={`hm-again ${state === "won" ? "is-on" : ""}`}
        tabIndex={state === "won" ? undefined : -1}
        aria-hidden={state !== "won"}
        onClick={() => {
          setPieces(START);
          setFlight(null);
          go("idle");
        }}
      >
        {t("home.puzzle.again")}
      </button>
    </div>
  );
}
