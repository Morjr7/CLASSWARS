// Tabuleiro de xadrez do ClassWars: clicar ou arrastar, pré-lance, setas/círculos com o botão direito,
// animação da peça deslizando, explosão na captura, xeque pulsando, promoção e tela de fim de jogo.
import { Chess } from "chess.js";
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
import { ArrowsClockwise, X } from "@phosphor-icons/react";
import type { BoardProps } from "../types";
import {
  fastMoves,
  isInCheck,
  materialSummary,
  piecesFromFen,
  seatColor,
  type ChessColor,
  type ChessMove,
  type ChessPieceType,
  type ChessView,
  type PromotionPiece,
} from "./engine";
import { PieceSvg } from "./pieces";
import { BOARD_CSS } from "./boardCss";

const FILES = "abcdefgh";
type Arrow = { from: string; to: string };

const reducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function movesFor(fen: string, color: ChessColor, premove: boolean): ChessMove[] {
  try {
    if (!premove) return fastMoves(new Chess(fen));
    // pré-lance: gera os lances como se fosse a nossa vez (sem en passant)
    const parts = fen.split(" ");
    parts[1] = color;
    parts[3] = "-";
    return fastMoves(new Chess(parts.join(" "), { skipValidation: true }));
  } catch {
    return [];
  }
}

export function Board({ view, seat, canAct, onMove }: BoardProps<ChessView, ChessMove>) {
  const { t } = useTranslation();
  const myColor = seatColor(seat);
  const [userFlip, setUserFlip] = useState(false);
  const [flipSpin, setFlipSpin] = useState(0);
  const flipped = (seat === 1) !== userFlip;
  const boardRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const [premove, setPremove] = useState<ChessMove | null>(null);
  const [circles, setCircles] = useState<string[]>([]);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [focusSq, setFocusSq] = useState<string>(myColor === "w" ? "e2" : "e7");
  const [endOpen, setEndOpen] = useState(true);
  // entrada: peças caem em cascata quando a partida começa do zero
  const [intro, setIntro] = useState(() => view.history.length === 0 && !view.result);
  useEffect(() => {
    if (!intro) return;
    const id = window.setTimeout(() => setIntro(false), 1500);
    return () => window.clearTimeout(id);
  }, [intro]);
  // fim: as peças de quem perdeu tombam
  const loserColor: ChessColor | null =
    view.result && view.result.winner !== null
      ? view.result.winner === seat
        ? myColor === "w"
          ? "b"
          : "w"
        : myColor
      : null;
  const rightStart = useRef<string | null>(null);
  const skipAnim = useRef<string | null>(null);
  const prevLen = useRef(view.history.length);

  const over = !!view.result;
  const premoveMode = !canAct && !over;
  const pieces = useMemo(() => piecesFromFen(view.fen), [view.fen]);
  const pieceAt = useMemo(() => new Map(pieces.map((p) => [p.square, p])), [pieces]);
  const legal = useMemo(
    () =>
      over ? [] : canAct ? movesFor(view.fen, myColor, false) : movesFor(view.fen, myColor, true),
    [view.fen, canAct, over, myColor],
  );
  const last = view.history[view.history.length - 1];
  const inCheck = useMemo(() => isInCheck(view.fen), [view.fen]);
  const sideToMove: ChessColor = view.fen.split(" ")[1] === "b" ? "b" : "w";
  const checkSq = inCheck
    ? pieces.find((p) => p.type === "k" && p.color === sideToMove)?.square
    : undefined;
  const material = useMemo(() => materialSummary(view.fen), [view.fen]);
  const targets = useMemo(
    () => new Set(selected ? legal.filter((m) => m.from === selected).map((m) => m.to) : []),
    [legal, selected],
  );

  useEffect(() => {
    setEndOpen(true);
    if (!view.result) return;
    // o carimbo aparece rápido e sai: o painel de resultado da partida assume e o tombo fica à vista
    const id = window.setTimeout(() => setEndOpen(false), 1500);
    return () => window.clearTimeout(id);
  }, [view.result?.reason]);

  // geometria
  const toDisplay = (sq: string) => {
    const f = FILES.indexOf(sq[0] as string);
    const r = Number(sq[1]) - 1;
    return flipped ? { c: 7 - f, r } : { c: f, r: 7 - r };
  };
  const fromDisplay = (c: number, r: number) =>
    flipped ? `${FILES[7 - c]}${r + 1}` : `${FILES[c]}${8 - r}`;
  const squareFromPoint = (x: number, y: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const c = Math.floor(((x - rect.left) / rect.width) * 8);
    const r = Math.floor(((y - rect.top) / rect.height) * 8);
    if (c < 0 || c > 7 || r < 0 || r > 7) return null;
    return fromDisplay(c, r);
  };

  // animação da peça deslizando (FLIP com Web Animations)
  useLayoutEffect(() => {
    const len = view.history.length;
    const grew = len === prevLen.current + 1;
    prevLen.current = len;
    if (!grew || !last || reducedMotion()) return;
    if (skipAnim.current === last.to) {
      skipAnim.current = null;
      return;
    }
    const slide = (from: string, to: string) => {
      const el = boardRef.current?.querySelector<HTMLElement>(`[data-piece="${to}"]`);
      if (!el || typeof el.animate !== "function") return;
      const a = toDisplay(from);
      const b = toDisplay(to);
      el.animate(
        [
          { transform: `translate(${(a.c - b.c) * 100}%, ${(a.r - b.r) * 100}%) scale(1)` },
          {
            transform: `translate(${(a.c - b.c) * 45}%, ${(a.r - b.r) * 45 - 10}%) scale(1.14)`,
            offset: 0.55,
          },
          { transform: "translate(0,0) scale(1.08,.86)", offset: 0.86 },
          { transform: "translate(0,0) scale(1)" },
        ],
        { duration: 300, easing: "cubic-bezier(.3,.8,.3,1)" },
      );
    };
    slide(last.from, last.to);
    if (last.check && boardRef.current && typeof boardRef.current.animate === "function") {
      const mate = /#$/.test(last.san);
      boardRef.current.animate(
        mate
          ? [{ transform: "scale(1)" }, { transform: "scale(1.035) rotate(-.6deg)" }, { transform: "scale(1)" }]
          : [
              { transform: "translateX(0)" },
              { transform: "translateX(-6px) rotate(-.5deg)" },
              { transform: "translateX(5px) rotate(.4deg)" },
              { transform: "translateX(-3px)" },
              { transform: "translateX(0)" },
            ],
        { duration: mate ? 1400 : 380, delay: 220, easing: "ease-in-out" },
      );
    }
    if (last.captured || last.check) navigator.vibrate?.(last.check ? [20, 40, 20] : 25);
    if (last.castle) {
      const rank = last.color === "w" ? "1" : "8";
      if (last.castle === "k") slide(`h${rank}`, `f${rank}`);
      else slide(`a${rank}`, `d${rank}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.history.length]);

  // executa o pré-lance quando chega a nossa vez
  useEffect(() => {
    if (!canAct || !premove || over) return;
    const ok = legal.some(
      (m) =>
        m.from === premove.from &&
        m.to === premove.to &&
        (m.promotion ?? "") === (premove.promotion ?? ""),
    );
    setPremove(null);
    if (ok) onMove(premove);
  }, [canAct, premove, legal, over, onMove]);

  const attempt = (from: string, to: string, dragged: boolean) => {
    const cands = legal.filter((m) => m.from === from && m.to === to);
    setSelected(null);
    if (cands.length === 0) return false;
    const needsPromo = cands.some((m) => m.promotion);
    if (premoveMode) {
      setPremove(needsPromo ? { from, to, promotion: "q" } : { from, to });
      return true;
    }
    if (needsPromo) {
      setPromo({ from, to });
      return true;
    }
    if (dragged) skipAnim.current = to;
    onMove({ from, to });
    return true;
  };

  const activate = (sq: string, dragged = false) => {
    if (over || promo) return;
    if (selected && selected !== sq && targets.has(sq)) {
      attempt(selected, sq, dragged);
      return;
    }
    const p = pieceAt.get(sq);
    if (p && p.color === myColor) {
      setSelected(sq === selected && !dragged ? null : sq);
      return;
    }
    setSelected(null);
    if (premove) setPremove(null);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    if (e.button === 2) {
      rightStart.current = sq;
      return;
    }
    if (e.button !== 0) return;
    setCircles([]);
    setArrows([]);
    if (over || promo) return;
    if (selected && targets.has(sq)) {
      attempt(selected, sq, false);
      return;
    }
    const p = pieceAt.get(sq);
    if (p && p.color === myColor) {
      const rect = boardRef.current!.getBoundingClientRect();
      setSelected(sq);
      setFocusSq(sq);
      setDrag({ from: sq, x: e.clientX - rect.left, y: e.clientY - rect.top, moved: false });
      boardRef.current?.setPointerCapture?.(e.pointerId);
      return;
    }
    setSelected(null);
    setPremove(null);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const rect = boardRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const moved = drag.moved || Math.hypot(x - drag.x, y - drag.y) > 4;
    setDrag({ ...drag, x, y, moved });
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (e.button === 2) {
      const start = rightStart.current;
      rightStart.current = null;
      if (!start || !sq) return;
      if (start === sq)
        setCircles((c) => (c.includes(sq) ? c.filter((x) => x !== sq) : [...c, sq]));
      else
        setArrows((a) =>
          a.some((x) => x.from === start && x.to === sq)
            ? a.filter((x) => !(x.from === start && x.to === sq))
            : [...a, { from: start, to: sq }],
        );
      return;
    }
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (d.moved && sq && sq !== d.from) {
      if (!attempt(d.from, sq, true)) setSelected(null);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, sq: string) => {
    const { c, r } = toDisplay(sq);
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const delta = moves[e.key];
    if (delta) {
      e.preventDefault();
      const nc = Math.min(7, Math.max(0, c + delta[0]));
      const nr = Math.min(7, Math.max(0, r + delta[1]));
      const next = fromDisplay(nc, nr);
      setFocusSq(next);
      boardRef.current?.querySelector<HTMLButtonElement>(`[data-sq="${next}"]`)?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate(sq);
    } else if (e.key === "Escape") {
      setSelected(null);
      setPromo(null);
      setPremove(null);
    }
  };

  const choosePromo = (p: PromotionPiece) => {
    if (!promo) return;
    onMove({ from: promo.from, to: promo.to, promotion: p });
    setPromo(null);
  };

  // peças capturadas: em cima o adversário, embaixo eu
  const oppColor: ChessColor = myColor === "w" ? "b" : "w";
  const capturedBy = (c: ChessColor) =>
    c === "w" ? material.capturedByWhite : material.capturedByBlack;
  const lead = (c: ChessColor) => (c === "w" ? material.balance : -material.balance);

  const pieceLabel = (sq: string) => {
    const p = pieceAt.get(sq);
    const what = p
      ? `${t(`xadrez.pieces.${p.type}`)} ${t(p.color === "w" ? "xadrez.white" : "xadrez.black")}`
      : t("xadrez.empty");
    return t("xadrez.square", { square: sq, piece: what });
  };

  const captureSq = last?.captured
    ? last.enPassant
      ? `${last.to[0]}${last.from[1]}`
      : last.to
    : null;
  const premoveSquares = premove ? [premove.from, premove.to] : [];

  return (
    <div className="cwx-root" onContextMenu={(e) => e.preventDefault()}>
      <style>{BOARD_CSS}</style>
      <CapturedRow pieces={capturedBy(oppColor)} color={myColor} lead={lead(oppColor)} />
      <div
        ref={boardRef}
        className={view.result?.reason === "checkmate" ? "cwx-board cwx-mate" : "cwx-board"}
        role="grid"
        aria-label={t("xadrez.board")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        {Array.from({ length: 64 }, (_, i) => {
          const c = i % 8;
          const r = Math.floor(i / 8);
          const sq = fromDisplay(c, r);
          const dark = (FILES.indexOf(sq[0] as string) + Number(sq[1])) % 2 === 1;
          const cls = [
            "cwx-sq",
            dark ? "cwx-dark" : "cwx-light",
            last && (last.from === sq || last.to === sq) ? "cwx-last" : "",
            selected === sq ? "cwx-sel" : "",
            premoveSquares.includes(sq) ? "cwx-pre" : "",
            checkSq === sq ? "cwx-check" : "",
            drag?.moved &&
            squareFromPointCache(drag, boardRef.current, fromDisplay) === sq &&
            targets.has(sq)
              ? "cwx-hover"
              : "",
          ].join(" ");
          return (
            <button
              key={sq}
              type="button"
              data-sq={sq}
              className={cls}
              style={{ left: `${c * 12.5}%`, top: `${r * 12.5}%` }}
              tabIndex={focusSq === sq ? 0 : -1}
              aria-label={pieceLabel(sq)}
              aria-pressed={selected === sq}
              onKeyDown={(e) => onKeyDown(e, sq)}
              onFocus={() => setFocusSq(sq)}
            >
              {c === 0 && <span className="cwx-rank">{sq[1]}</span>}
              {r === 7 && <span className="cwx-file">{sq[0]}</span>}
              {targets.has(sq) && (
                <span
                  className={pieceAt.has(sq) ? "cwx-ring" : "cwx-dot"}
                  style={{ animationDelay: `${waveDelay(selected, sq)}ms` }}
                />
              )}
              {circles.includes(sq) && <span className="cwx-circle" />}
            </button>
          );
        })}

        {pieces.map((p) => {
          const { c, r } = toDisplay(p.square);
          const dragging = drag?.moved && drag.from === p.square;
          const animKey =
            last && last.to === p.square ? `${p.square}:${view.history.length}` : p.square;
          return (
            <div
              key={animKey}
              data-piece={p.square}
              className={[
                "cwx-piece",
                dragging ? "cwx-ghost" : "",
                selected === p.square && !dragging ? "cwx-lifted" : "",
                last?.promotion && last.to === p.square ? "cwx-promoted" : "",
                intro ? "cwx-intro" : "",
                loserColor === p.color ? (p.type === "k" ? "cwx-topple cwx-topple-k" : "cwx-topple") : "",
              ].join(" ")}
              style={{
                left: `${c * 12.5}%`,
                top: `${r * 12.5}%`,
                ["--d" as string]: intro
                  ? `${r * 70 + c * 22}ms`
                  : loserColor === p.color
                    ? `${p.type === "k" ? 0 : 250 + ((c * 3 + r * 5) % 9) * 60}ms`
                    : undefined,
                ["--rot" as string]: (c + r) % 2 ? "-84deg" : "84deg",
              }}
            >
              <span className="cwx-fx">
                <PieceSvg type={p.type} color={p.color} className="cwx-svg" />
              </span>
            </div>
          );
        })}

        {last && !intro && (
          <div
            key={`trail-${view.history.length}`}
            className="cwx-trail"
            style={trailStyle(toDisplay(last.from), toDisplay(last.to))}
          />
        )}

        {captureSq && last?.captured && (
          <div
            key={`fly-${view.history.length}`}
            className="cwx-flyout"
            style={{
              ...posStyle(toDisplay(captureSq)),
              ["--fx" as string]: toDisplay(captureSq).c < 4 ? "-160%" : "160%",
            }}
          >
            <PieceSvg
              type={last.captured}
              color={last.color === "w" ? "b" : "w"}
              className="cwx-svg"
            />
          </div>
        )}

        {captureSq && (
          <div
            key={`burst-${view.history.length}`}
            className="cwx-burst"
            style={posStyle(toDisplay(captureSq))}
          >
            {Array.from({ length: 8 }, (_, k) => (
              <i key={k} style={{ ["--a" as string]: `${k * 45}deg` }} />
            ))}
          </div>
        )}

        {last?.promotion && (
          <div
            key={`promo-fx-${view.history.length}`}
            className="cwx-promo-burst"
            style={posStyle(toDisplay(last.to))}
            aria-hidden="true"
          >
            {Array.from({ length: 10 }, (_, k) => (
              <i key={k} style={{ ["--a" as string]: `${k * 36}deg` }} />
            ))}
          </div>
        )}

        {last?.castle && (
          <div
            key={`castle-${view.history.length}`}
            className="cwx-check-badge cwx-castle-badge"
            style={posStyle(toDisplay(last.to))}
            aria-hidden="true"
          >
            {t("xadrez.castle")}
          </div>
        )}

        {checkSq && (
          <div
            key={`chk-${view.history.length}`}
            className="cwx-check-badge"
            style={posStyle(toDisplay(checkSq))}
            aria-live="polite"
          >
            {t("xadrez.check")}
          </div>
        )}

        {drag?.moved && pieceAt.get(drag.from) && (
          <div className="cwx-drag" style={{ left: drag.x, top: drag.y }}>
            <PieceSvg
              type={pieceAt.get(drag.from)!.type}
              color={pieceAt.get(drag.from)!.color}
              className="cwx-svg"
            />
          </div>
        )}

        <svg className="cwx-arrows" viewBox="0 0 8 8" aria-hidden="true">
          <defs>
            <marker
              id="cwx-head"
              markerWidth="4"
              markerHeight="4"
              refX="2.2"
              refY="2"
              orient="auto"
            >
              <path d="M0,0 L4,2 L0,4 Z" fill="var(--lime)" />
            </marker>
          </defs>
          {arrows.map((a) => {
            const s = toDisplay(a.from);
            const e = toDisplay(a.to);
            return (
              <line
                key={`${a.from}${a.to}`}
                x1={s.c + 0.5}
                y1={s.r + 0.5}
                x2={e.c + 0.5}
                y2={e.r + 0.5}
                stroke="var(--lime)"
                strokeWidth={0.16}
                strokeOpacity={0.85}
                markerEnd="url(#cwx-head)"
                className="cwx-arrow"
              />
            );
          })}
        </svg>

        {promo && (
          <div className="cwx-promo" role="dialog" aria-label={t("xadrez.promotion")}>
            <div
              className={
                toDisplay(promo.to).r === 7 ? "cwx-promo-col cwx-promo-up" : "cwx-promo-col"
              }
              style={{ left: `${toDisplay(promo.to).c * 12.5}%` }}
            >
              {(["q", "r", "b", "n"] as PromotionPiece[]).map((p, k) => (
                <button
                  key={p}
                  type="button"
                  className="cwx-promo-btn"
                  style={{ animationDelay: `${k * 55}ms`, ["--k" as string]: k }}
                  aria-label={`${t("xadrez.promotion")} ${t(`xadrez.pieces.${p}`)}`}
                  autoFocus={k === 0}
                  onClick={() => choosePromo(p)}
                >
                  <PieceSvg type={p} color={myColor} className="cwx-svg" />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="cwx-promo-cancel"
              aria-label="x"
              onClick={() => setPromo(null)}
            />
          </div>
        )}

        {view.result && endOpen && (
          <EndOverlay view={view} myColor={myColor} seat={seat} onClose={() => setEndOpen(false)} />
        )}
      </div>
      <div className="cwx-bar">
        <CapturedRow pieces={capturedBy(myColor)} color={oppColor} lead={lead(myColor)} />
        <button
          type="button"
          className="cwx-tool"
          aria-label={t("xadrez.flip")}
          title={t("xadrez.flip")}
          aria-pressed={userFlip}
          onClick={() => {
            setUserFlip((f) => !f);
            setFlipSpin((n) => n + 1);
            setSelected(null);
            const el = boardRef.current;
            if (el && typeof el.animate === "function" && !reducedMotion())
              el.animate(
                [
                  { transform: "perspective(900px) rotateX(0) scale(1)" },
                  { transform: "perspective(900px) rotateX(18deg) scale(.9)", opacity: 0.55 },
                  { transform: "perspective(900px) rotateX(0) scale(1)" },
                ],
                { duration: 380, easing: "cubic-bezier(.3,.8,.3,1)" },
              );
          }}
        >
          <span key={flipSpin} className={flipSpin ? "cwx-tool-ico cwx-spin" : "cwx-tool-ico"}>
            <ArrowsClockwise size={18} weight="bold" aria-hidden="true" />
          </span>
        </button>
      </div>
      {premove && (
        <button
          type="button"
          className="cwx-premove-chip"
          aria-label={t("xadrez.cancelPremove")}
          onClick={() => setPremove(null)}
        >
          {t("xadrez.premove")} {premove.from}→{premove.to}
          <X size={14} weight="bold" aria-hidden="true" />
        </button>
      )}
      <MoveStrip view={view} label={t("xadrez.moves")} />
    </div>
  );
}

/** Atraso da "onda" de casas possíveis, a partir da peça escolhida. */
function waveDelay(from: string | null, to: string) {
  if (!from) return 0;
  const d = Math.max(
    Math.abs(from.charCodeAt(0) - to.charCodeAt(0)),
    Math.abs(Number(from[1]) - Number(to[1])),
  );
  return (d - 1) * 38;
}

/** Rastro do último lance: faixa entre a casa de saída e a de chegada. */
function trailStyle(a: { c: number; r: number }, b: { c: number; r: number }) {
  const dx = b.c - a.c;
  const dy = b.r - a.r;
  const len = Math.hypot(dx, dy);
  return {
    left: `${(a.c + 0.5) * 12.5}%`,
    top: `${(a.r + 0.5) * 12.5}%`,
    width: `${len * 12.5}%`,
    transform: `rotate(${Math.atan2(dy, dx)}rad)`,
  };
}

function posStyle(d: { c: number; r: number }) {
  return { left: `${d.c * 12.5}%`, top: `${d.r * 12.5}%` };
}

function squareFromPointCache(
  drag: { x: number; y: number },
  el: HTMLDivElement | null,
  fromDisplay: (c: number, r: number) => string,
): string | null {
  if (!el) return null;
  const w = el.clientWidth || 1;
  const c = Math.floor((drag.x / w) * 8);
  const r = Math.floor((drag.y / w) * 8);
  if (c < 0 || c > 7 || r < 0 || r > 7) return null;
  return fromDisplay(c, r);
}

function CapturedRow({
  pieces,
  color,
  lead,
}: {
  pieces: ChessPieceType[];
  color: ChessColor;
  lead: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="cwx-captured">
      {pieces.map((p, i) => (
        <span
          key={`${p}${i}`}
          className="cwx-cap"
          style={{ animationDelay: `${Math.min(i, 6) * 20}ms` }}
        >
          <PieceSvg type={p} color={color} className="cwx-svg" />
        </span>
      ))}
      {lead > 0 && <span key={lead} className="cwx-lead">{t("xadrez.advantage", { n: lead })}</span>}
    </div>
  );
}

function MoveStrip({ view, label }: { view: ChessView; label: string }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [view.history.length]);
  const blackFirst = view.startFen.split(" ")[1] === "b";
  const startNo = Number(view.startFen.split(" ")[5] ?? "1") || 1;
  return (
    <ol ref={ref} className="cwx-moves" aria-label={label}>
      {view.history.map((h, i) => {
        const ply = i + (blackFirst ? 1 : 0);
        const showNo = ply % 2 === 0 || i === 0;
        return (
          <li
            key={i}
            className={i === view.history.length - 1 ? "cwx-move cwx-move-last" : "cwx-move"}
          >
            {showNo && (
              <span className="cwx-move-no">
                {startNo + Math.floor(ply / 2)}.{ply % 2 === 1 ? ".." : ""}
              </span>
            )}
            {h.san}
          </li>
        );
      })}
    </ol>
  );
}

function EndOverlay({
  view,
  myColor,
  seat,
  onClose,
}: {
  view: ChessView;
  myColor: ChessColor;
  seat: 0 | 1;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const res = view.result!;
  const outcome = res.winner === null ? "draw" : res.winner === seat ? "win" : "loss";
  const mine = view.history.filter((h) => h.color === myColor);
  const stats = [
    { k: "moves", v: mine.length },
    { k: "captures", v: mine.filter((h) => h.captured).length },
    { k: "checks", v: mine.filter((h) => h.check).length },
  ];
  return (
    <div
      className={`cwx-end cwx-end-${outcome}`}
      role="dialog"
      aria-modal="false"
      aria-label={t(`xadrez.result.${outcome}`)}
    >
      {outcome === "win" && (
        <div className="cwx-confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 70}ms` }}
            />
          ))}
        </div>
      )}
      <div className="cwx-end-card">
        <p className="cwx-end-reason">
          {t(`xadrez.reason.${res.reason}`, { defaultValue: res.reason })}
        </p>
        <h3 className="cwx-end-title">{t(`xadrez.result.${outcome}`)}</h3>
        <dl className="cwx-end-stats">
          {stats.map((s, i) => (
            <div key={s.k} style={{ animationDelay: `${200 + i * 90}ms` }}>
              <dt>{t(`xadrez.stats.${s.k}`)}</dt>
              <dd>{s.v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="cwx-end-btn" onClick={onClose}>
          {t("xadrez.showBoard")}
        </button>
      </div>
    </div>
  );
}
