// Tabuleiro de damas do ClassWars: clicar/arrastar, captura múltipla passo a passo (ou direto no destino),
// peça percorrendo o caminho com as capturadas "explodindo" em sequência, coroação animada e fim de jogo.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useTranslation } from "react-i18next";
import type { BoardProps } from "../types";
import {
  detailedMoves,
  piecesOf,
  type DamasDetailedMove,
  type DamasMove,
  type DamasView,
} from "./engine";
import { DAMAS_CSS } from "./boardCss";

const FILES = "abcdefgh";
const oppColorOf = (c: "w" | "b") => (c === "w" ? "b" : "w");
const SEG_MS = 190;
const reducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function Disc({ color, king }: { color: "w" | "b"; king: boolean }) {
  // pedra com relevo: aro externo, canaletas concêntricas e sombra sólida curta (sem gradiente)
  const fill = color === "w" ? "#f6f5ee" : "#191919";
  const rim = color === "w" ? "#d9d7cc" : "#2c2c2c";
  const ink = "#0b0b0b";
  const groove = color === "w" ? "#0b0b0b" : "#ecece5";
  return (
    <svg viewBox="0 0 100 100" className="cwd-svg" aria-hidden="true" focusable="false">
      {/* sombra / espessura da pedra */}
      <ellipse cx="52" cy="57" rx="41" ry="39" fill="#000" opacity={0.3} />
      <circle cx="50" cy="53" r="40" fill={rim} stroke={ink} strokeWidth="5" />
      {king && <circle cx="50" cy="58" r="40" fill={rim} stroke={ink} strokeWidth="5" />}
      <g transform={king ? "translate(0 -5)" : undefined}>
        <circle cx="50" cy="47" r="40" fill={fill} stroke={ink} strokeWidth="5" />
        <circle cx="50" cy="47" r="31" fill="none" stroke={groove} strokeWidth="2.5" opacity={0.45} />
        <circle cx="50" cy="47" r="23" fill="none" stroke={groove} strokeWidth="2" opacity={0.3} />
        <circle cx="50" cy="47" r="15" fill="none" stroke={groove} strokeWidth="1.6" opacity={0.22} />
        {/* brilho chapado no topo */}
        <path
          d="M24 34 A30 30 0 0 1 46 19"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
          strokeLinecap="round"
          opacity={color === "w" ? 0.9 : 0.35}
        />
        {king && (
          // dama: coroa das duas divisas (o "W" do ClassWars) em limão
          <g className="cwd-crown">
            <path
              d="M27 36 L38 60 L50 42 L62 60 L73 36"
              fill="none"
              stroke={ink}
              strokeWidth="14"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d="M27 36 L38 60 L50 42 L62 60 L73 36"
              fill="none"
              stroke="#c8f135"
              strokeWidth="7"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx="27" cy="34" r="3" fill="#c8f135" stroke={ink} strokeWidth="2" />
            <circle cx="50" cy="40" r="3" fill="#c8f135" stroke={ink} strokeWidth="2" />
            <circle cx="73" cy="34" r="3" fill="#c8f135" stroke={ink} strokeWidth="2" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function Board({ view, seat, canAct, onMove }: BoardProps<DamasView, DamasMove>) {
  const { t } = useTranslation();
  const myColor = seat === 0 ? "w" : "b";
  const flipped = seat === 1;
  const boardRef = useRef<HTMLDivElement>(null);
  const [partial, setPartial] = useState<string[]>([]);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const [focusSq, setFocusSq] = useState(seat === 0 ? "c3" : "f6");
  const [endOpen, setEndOpen] = useState(true);
  const prevLen = useRef(view.history.length);
  const skipAnim = useRef(false);

  const over = !!view.result;
  const [intro, setIntro] = useState(() => view.history.length === 0 && !view.result);
  useEffect(() => {
    if (!intro) return;
    const id = window.setTimeout(() => setIntro(false), 1500);
    return () => window.clearTimeout(id);
  }, [intro]);
  const loserColor =
    view.result && view.result.winner !== null
      ? view.result.winner === seat
        ? oppColorOf(myColor)
        : myColor
      : null;
  const pieces = useMemo(() => piecesOf(view.board), [view.board]);
  const pieceAt = useMemo(() => new Map(pieces.map((p) => [p.square, p])), [pieces]);
  const legal: DamasDetailedMove[] = useMemo(
    () => (canAct && !over ? detailedMoves(view) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view.board, view.turn, canAct, over],
  );
  const mustCapture = legal.length > 0 && legal[0]!.captures.length > 0;
  const movable = useMemo(() => new Set(legal.map((m) => m.path[0]!)), [legal]);
  const cands = useMemo(
    () => (partial.length ? legal.filter((m) => partial.every((sq, i) => m.path[i] === sq)) : []),
    [legal, partial],
  );
  const nextSquares = useMemo(
    () => new Set(cands.map((m) => m.path[partial.length]).filter((x): x is string => !!x)),
    [cands, partial],
  );
  const finalSquares = useMemo(
    () => new Map(cands.map((m) => [m.path[m.path.length - 1]!, m])),
    [cands],
  );
  const last = view.history[view.history.length - 1];

  useEffect(() => setPartial([]), [view.board]);
  useEffect(() => setEndOpen(true), [view.result?.reason]);

  const toDisplay = (sq: string) => {
    const f = FILES.indexOf(sq[0] as string);
    const r = Number(sq[1]) - 1;
    return flipped ? { c: 7 - f, r } : { c: f, r: 7 - r };
  };
  const fromDisplay = (c: number, r: number) =>
    flipped ? `${FILES[7 - c]}${r + 1}` : `${FILES[c]}${8 - r}`;
  const squareFromPoint = (x: number, y: number) => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const c = Math.floor(((x - rect.left) / rect.width) * 8);
    const r = Math.floor(((y - rect.top) / rect.height) * 8);
    if (c < 0 || c > 7 || r < 0 || r > 7) return null;
    return fromDisplay(c, r);
  };

  // anima a peça casa a casa pelo caminho
  useLayoutEffect(() => {
    const len = view.history.length;
    const grew = len === prevLen.current + 1;
    prevLen.current = len;
    if (!grew || !last || reducedMotion()) return;
    if (skipAnim.current && last.path.length === 2) {
      skipAnim.current = false;
      return;
    }
    skipAnim.current = false;
    const to = last.path[last.path.length - 1]!;
    const el = boardRef.current?.querySelector<HTMLElement>(`[data-piece="${to}"]`);
    if (!el || typeof el.animate !== "function") return;
    const end = toDisplay(to);
    const frames = last.path.map((sq) => {
      const d = toDisplay(sq);
      return { transform: `translate(${(d.c - end.c) * 100}%, ${(d.r - end.r) * 100}%)` };
    });
    el.animate(frames, {
      duration: SEG_MS * (last.path.length - 1),
      easing: "cubic-bezier(.3,.8,.3,1)",
    });
    if (last.captures.length) navigator.vibrate?.(last.captures.map(() => 25));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.history.length]);

  const submit = (m: DamasDetailedMove, dragged: boolean) => {
    setPartial([]);
    skipAnim.current = dragged;
    onMove({ path: m.path });
  };

  const clickSquare = (sq: string, dragged = false) => {
    if (over || !canAct) return;
    if (partial.length > 0) {
      if (nextSquares.has(sq)) {
        const np = [...partial, sq];
        const rest = cands.filter((m) => m.path[partial.length] === sq);
        const full = rest.find((m) => m.path.length === np.length);
        const same = rest.every((m) => m.path.join() === rest[0]!.path.join());
        if (full && rest.length === 1) return submit(full, dragged);
        if (same && rest[0]) return submit(rest[0], dragged);
        setPartial(np);
        return;
      }
      const fin = finalSquares.get(sq);
      if (fin && cands.filter((m) => m.path[m.path.length - 1] === sq).length === 1)
        return submit(fin, dragged);
      if (partial.length > 1) return; // no meio de uma captura: só aceita a próxima casa
    }
    if (movable.has(sq)) {
      setPartial(partial[0] === sq && !dragged ? [] : [sq]);
      return;
    }
    setPartial([]);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    if (movable.has(sq) && partial.length <= 1) {
      const rect = boardRef.current!.getBoundingClientRect();
      setPartial([sq]);
      setFocusSq(sq);
      setDrag({ from: sq, x: e.clientX - rect.left, y: e.clientY - rect.top, moved: false });
      boardRef.current?.setPointerCapture?.(e.pointerId);
      return;
    }
    clickSquare(sq);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const rect = boardRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDrag({ ...drag, x, y, moved: drag.moved || Math.hypot(x - drag.x, y - drag.y) > 4 });
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (d.moved && sq && sq !== d.from) {
      const ends = legal.filter((m) => m.path[0] === d.from && m.path[m.path.length - 1] === sq);
      if (ends.length === 1) submit(ends[0]!, true);
      else if (ends.length === 0) {
        const step = legal.filter((m) => m.path[0] === d.from && m.path[1] === sq);
        if (step.length) setPartial([d.from, sq]);
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, sq: string) => {
    const { c, r } = toDisplay(sq);
    const delta = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<
        string,
        [number, number]
      >
    )[e.key];
    if (delta) {
      e.preventDefault();
      const next = fromDisplay(
        Math.min(7, Math.max(0, c + delta[0])),
        Math.min(7, Math.max(0, r + delta[1])),
      );
      setFocusSq(next);
      boardRef.current?.querySelector<HTMLButtonElement>(`[data-sq="${next}"]`)?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      clickSquare(sq);
    } else if (e.key === "Escape") setPartial([]);
  };

  const label = (sq: string) => {
    const p = pieceAt.get(sq);
    const color = p ? t(p.color === "w" ? "damas.white" : "damas.black") : "";
    const what = p ? t(p.king ? "damas.king" : "damas.man", { color }) : t("damas.empty");
    return t("damas.square", { square: sq, piece: what });
  };

  const capturedOf = (c: "w" | "b") => 12 - pieces.filter((p) => p.color === c).length;
  const oppColor = myColor === "w" ? "b" : "w";
  const pendingCaptures = cands[0] ? cands[0].captures.slice(0, partial.length - 1) : [];

  return (
    <div className="cwd-root">
      <style>{DAMAS_CSS}</style>
      <Tally color={myColor} n={capturedOf(myColor)} />
      <div
        ref={boardRef}
        className="cwd-board"
        role="grid"
        aria-label={t("damas.board")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {Array.from({ length: 64 }, (_, i) => {
          const c = i % 8;
          const r = Math.floor(i / 8);
          const sq = fromDisplay(c, r);
          const dark = (FILES.indexOf(sq[0] as string) + Number(sq[1]) - 1) % 2 === 0;
          const inLast = last?.path.includes(sq);
          const cls = [
            "cwd-sq",
            dark ? "cwd-dark" : "cwd-light",
            inLast ? "cwd-last" : "",
            partial.includes(sq) ? "cwd-sel" : "",
            mustCapture && movable.has(sq) && partial.length === 0 ? "cwd-must" : "",
          ].join(" ");
          return (
            <button
              key={sq}
              type="button"
              data-sq={sq}
              className={cls}
              style={{ left: `${c * 12.5}%`, top: `${r * 12.5}%` }}
              tabIndex={focusSq === sq ? 0 : -1}
              aria-label={label(sq)}
              aria-pressed={partial.includes(sq)}
              disabled={!dark}
              onKeyDown={(e) => onKeyDown(e, sq)}
              onFocus={() => setFocusSq(sq)}
            >
              {c === 0 && <span className="cwd-rank">{sq[1]}</span>}
              {r === 7 && <span className="cwd-file">{sq[0]}</span>}
              {nextSquares.has(sq) && (
                <span className={mustCapture ? "cwd-dot cwd-dot-cap" : "cwd-dot"} />
              )}
              {pendingCaptures.includes(sq) && <span className="cwd-x" />}
            </button>
          );
        })}

        {pieces.map((p) => {
          const { c, r } = toDisplay(p.square);
          const lastTo = last?.path[last.path.length - 1];
          const key = lastTo === p.square ? `${p.square}:${view.history.length}` : p.square;
          const crowned = !!last?.promoted && lastTo === p.square;
          return (
            <div
              key={key}
              data-piece={p.square}
              className={[
                "cwd-piece",
                drag?.moved && drag.from === p.square ? "cwd-ghost" : "",
                partial[0] === p.square && !drag?.moved ? "cwd-lifted" : "",
                crowned ? "cwd-crowned" : "",
                intro ? "cwd-intro" : "",
                loserColor === p.color ? "cwd-topple" : "",
              ].join(" ")}
              style={{
                left: `${c * 12.5}%`,
                top: `${r * 12.5}%`,
                ["--d" as string]: intro
                  ? `${r * 80 + c * 20}ms`
                  : `${((c * 3 + r * 5) % 9) * 70}ms`,
                ["--rot" as string]: (c + r) % 4 < 2 ? "-1" : "1",
                ...(crowned
                  ? { ["--delay" as string]: `${SEG_MS * ((last?.path.length ?? 2) - 1)}ms` }
                  : {}),
              }}
            >
              <span className="cwd-fx">
                <Disc color={p.color} king={p.king} />
              </span>
            </div>
          );
        })}

        {/* peças capturadas no último lance somem em sequência, no ritmo da peça que passa */}
        {last?.captures.map((sq, k) => {
          const d = toDisplay(sq);
          const victim = last.seat === 0 ? "b" : "w";
          return (
            <div
              key={`cap-${view.history.length}-${sq}`}
              className="cwd-victim"
              style={{
                left: `${d.c * 12.5}%`,
                top: `${d.r * 12.5}%`,
                animationDelay: `${(k + 0.5) * SEG_MS}ms`,
              }}
              aria-hidden="true"
            >
              <Disc color={victim} king={false} />
              <span className="cwd-burst" style={{ animationDelay: `${(k + 0.5) * SEG_MS}ms` }} />
            </div>
          );
        })}

        {drag?.moved && pieceAt.get(drag.from) && (
          <div className="cwd-drag" style={{ left: drag.x, top: drag.y }}>
            <Disc color={pieceAt.get(drag.from)!.color} king={pieceAt.get(drag.from)!.king} />
          </div>
        )}

        {view.result && endOpen && (
          <EndOverlay view={view} seat={seat} onClose={() => setEndOpen(false)} />
        )}
      </div>
      <Tally color={oppColor} n={capturedOf(oppColor)} />
      {canAct && mustCapture && (
        <p className="cwd-hint" role="status">
          {partial.length > 1 ? t("damas.continueCapture") : t("damas.mustCapture")}
        </p>
      )}
    </div>
  );
}

/** Peças que ESTE lado já capturou (mostra as do adversário). */
function Tally({ color, n }: { color: "w" | "b"; n: number }) {
  const { t } = useTranslation();
  const victim = color === "w" ? "b" : "w";
  return (
    <div className="cwd-tally" aria-label={t("damas.captured", { n })}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="cwd-tally-chip">
          <Disc color={victim} king={false} />
        </span>
      ))}
    </div>
  );
}

function EndOverlay({
  view,
  seat,
  onClose,
}: {
  view: DamasView;
  seat: 0 | 1;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const res = view.result!;
  const outcome = res.winner === null ? "draw" : res.winner === seat ? "win" : "loss";
  const mine = view.history.filter((h) => h.seat === seat);
  const stats = [
    { k: "moves", v: mine.length },
    { k: "captures", v: mine.reduce((a, h) => a + h.captures.length, 0) },
    { k: "kings", v: mine.filter((h) => h.promoted).length },
  ];
  return (
    <div
      className={`cwd-end cwd-end-${outcome}`}
      role="dialog"
      aria-label={t(`damas.result.${outcome}`)}
    >
      {outcome === "win" && (
        <div className="cwd-confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 70}ms` }}
            />
          ))}
        </div>
      )}
      <div className="cwd-end-card">
        <p className="cwd-end-reason">
          {t(`damas.reason.${res.reason}`, { defaultValue: res.reason })}
        </p>
        <h3 className="cwd-end-title">{t(`damas.result.${outcome}`)}</h3>
        <dl className="cwd-end-stats">
          {stats.map((s, i) => (
            <div key={s.k} style={{ animationDelay: `${200 + i * 90}ms` }}>
              <dt>{t(`damas.stats.${s.k}`)}</dt>
              <dd>{s.v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="cwd-end-btn" onClick={onClose}>
          {t("damas.showBoard")}
        </button>
      </div>
    </div>
  );
}
