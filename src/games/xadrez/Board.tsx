// Tabuleiro de xadrez do ClassWars: clicar ou arrastar, pré-lance, setas/círculos com o botão direito,
// animação da peça deslizando (200ms, como o Lichess), peça comida a 50% durante o lance, xeque pulsando,
// promoção, revisão de lances (◀ ▶), dois conjuntos de peças e tela de fim de jogo.
import { Chess } from "chess.js";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowsClockwise,
  CaretDoubleLeft,
  CaretDoubleRight,
  CaretLeft,
  CaretRight,
  X,
} from "@phosphor-icons/react";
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
import { PieceSvg, PIECE_SETS, type PieceSet } from "./pieces";
import { BOARD_CSS } from "./boardCss";

const FILES = "abcdefgh";
/** Pincel das setas e círculos: limão (padrão) ou branco (Shift/Alt + botão direito). */
type Brush = "lime" | "white";
type Arrow = { from: string; to: string; brush: Brush };
type Mark = { sq: string; brush: Brush };
/** Tempo do deslize da peça (Lichess: 200ms, cubic in-out). */
const MOVE_MS = 200;
const MOVE_EASE = "cubic-bezier(.65,0,.35,1)";
const SET_KEY = "cw.xadrez.pieces";
const WOOD_KEY = "cw.xadrez.wood";
function readWood(): boolean {
  try {
    return typeof window === "undefined" || window.localStorage.getItem(WOOD_KEY) !== "0";
  } catch {
    return true;
  }
}

function readPieceSet(): PieceSet {
  try {
    const v = window.localStorage.getItem(SET_KEY);
    return v === "figurinha" ? "figurinha" : "clube";
  } catch {
    return "clube";
  }
}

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
  const [drag, setDrag] = useState<{
    from: string;
    x: number;
    y: number;
    sx: number;
    sy: number;
    moved: boolean;
    /** já estava selecionada: soltar sem arrastar tira a seleção (tocar-tocar) */
    wasSel: boolean;
    touch: boolean;
  } | null>(null);
  const [pieceSet, setPieceSet] = useState<PieceSet>(readPieceSet);
  const [wood, setWood] = useState<boolean>(readWood);
  const toggleWood = () => {
    setWood((w) => {
      try {
        window.localStorage.setItem(WOOD_KEY, w ? "0" : "1");
      } catch {
        /* sem armazenamento */
      }
      return !w;
    });
  };
  const [setSwap, setSetSwap] = useState(0);
  /** lance em revisão (null = ao vivo); 0 = posição inicial */
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [rightCur, setRightCur] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string } | null>(null);
  const [premove, setPremove] = useState<ChessMove | null>(null);
  const [circles, setCircles] = useState<Mark[]>([]);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [focusSq, setFocusSq] = useState<string>(myColor === "w" ? "e2" : "e7");
  const [endOpen, setEndOpen] = useState(true);
  // entrada: peças caem em cascata quando a partida começa do zero
  const [intro, setIntro] = useState(() => view.history.length === 0 && !view.result);
  useEffect(() => {
    if (!intro) return;
    const id = window.setTimeout(() => setIntro(false), 650);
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
  const rightStart = useRef<{ sq: string; brush: Brush } | null>(null);
  /** tamanho do histórico em que o lance foi arrastado e solto: encaixa na hora, sem deslizar */
  const dropped = useRef<number | null>(null);

  const liveLen = view.history.length;
  const shownLen = reviewPly === null ? liveLen : Math.min(reviewPly, liveLen);
  const reviewing = shownLen !== liveLen;
  const prevLen = useRef(shownLen);
  const fen = reviewing
    ? shownLen === 0
      ? view.startFen
      : (view.history[shownLen - 1]?.fen ?? view.fen)
    : view.fen;
  const instant = dropped.current === shownLen && !reviewing;
  // chegou lance novo: volta para o ao vivo
  useEffect(() => setReviewPly(null), [liveLen]);

  const over = !!view.result;
  const premoveMode = !canAct && !over;
  const pieces = useMemo(() => piecesFromFen(fen), [fen]);
  const pieceAt = useMemo(() => new Map(pieces.map((p) => [p.square, p])), [pieces]);
  const legal = useMemo(
    () =>
      over || reviewing
        ? []
        : canAct
          ? movesFor(view.fen, myColor, false)
          : movesFor(view.fen, myColor, true),
    [view.fen, canAct, over, myColor, reviewing],
  );
  const last = shownLen > 0 ? view.history[shownLen - 1] : undefined;
  const inCheck = useMemo(() => isInCheck(fen), [fen]);
  const sideToMove: ChessColor = fen.split(" ")[1] === "b" ? "b" : "w";
  const checkSq = inCheck
    ? pieces.find((p) => p.type === "k" && p.color === sideToMove)?.square
    : undefined;
  const material = useMemo(() => materialSummary(fen), [fen]);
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

  // animação da peça deslizando (FLIP com Web Animations): 200ms, cubic in-out, sem pulo.
  // Ao soltar uma peça arrastada não há deslize (encaixa na hora); voltar na revisão desliza ao contrário.
  useLayoutEffect(() => {
    const len = shownLen;
    const prev = prevLen.current;
    prevLen.current = len;
    const forward = len === prev + 1;
    const back = len === prev - 1;
    if ((!forward && !back) || reducedMotion()) return;
    const board = boardRef.current;
    if (!board) return;
    const slide = (from: string, to: string, settle: boolean) => {
      const el = board.querySelector<HTMLElement>(`[data-piece="${to}"]`);
      if (!el || typeof el.animate !== "function") return;
      const a = toDisplay(from);
      const b = toDisplay(to);
      el.style.zIndex = "5";
      const anim = el.animate(
        [
          { transform: `translate(${(a.c - b.c) * 100}%, ${(a.r - b.r) * 100}%)` },
          { transform: "translate(0,0)" },
        ],
        { duration: MOVE_MS, easing: MOVE_EASE },
      );
      anim.onfinish = anim.oncancel = () => {
        el.style.zIndex = "";
      };
      // pouso: achata 90ms e volta (squash & stretch curto)
      const fx = el.querySelector<HTMLElement>(".cwx-fx");
      if (settle && fx && typeof fx.animate === "function")
        fx.animate(
          [
            { transform: "scale(1)" },
            { transform: "scale(1.1,.9)", offset: 0.4 },
            { transform: "scale(1)" },
          ],
          { duration: 150, delay: MOVE_MS - 20, easing: "cubic-bezier(.3,.7,.4,1)" },
        );
    };
    if (back) {
      const undone = view.history[len];
      if (!undone) return;
      slide(undone.to, undone.from, false);
      if (undone.castle) {
        const rank = undone.color === "w" ? "1" : "8";
        if (undone.castle === "k") slide(`f${rank}`, `h${rank}`, false);
        else slide(`d${rank}`, `a${rank}`, false);
      }
      return;
    }
    if (!last) return;
    const isDrop = dropped.current === len;
    if (!isDrop) slide(last.from, last.to, !!last.captured || !!last.check);
    if (last.castle) {
      const rank = last.color === "w" ? "1" : "8";
      if (last.castle === "k") slide(`h${rank}`, `f${rank}`, false);
      else slide(`a${rank}`, `d${rank}`, false);
    }
    if (reviewing) return;
    const hit = isDrop ? 0 : MOVE_MS;
    if (last.check && typeof board.animate === "function") {
      const mate = /#$/.test(last.san);
      // tremor curto com decaimento (xeque 4px; mate 6px e 200ms, como pede o catálogo)
      const a = mate ? 6 : 4;
      board.animate(
        [
          { transform: "translate(0,0)" },
          { transform: `translate(${-a}px,${a * 0.3}px) rotate(-.4deg)` },
          { transform: `translate(${a * 0.6}px,${-a * 0.2}px) rotate(.3deg)` },
          { transform: `translate(${-a * 0.25}px,0)` },
          { transform: "translate(0,0)" },
        ],
        { duration: mate ? 200 : 260, delay: hit, easing: "ease-out" },
      );
    }
    if (last.captured || last.check)
      window.setTimeout(() => navigator.vibrate?.(last.check ? [20, 40, 20] : 18), hit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownLen]);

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
    dropped.current = dragged ? liveLen + 1 : null;
    onMove({ from, to });
    return true;
  };

  const activate = (sq: string, dragged = false) => {
    if (reviewing) {
      setReviewPly(null);
      return;
    }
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
      rightStart.current = { sq, brush: e.shiftKey || e.altKey ? "white" : "lime" };
      setRightCur(sq);
      setSelected(null);
      return;
    }
    if (e.button !== 0) return;
    setCircles([]);
    setArrows([]);
    if (reviewing) {
      // tocar no tabuleiro durante a revisão volta para a posição ao vivo
      setReviewPly(null);
      return;
    }
    if (over || promo) return;
    if (selected && targets.has(sq)) {
      attempt(selected, sq, false);
      return;
    }
    const p = pieceAt.get(sq);
    if (p && p.color === myColor) {
      const rect = boardRef.current!.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setSelected(sq);
      setFocusSq(sq);
      setDrag({
        from: sq,
        x,
        y,
        sx: x,
        sy: y,
        moved: false,
        wasSel: selected === sq,
        touch: e.pointerType === "touch",
      });
      boardRef.current?.setPointerCapture?.(e.pointerId);
      return;
    }
    // casa vazia ou peça do outro: limpa seleção e cancela o pré-lance (queixa nº 1 no celular)
    setSelected(null);
    setPremove(null);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (rightStart.current) {
      const sq = squareFromPoint(e.clientX, e.clientY);
      if (sq !== rightCur) setRightCur(sq);
      return;
    }
    if (!drag) return;
    const rect = boardRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // Lichess: o arraste só começa depois de 3px (no toque, 6px, para o tocar-tocar não virar arraste)
    const moved = drag.moved || Math.hypot(x - drag.sx, y - drag.sy) > (drag.touch ? 6 : 3);
    setDrag({ ...drag, x, y, moved });
  };

  /** Soltou fora de um destino: a peça volta voando para a casa de origem (160ms). */
  const snapBack = (from: string, x: number, y: number) => {
    const board = boardRef.current;
    const el = board?.querySelector<HTMLElement>(`[data-piece="${from}"]`);
    if (!board || !el || typeof el.animate !== "function" || reducedMotion()) return;
    const cell = board.clientWidth / 8 || 1;
    const o = toDisplay(from);
    const dx = (x - (o.c + 0.5) * cell) / cell;
    const dy = (y - (o.r + 0.5) * cell) / cell;
    el.animate(
      [{ transform: `translate(${dx * 100}%, ${dy * 100}%)` }, { transform: "translate(0,0)" }],
      { duration: 160, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (e.button === 2) {
      const start = rightStart.current;
      rightStart.current = null;
      setRightCur(null);
      if (!start || !sq) return;
      const brush = start.brush;
      if (start.sq === sq)
        setCircles((c) =>
          c.some((m) => m.sq === sq && m.brush === brush)
            ? c.filter((m) => m.sq !== sq)
            : [...c.filter((m) => m.sq !== sq), { sq, brush }],
        );
      else
        setArrows((a) =>
          a.some((x) => x.from === start.sq && x.to === sq && x.brush === brush)
            ? a.filter((x) => !(x.from === start.sq && x.to === sq))
            : [...a.filter((x) => !(x.from === start.sq && x.to === sq)), { from: start.sq, to: sq, brush }],
        );
      return;
    }
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) {
      // tocar-tocar: tocar de novo na peça já escolhida tira a seleção
      if (d.wasSel && sq === d.from) setSelected(null);
      return;
    }
    if (sq && sq !== d.from && attempt(d.from, sq, true)) return;
    setSelected(null);
    snapBack(d.from, d.x, d.y);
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
    dropped.current = null;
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

  const changeSet = () => {
    const next = PIECE_SETS[(PIECE_SETS.indexOf(pieceSet) + 1) % PIECE_SETS.length]!;
    setPieceSet(next);
    setSetSwap((n) => n + 1);
    try {
      window.localStorage.setItem(SET_KEY, next);
    } catch {
      /* sem armazenamento: vale só nesta partida */
    }
  };
  const goTo = (ply: number) => {
    const n = Math.max(0, Math.min(liveLen, ply));
    setSelected(null);
    setReviewPly(n === liveLen ? null : n);
  };
  // atraso dos efeitos de impacto: esperam a peça chegar (zero quando a peça foi solta arrastando)
  const hitDelay = `${instant || reducedMotion() ? 0 : MOVE_MS - 10}ms`;
  const rightPreview =
    rightStart.current && rightCur && rightCur !== rightStart.current.sq
      ? { from: rightStart.current.sq, to: rightCur, brush: rightStart.current.brush }
      : null;
  const drawn: (Arrow & { preview?: boolean })[] = rightPreview
    ? [...arrows, { ...rightPreview, preview: true }]
    : arrows;

  return (
    <div
      className={[
        "cwx-root",
        `cwx-set-${pieceSet}`,
        wood ? "cwx-wood" : "",
        reviewing ? "cwx-reviewing" : "",
        canAct && !over ? "cwx-myturn" : "",
      ].join(" ")}
      onContextMenu={(e) => e.preventDefault()}
    >
      <style>{BOARD_CSS}</style>
      <CapturedRow
        pieces={capturedBy(oppColor)}
        color={myColor}
        lead={lead(oppColor)}
        set={pieceSet}
      />
      <div
        ref={boardRef}
        className={
          (view.result?.reason === "checkmate" && !reviewing ? "cwx-board cwx-mate" : "cwx-board") +
          (instant ? " cwx-instant" : "")
        }
        style={{ ["--hit" as string]: hitDelay }}
        role="grid"
        aria-label={t("xadrez.board")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          setDrag(null);
          rightStart.current = null;
          setRightCur(null);
        }}
      >
        {Array.from({ length: 64 }, (_, i) => {
          const c = i % 8;
          const r = Math.floor(i / 8);
          const sq = fromDisplay(c, r);
          const dark = (FILES.indexOf(sq[0] as string) + Number(sq[1])) % 2 === 1;
          const own = pieceAt.get(sq)?.color === myColor && !over && !reviewing;
          const cls = [
            "cwx-sq",
            dark ? "cwx-dark" : "cwx-light",
            last && (last.from === sq || last.to === sq) ? "cwx-last" : "",
            selected === sq ? "cwx-sel" : "",
            premoveSquares.includes(sq) ? "cwx-pre" : "",
            checkSq === sq ? "cwx-check" : "",
            targets.has(sq) ? "cwx-target" : "",
            own ? "cwx-own" : "",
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
              {/* coordenadas por dentro das casas, como no Lichess: números à direita, letras embaixo */}
              {c === 7 && <span className="cwx-rank">{sq[1]}</span>}
              {r === 7 && <span className="cwx-file">{sq[0]}</span>}
              {targets.has(sq) && (
                <span
                  className={pieceAt.has(sq) ? "cwx-ring" : "cwx-dot"}
                  style={{ animationDelay: `${waveDelay(selected, sq)}ms` }}
                />
              )}
              {circles.map((m) =>
                m.sq === sq ? (
                  <span key={m.brush} className={`cwx-circle cwx-brush-${m.brush}`} />
                ) : null,
              )}
            </button>
          );
        })}

        {checkSq && (
          <div
            key={`chk-ring-${shownLen}`}
            className="cwx-check-ring"
            style={posStyle(toDisplay(checkSq))}
            aria-hidden="true"
          />
        )}

        {pieces.map((p) => {
          const { c, r } = toDisplay(p.square);
          const dragging = drag?.moved && drag.from === p.square;
          const animKey = last && last.to === p.square ? `${p.square}:${shownLen}` : p.square;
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
                loserColor === p.color && !reviewing
                  ? p.type === "k"
                    ? "cwx-topple cwx-topple-k"
                    : "cwx-topple"
                  : "",
              ].join(" ")}
              style={{
                left: `${c * 12.5}%`,
                top: `${r * 12.5}%`,
                ["--d" as string]: intro
                  ? `${(flipped ? 7 - r : r) * 26 + c * 4}ms`
                  : loserColor === p.color
                    ? `${p.type === "k" ? 0 : 200 + ((c * 3 + r * 5) % 9) * 40}ms`
                    : undefined,
                ["--rot" as string]: (c + r) % 2 ? "-84deg" : "84deg",
              }}
            >
              <span className="cwx-fx">
                <span key={setSwap} className={setSwap ? "cwx-swap" : "cwx-swapless"}>
                  <PieceSvg type={p.type} color={p.color} set={pieceSet} className="cwx-svg" />
                </span>
              </span>
            </div>
          );
        })}

        {last && !intro && !instant && (
          <div
            key={`trail-${shownLen}`}
            className="cwx-trail"
            style={trailStyle(toDisplay(last.from), toDisplay(last.to))}
          />
        )}

        {/* Lichess: a peça comida fica a 50% enquanto a outra chega e depois some encolhendo */}
        {captureSq && last?.captured && !reviewing && (
          <div
            key={`fade-${shownLen}`}
            className="cwx-fading"
            style={posStyle(toDisplay(captureSq))}
            aria-hidden="true"
          >
            <PieceSvg
              type={last.captured}
              color={last.color === "w" ? "b" : "w"}
              set={pieceSet}
              className="cwx-svg"
            />
          </div>
        )}

        {captureSq && !reviewing && (
          <div
            key={`burst-${shownLen}`}
            className="cwx-burst"
            style={posStyle(toDisplay(captureSq))}
            aria-hidden="true"
          >
            {Array.from({ length: 8 }, (_, k) => (
              <i key={k} style={{ ["--a" as string]: `${k * 45 + 22}deg` }} />
            ))}
          </div>
        )}

        {last?.captured && captureSq && !reviewing && (
          <div
            key={`pts-${shownLen}`}
            className={last.color === myColor ? "cwx-points" : "cwx-points cwx-points-opp"}
            style={posStyle(toDisplay(captureSq))}
            aria-hidden="true"
          >
            +{PIECE_POINTS[last.captured]}
          </div>
        )}

        {last?.promotion && !reviewing && (
          <div
            key={`promo-fx-${shownLen}`}
            className="cwx-promo-burst"
            style={posStyle(toDisplay(last.to))}
            aria-hidden="true"
          >
            {Array.from({ length: 10 }, (_, k) => (
              <i key={k} style={{ ["--a" as string]: `${k * 36}deg` }} />
            ))}
          </div>
        )}

        {last?.castle && !reviewing && (
          <div
            key={`castle-${shownLen}`}
            className="cwx-check-badge cwx-castle-badge"
            style={posStyle(toDisplay(last.to))}
            aria-hidden="true"
          >
            <span>{t("xadrez.castle")}</span>
          </div>
        )}

        {checkSq && !reviewing && (
          <div
            key={`chk-${shownLen}`}
            className="cwx-check-badge"
            style={posStyle(toDisplay(checkSq))}
            aria-live="polite"
          >
            <span>{t("xadrez.check")}</span>
          </div>
        )}

        {drag?.moved && pieceAt.get(drag.from) && (
          <div className="cwx-drag" style={{ left: drag.x, top: drag.y }}>
            <PieceSvg
              type={pieceAt.get(drag.from)!.type}
              color={pieceAt.get(drag.from)!.color}
              set={pieceSet}
              className="cwx-svg"
            />
          </div>
        )}

        <svg className="cwx-arrows" viewBox="0 0 8 8" aria-hidden="true">
          <defs>
            {(["lime", "white"] as Brush[]).map((b) => (
              <marker
                key={b}
                id={`cwx-head-${b}`}
                markerWidth="4"
                markerHeight="4"
                refX="2.05"
                refY="2"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <path
                  d="M0,0 L4,2 L0,4 Z"
                  fill={b === "lime" ? "var(--lime)" : "#fff"}
                  stroke="#0a0a0a"
                  strokeWidth={0.35}
                  strokeLinejoin="round"
                />
              </marker>
            ))}
          </defs>
          {drawn.map((a) => {
            const s0 = toDisplay(a.from);
            const e0 = toDisplay(a.to);
            const dx = e0.c - s0.c;
            const dy = e0.r - s0.r;
            const len = Math.hypot(dx, dy) || 1;
            // recua a ponta para a cabeça da seta terminar no centro da casa
            const x2 = e0.c + 0.5 - (dx / len) * 0.32;
            const y2 = e0.r + 0.5 - (dy / len) * 0.32;
            const common = {
              x1: s0.c + 0.5,
              y1: s0.r + 0.5,
              x2,
              y2,
              strokeLinecap: "round" as const,
            };
            return (
              <g
                key={`${a.from}${a.to}${a.preview ? "p" : ""}`}
                className={a.preview ? "cwx-arrow cwx-arrow-preview" : "cwx-arrow"}
              >
                <line {...common} stroke="#0a0a0a" strokeWidth={0.2} />
                <line
                  {...common}
                  stroke={a.brush === "lime" ? "var(--lime)" : "#fff"}
                  strokeWidth={0.15}
                  markerEnd={`url(#cwx-head-${a.brush})`}
                  pathLength={1}
                  className="cwx-arrow-line"
                />
              </g>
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
                  style={{ animationDelay: `${k * 40}ms`, ["--k" as string]: k }}
                  aria-label={`${t("xadrez.promotion")} ${t(`xadrez.pieces.${p}`)}`}
                  autoFocus={k === 0}
                  onClick={() => choosePromo(p)}
                >
                  <PieceSvg type={p} color={myColor} set={pieceSet} className="cwx-svg" />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="cwx-promo-cancel"
              aria-label={t("xadrez.cancel")}
              onClick={() => setPromo(null)}
            />
          </div>
        )}

        {reviewing && (
          <button type="button" className="cwx-review-pill" onClick={() => setReviewPly(null)}>
            {t("xadrez.reviewing", { n: shownLen })}
            <span>{t("xadrez.backLive")}</span>
          </button>
        )}

        {view.result && endOpen && !reviewing && (
          <EndOverlay view={view} myColor={myColor} seat={seat} onClose={() => setEndOpen(false)} />
        )}
      </div>
      <div className="cwx-bar">
        <CapturedRow
          pieces={capturedBy(myColor)}
          color={oppColor}
          lead={lead(myColor)}
          set={pieceSet}
        />
        <div className="cwx-tools">
          <button
            type="button"
            className="cwx-tool"
            aria-label={t("xadrez.pieceSet", { name: t(`xadrez.sets.${pieceSet}`) })}
            title={t("xadrez.pieceSet", { name: t(`xadrez.sets.${pieceSet}`) })}
            onClick={changeSet}
          >
            <span key={setSwap} className={setSwap ? "cwx-tool-ico cwx-hop" : "cwx-tool-ico"}>
              <PieceSvg type="n" color="w" set={pieceSet} className="cwx-tool-piece" />
            </span>
          </button>
          <button
            type="button"
            className="cwx-tool"
            aria-label={t("xadrez.boardTheme")}
            title={t("xadrez.boardTheme")}
            aria-pressed={wood}
            onClick={toggleWood}
          >
            <span className="cwx-tool-ico cwx-wood-ico" aria-hidden="true" />
          </button>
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
                    { transform: "perspective(900px) rotateX(14deg) scale(.94)", opacity: 0.6 },
                    { transform: "perspective(900px) rotateX(0) scale(1)" },
                  ],
                  { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" },
                );
            }}
          >
            <span key={flipSpin} className={flipSpin ? "cwx-tool-ico cwx-spin" : "cwx-tool-ico"}>
              <ArrowsClockwise size={18} weight="bold" aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>
      {premove && (
        <button
          type="button"
          className="cwx-premove-chip"
          aria-label={t("xadrez.cancelPremove")}
          onClick={() => setPremove(null)}
        >
          <span className="cwx-premove-tag">{t("xadrez.premove")}</span>
          {pieceAt.get(premove.from) && (
            <PieceSvg
              type={pieceAt.get(premove.from)!.type}
              color={myColor}
              set={pieceSet}
              className="cwx-chip-piece"
            />
          )}
          {premove.to}
          <X size={14} weight="bold" aria-hidden="true" />
        </button>
      )}
      <MoveList
        view={view}
        shown={shownLen}
        onGo={goTo}
        set={pieceSet}
        labels={{
          list: t("xadrez.moves"),
          first: t("xadrez.nav.first"),
          prev: t("xadrez.nav.prev"),
          next: t("xadrez.nav.next"),
          last: t("xadrez.nav.last"),
        }}
      />
    </div>
  );
}

const PIECE_POINTS: Record<ChessPieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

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
  set,
}: {
  pieces: ChessPieceType[];
  color: ChessColor;
  lead: number;
  set: PieceSet;
}) {
  const { t } = useTranslation();
  // agrupado por tipo e empilhado (como Lichess/chess.com): peões, cavalos, bispos, torres, dama
  const order: ChessPieceType[] = ["p", "n", "b", "r", "q"];
  const groups = order
    .map((type) => ({ type, n: pieces.filter((p) => p === type).length }))
    .filter((g) => g.n > 0);
  return (
    <div className="cwx-captured" aria-label={t("xadrez.captured")}>
      {groups.map((g) => (
        <span key={g.type} className="cwx-cap-group">
          {Array.from({ length: g.n }, (_, i) => (
            <span key={i} className="cwx-cap">
              <PieceSvg type={g.type} color={color} set={set} className="cwx-svg" />
            </span>
          ))}
        </span>
      ))}
      {lead > 0 && (
        <span key={lead} className="cwx-lead">
          {t("xadrez.advantage", { n: lead })}
        </span>
      )}
    </div>
  );
}

/** Histórico estilo Lichess: pares numerados, lance atual em limão, clique para rever e ◀ ▶. */
function MoveList({
  view,
  shown,
  onGo,
  set,
  labels,
}: {
  view: ChessView;
  shown: number;
  onGo: (ply: number) => void;
  set: PieceSet;
  labels: { list: string; first: string; prev: string; next: string; last: string };
}) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cur = el.querySelector<HTMLElement>("[data-cur='1']");
    if (!cur) {
      el.scrollLeft = shown === 0 ? 0 : el.scrollWidth;
      return;
    }
    el.scrollLeft = cur.offsetLeft - el.clientWidth / 2 + cur.offsetWidth / 2;
  }, [shown, view.history.length]);
  const blackFirst = view.startFen.split(" ")[1] === "b";
  const startNo = Number(view.startFen.split(" ")[5] ?? "1") || 1;
  const total = view.history.length;
  // monta pares [branco, preto]
  const rows: { no: number; w?: number; b?: number }[] = [];
  view.history.forEach((_, i) => {
    const ply = i + (blackFirst ? 1 : 0);
    const no = startNo + Math.floor(ply / 2);
    if (ply % 2 === 0 || rows.length === 0) rows.push({ no });
    const row = rows[rows.length - 1]!;
    if (ply % 2 === 0) row.w = i;
    else row.b = i;
  });
  const cell = (i: number | undefined, side: "w" | "b") => {
    if (i === undefined)
      return (
        <span className="cwx-mv cwx-mv-empty" aria-hidden="true">
          …
        </span>
      );
    const h = view.history[i]!;
    const cur = i + 1 === shown;
    const fig = h.piece !== "p" && /^[NBRQK]/.test(h.san);
    return (
      <button
        type="button"
        data-cur={cur ? "1" : undefined}
        className={[
          "cwx-mv",
          cur ? "cwx-mv-cur" : "",
          i === total - 1 ? "cwx-mv-new" : "",
          h.check ? "cwx-mv-check" : "",
        ].join(" ")}
        aria-current={cur ? "step" : undefined}
        onClick={() => onGo(i + 1)}
      >
        {fig && <PieceSvg type={h.piece} color={side} set={set} className="cwx-mv-fig" />}
        {fig ? h.san.slice(1) : h.san}
      </button>
    );
  };
  const nav = (label: string, to: number, icon: ReactNode, disabled: boolean, live = false) => (
    <button
      type="button"
      className={live ? "cwx-nav cwx-nav-live" : "cwx-nav"}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onGo(to)}
    >
      {icon}
    </button>
  );
  return (
    <div className="cwx-history">
      {nav(labels.first, 0, <CaretDoubleLeft size={14} weight="bold" />, shown === 0)}
      {nav(labels.prev, shown - 1, <CaretLeft size={14} weight="bold" />, shown === 0)}
      <ol ref={ref} className="cwx-moves" aria-label={labels.list}>
        {rows.map((r) => (
          <li key={r.no} className="cwx-pair">
            <span className="cwx-move-no">{r.no}.</span>
            {cell(r.w, "w")}
            {r.b !== undefined || r.w === undefined ? cell(r.b, "b") : null}
          </li>
        ))}
      </ol>
      {nav(labels.next, shown + 1, <CaretRight size={14} weight="bold" />, shown >= total)}
      {nav(labels.last, total, <CaretDoubleRight size={14} weight="bold" />, shown >= total, shown < total)}
    </div>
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
          {Array.from({ length: 30 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 37 + 7) % 100}%`,
                animationDelay: `${(i % 8) * 45}ms`,
                animationDuration: `${1300 + ((i * 53) % 5) * 80}ms`,
                ["--dx" as string]: `${((i * 29) % 9) - 4}vmin`,
                ["--r" as string]: `${(i % 2 ? 1 : -1) * (360 + ((i * 47) % 4) * 120)}deg`,
              }}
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
