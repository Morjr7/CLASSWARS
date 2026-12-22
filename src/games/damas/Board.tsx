// Tabuleiro de damas do ClassWars: clicar/arrastar, captura múltipla passo a passo (ou direto no destino).
// Animações (tempos do catálogo, docs/referencias/jogos.md §2): peça sobe com "squash", casas possíveis em
// onda, caminho da captura desenhado antes de jogar, salto de 150ms por captura com 40ms de pausa,
// capturadas como fantasma a 30% até o fim do lance e saindo juntas, letreiro COMBO x2/x3!, captura
// obrigatória pulsando, último lance destacado, coroação com giro de 500ms e brilho limão, dama com
// rastro e fim de jogo com o perdedor tombando. Só transform/opacity; prefers-reduced-motion desliga tudo.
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
import { CROUCH, CROWN_AT, HOP_PAUSE, LAND, VANISH, moveTimeline } from "./timeline";

export { moveTimeline };

const FILES = "abcdefgh";
const oppColorOf = (c: "w" | "b") => (c === "w" ? "b" : "w");
const TRAIL = 4;
const reducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const diagDist = (a: string, b: string) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));
/** ease-in-out cúbico (o mesmo do chessground) */
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);

/** Marcas da borda serrilhada (lateral da pedra) entre 15° e 165°, no arco de baixo. */
const RIDGES = Array.from({ length: 15 }, (_, i) => {
  const a = ((15 + i * 10.7) * Math.PI) / 180;
  return { x: 50 + 41 * Math.cos(a), y: Math.sin(a) * 41 };
});

/** Pedra de damas de verdade, desenhada chapada: lateral serrilhada, face com sulcos concêntricos em
 *  relevo (linha escura embaixo + linha clara em cima), sombra sólida curta. A dama são duas pedras
 *  empilhadas com uma coroa em relevo (preta na branca, branca na preta). */
export function Disc({
  color,
  king,
  shadow = true,
}: {
  color: "w" | "b";
  king: boolean;
  shadow?: boolean;
}) {
  const w = color === "w";
  const face = w ? "#f2f2ee" : "#1c1c1c";
  const side = w ? "#c9c7bb" : "#0e0e0e";
  const ring = w ? "#d0d0c8" : "#3a3a3a";
  const lo = w ? "#9d9b90" : "#000";
  const hi = w ? "#ffffff" : "#5a5a56";
  const ink = "#0a0a0a";
  const crown = w ? "#0a0a0a" : "#f2f2ee";
  const crownHi = w ? "#5a5a56" : "#ffffff";
  const crownLo = w ? "#ffffff" : "#000";
  /** lateral (espessura) com as marcas da borda */
  const body = (cy: number, key: string) => (
    <g key={key}>
      <circle cx="50" cy={cy + 7} r="41" fill={side} stroke={ink} strokeWidth="3" />
      {RIDGES.map((p, i) => (
        <line
          key={i}
          x1={p.x}
          x2={p.x}
          y1={cy + p.y + 1.5}
          y2={cy + p.y + 6}
          stroke={ink}
          strokeWidth="1.4"
          opacity={w ? 0.3 : 0.6}
        />
      ))}
      {!w &&
        RIDGES.map((p, i) => (
          <line
            key={`h${i}`}
            x1={p.x + 1.6}
            x2={p.x + 1.6}
            y1={cy + p.y + 2}
            y2={cy + p.y + 5.5}
            stroke="#3a3a3a"
            strokeWidth="1"
          />
        ))}
    </g>
  );
  /** sulco em relevo: sombra deslocada para baixo e luz para cima */
  const groove = (cy: number, r: number, wd: number, k: string) => (
    <g key={k} fill="none">
      <circle cx="50" cy={cy + 1.1} r={r} stroke={lo} strokeWidth={wd} opacity={w ? 0.55 : 0.9} />
      <circle cx="50" cy={cy - 1.1} r={r} stroke={hi} strokeWidth={wd} opacity={w ? 1 : 0.55} />
      <circle cx="50" cy={cy} r={r} stroke={ring} strokeWidth={wd * 0.8} />
    </g>
  );
  const top = king ? 39 : 45;
  return (
    <svg viewBox="0 0 100 100" className="cwd-svg" aria-hidden="true" focusable="false">
      {shadow && <circle cx="50" cy={(king ? 56 : 52) + 3.5} r="41" fill="#000" opacity={0.35} />}
      {king && <g className="cwd-kbase">{body(49, "base")}</g>}
      {body(top, "top")}
      <circle cx="50" cy={top} r="41" fill={face} stroke={ink} strokeWidth="3" />
      {/* aro interno largo e sulcos concêntricos */}
      {groove(top, 33, 2.6, "g1")}
      {groove(top, 22, 2, "g2")}
      {!king && <circle cx="50" cy={top} r="6" fill={ring} stroke={lo} strokeWidth="1" opacity={0.9} />}
      {/* brilho chapado na borda de cima */}
      <path
        d={`M21 ${top - 13} A37 37 0 0 1 44 ${top - 36}`}
        fill="none"
        stroke="#fff"
        strokeWidth="3.4"
        strokeLinecap="round"
        opacity={w ? 0.95 : 0.3}
      />
      {king && (
        // coroa em relevo dentro do aro
        <g className="cwd-crown">
          <path
            d="M33 52 L30 33 L40 41 L50 28 L60 41 L70 33 L67 52 Z"
            transform="translate(0 1.4)"
            fill={crownLo}
            opacity={w ? 1 : 0.8}
          />
          <path
            d="M33 52 L30 33 L40 41 L50 28 L60 41 L70 33 L67 52 Z"
            fill={crown}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M35 46 H65" stroke={crownHi} strokeWidth="2" strokeLinecap="round" />
          <circle cx="30" cy="32" r="3.2" fill={crown} stroke={ink} strokeWidth="1.4" />
          <circle cx="50" cy="27" r="3.6" fill={crown} stroke={ink} strokeWidth="1.4" />
          <circle cx="70" cy="32" r="3.2" fill={crown} stroke={ink} strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
}

export function Board({ view, seat, canAct, onMove }: BoardProps<DamasView, DamasMove>) {
  const { t } = useTranslation();
  const myColor = seat === 0 ? "w" : "b";
  const flipped = seat === 1;
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [partial, setPartial] = useState<string[]>([]);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const [focusSq, setFocusSq] = useState(seat === 0 ? "c3" : "f6");
  const [endOpen, setEndOpen] = useState(true);
  /** lance cujos efeitos (combo, faíscas, rastro) estão em cena */
  const [fxLen, setFxLen] = useState(-1);
  const prevLen = useRef(view.history.length);
  const skipAnim = useRef(false);
  /** toque numa peça que não pode jogar (captura obrigatória): reinicia o aviso com tremida */
  const [nope, setNope] = useState(0);

  const over = !!view.result;
  const [intro, setIntro] = useState(() => view.history.length === 0 && !view.result);
  useEffect(() => {
    if (!intro) return;
    const id = window.setTimeout(() => setIntro(false), 1000);
    return () => window.clearTimeout(id);
  }, [intro]);
  const winnerColor =
    view.result && view.result.winner !== null
      ? view.result.winner === seat
        ? myColor
        : oppColorOf(myColor)
      : null;
  const loserColor = winnerColor ? oppColorOf(winnerColor) : null;
  const isDraw = !!view.result && view.result.winner === null;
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
  /** peças inimigas na mira: as que a próxima captura pode levar */
  const targets = useMemo(() => {
    if (!mustCapture) return new Set<string>();
    const pool = partial.length ? cands : legal;
    const k = Math.max(0, partial.length - 1);
    return new Set(pool.map((m) => m.captures[k]).filter((x): x is string => !!x));
  }, [mustCapture, partial, cands, legal]);
  const last = view.history[view.history.length - 1];
  const tl = useMemo(() => (last ? moveTimeline(last.path, last.captures) : null), [last]);
  // lance novo neste render? (prevLen só é atualizado no layout effect)
  const fresh = !!last && view.history.length === prevLen.current + 1 && !reducedMotion();
  const fx = !!last && (fresh || fxLen === view.history.length);

  useEffect(() => setPartial([]), [view.board]);
  useEffect(() => {
    setEndOpen(true);
    if (!view.result) return;
    // carimbo rápido; depois o painel de resultado da partida assume e o tombo fica à vista
    const id = window.setTimeout(() => setEndOpen(false), 1700);
    return () => window.clearTimeout(id);
  }, [view.result?.reason]);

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

  /** quadros do salto: agacha, voa em arco (mais alto quando captura), amassa no pouso e assenta */
  const pathFrames = (path: string[], cap: boolean): Keyframe[] => {
    const T = tl!.total;
    const end = toDisplay(path[path.length - 1]!);
    const pos = (sq: string) => {
      const d = toDisplay(sq);
      return { x: (d.c - end.c) * 100, y: (d.r - end.r) * 100 };
    };
    const tf = (x: number, y: number, sx: number, sy = sx) =>
      `translate(${x.toFixed(1)}%, ${y.toFixed(1)}%) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    const p0 = pos(path[0]!);
    const f: Keyframe[] = [
      { transform: tf(p0.x, p0.y, 1), offset: 0 },
      { transform: tf(p0.x, p0.y, 1.1, 0.88), offset: CROUCH / T },
    ];
    for (let i = 1; i < path.length; i++) {
      const a = pos(path[i - 1]!);
      const b = pos(path[i]!);
      const d = diagDist(path[i - 1]!, path[i]!);
      const start = tl!.segStart[i - 1]!;
      const dur = tl!.segDur[i - 1]!;
      // pausa de 40ms entre saltos: a peça assenta e toma impulso de novo
      if (i > 1) f.push({ transform: tf(a.x, a.y, 0.96, 1.05), offset: start / T });
      const h = cap ? 40 + 2 * d : 6 + 4 * d;
      const grow = cap ? 0.2 : 0.05 + 0.015 * d;
      const S = 8;
      for (let s = 1; s <= S; s++) {
        const u = s / S;
        // salto: horizontal constante e parábola na vertical; deslize: ease-in-out como no chessground
        const ue = cap ? u : easeInOut(u);
        const arc = 4 * u * (1 - u);
        const x = a.x + (b.x - a.x) * ue;
        const y = a.y + (b.y - a.y) * ue - h * arc;
        const offset = (start + dur * u) / T;
        if (s === S) f.push({ transform: tf(x, y, 1.16, 0.84), offset });
        else {
          const g = 1 + grow * arc;
          const up = u < 0.5;
          f.push({ transform: tf(x, y, g * (up ? 0.95 : 1.02), g * (up ? 1.06 : 0.98)), offset });
        }
      }
      if (cap && i < path.length - 1)
        f.push({ transform: tf(b.x, b.y, 1.04, 0.97), offset: (start + dur + HOP_PAUSE * 0.6) / T });
    }
    f.push({ transform: tf(0, 0, 0.95, 1.05), offset: (tl!.landAt + LAND * 0.5) / T });
    f.push({ transform: tf(0, 0, 1.02, 0.99), offset: (tl!.landAt + LAND * 0.78) / T });
    f.push({ transform: tf(0, 0, 1), offset: 1 });
    return f;
  };

  // anima o lance: salto, capturadas voando ao cemitério, tremida no combo, rastro da dama
  useLayoutEffect(() => {
    const len = view.history.length;
    const grew = len === prevLen.current + 1;
    prevLen.current = len;
    if (!grew || !last || !tl || reducedMotion()) return;
    setFxLen(len);
    const board = boardRef.current;
    const to = last.path[last.path.length - 1]!;
    const el = board?.querySelector<HTMLElement>(`[data-piece="${to}"]`);
    if (!board || !el || typeof el.animate !== "function") return;
    const cap = last.captures.length > 0;

    if (skipAnim.current && last.path.length === 2) {
      // soltou arrastando: só o "ploft" do pouso
      el.querySelector<SVGElement>(".cwd-svg")?.animate(
        [
          { transform: "translateY(-8%) scale(1.16)" },
          { transform: "scale(1.22, .78)", offset: 0.35 },
          { transform: "scale(.94, 1.08)", offset: 0.7 },
          { transform: "none" },
        ],
        { duration: 180, easing: "ease-out" },
      );
    } else {
      const frames = pathFrames(last.path, cap);
      el.animate(frames, { duration: tl.total, easing: "linear" });
      if (last.king) {
        // dama voando: rastro de ecos limão atrás dela
        board.querySelectorAll<HTMLElement>(`[data-trail]`).forEach((tr, i) => {
          const op = 0.55 - i * 0.11;
          tr.animate(frames, { duration: tl.total, delay: (i + 1) * 38, fill: "both" });
          tr.animate([{ opacity: op }, { opacity: op, offset: 0.78 }, { opacity: 0 }], {
            duration: tl.total,
            delay: (i + 1) * 38,
            fill: "both",
          });
        });
      }
    }
    skipAnim.current = false;

    if (cap) {
      // capturadas: levam o golpe, ficam como fantasma a 30% até o fim do lance e saem juntas (140ms)
      const T = tl.landAt + VANISH;
      board.querySelectorAll<HTMLElement>("[data-victim]").forEach((v) => {
        const k = Number(v.dataset["victim"]);
        const hit = Math.min(tl.impacts[k] ?? 0, tl.landAt);
        const o3 = Math.min(hit + 90, tl.landAt);
        const o2 = Math.min(hit + 35, o3);
        v.animate(
          [
            { transform: "none", opacity: 1, offset: 0 },
            { transform: "none", opacity: 1, offset: hit / T },
            { transform: "scale(1.14, .84)", opacity: 0.85, offset: o2 / T },
            { transform: "scale(.94)", opacity: 0.3, offset: o3 / T },
            { transform: "scale(.94)", opacity: 0.3, offset: tl.landAt / T },
            { transform: "scale(.5)", opacity: 0, offset: 1 },
          ],
          { duration: T, easing: "linear", fill: "both" },
        );
      });
      // combo: o tabuleiro treme um pouco mais a cada peça a mais (máx. 6px)
      tl.impacts.forEach((at, k) => {
        if (k === 0) return;
        const a = Math.min(6, 2 + k * 1.3);
        board.animate(
          [
            { transform: "none" },
            { transform: `translate(${a}px, ${-a * 0.6}px) rotate(${a * 0.1}deg)` },
            { transform: `translate(${-a}px, ${a * 0.4}px) rotate(${-a * 0.1}deg)` },
            { transform: `translate(${a * 0.4}px, 0)` },
            { transform: "none" },
          ],
          { duration: 180, delay: at },
        );
      });
      navigator.vibrate?.(last.captures.flatMap((_, k) => (k ? [40, 20 + k * 8] : [20])));
    }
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
    if (pieceAt.get(sq)?.color === myColor && legal.length > 0) {
      // peça minha que não pode jogar agora: "nega com a cabeça" (3px, 160ms) e repete o aviso
      boardRef.current
        ?.querySelector<HTMLElement>(`[data-piece="${sq}"] .cwd-fx`)
        ?.animate?.(
          [
            { transform: "none" },
            { transform: "translateX(-3px)" },
            { transform: "translateX(3px)" },
            { transform: "translateX(-2px)" },
            { transform: "none" },
          ],
          { duration: 160, easing: "ease-out" },
        );
      if (mustCapture) setNope((n) => n + 1);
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
  const oppColor = oppColorOf(myColor);
  const pendingCaptures = cands[0] ? cands[0].captures.slice(0, partial.length - 1) : [];
  const lastVictim = last ? (last.seat === 0 ? "b" : "w") : null;
  const arrivals = (victim: "w" | "b") =>
    fresh && tl && lastVictim === victim
      ? tl.impacts.map((_, k) => tl.landAt + VANISH + Math.min(k, 6) * 40)
      : [];
  const lastTo = last?.path[last.path.length - 1];
  const dest = lastTo ? toDisplay(lastTo) : null;
  const sel = partial[partial.length - 1];
  /** caminhos de captura da peça escolhida, desenhados antes de jogar (sem repetir o mesmo trecho) */
  const capPaths = mustCapture && partial.length ? cands.map((m) => m.path) : [];
  const capSegs = new Map<string, { a: string; b: string; done: boolean }>();
  const capStops = new Map<string, boolean>();
  capPaths.forEach((path) =>
    path.forEach((sq, i) => {
      if (i === 0) return;
      const done = i < partial.length;
      capSegs.set(`${path[i - 1]}-${sq}`, { a: path[i - 1]!, b: sq, done });
      if (!done) capStops.set(sq, capStops.get(sq) || i === path.length - 1);
    }),
  );
  const ctr = (sq: string) => {
    const d = toDisplay(sq);
    return { x: d.c * 100 + 50, y: d.r * 100 + 50 };
  };

  return (
    <div ref={rootRef} className="cwd-root">
      <style>{DAMAS_CSS}</style>
      {/* em cima: o que o adversário já tirou de mim */}
      <Cemetery victim={myColor} n={capturedOf(myColor)} arrive={arrivals(myColor)} side="top" />
      <div
        ref={boardRef}
        className={["cwd-board", intro ? "cwd-board-intro" : ""].join(" ")}
        role="grid"
        aria-label={t("damas.board")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div className="cwd-squares">
          {Array.from({ length: 64 }, (_, i) => {
            const c = i % 8;
            const r = Math.floor(i / 8);
            const sq = fromDisplay(c, r);
            const dark = (FILES.indexOf(sq[0] as string) + Number(sq[1]) - 1) % 2 === 0;
            const inLast = last?.path.includes(sq);
            const must = mustCapture && movable.has(sq) && partial.length === 0;
            const cls = [
              "cwd-sq",
              dark ? "cwd-dark" : "cwd-light",
              inLast ? "cwd-last" : "",
              inLast && sq === lastTo ? "cwd-last-to" : "",
              partial.includes(sq) ? "cwd-sel" : "",
              must ? "cwd-must" : "",
            ].join(" ");
            return (
              <button
                key={sq}
                type="button"
                data-sq={sq}
                className={cls}
                style={{
                  left: `${c * 12.5}%`,
                  top: `${r * 12.5}%`,
                  ...(intro ? { ["--d" as string]: `${(c + r) * 18}ms` } : {}),
                }}
                tabIndex={focusSq === sq ? 0 : -1}
                aria-label={label(sq)}
                aria-pressed={partial.includes(sq)}
                disabled={!dark}
                onKeyDown={(e) => onKeyDown(e, sq)}
                onFocus={() => setFocusSq(sq)}
              >
                {c === 0 && <span className="cwd-rank">{sq[1]}</span>}
                {r === 7 && <span className="cwd-file">{sq[0]}</span>}
                {must && <span className="cwd-ring" aria-hidden="true" />}
                {sel === sq && (
                  <span key={partial.join()} className="cwd-ripple" aria-hidden="true" />
                )}
                {nextSquares.has(sq) && (
                  <span
                    className={mustCapture ? "cwd-dot cwd-dot-cap" : "cwd-dot"}
                    style={{ animationDelay: `${waveDelay(sel, sq)}ms` }}
                  />
                )}
                {targets.has(sq) && !pendingCaptures.includes(sq) && (
                  <span className="cwd-target" aria-hidden="true">
                    <i />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* rastro da dama (fica invisível fora da animação) */}
        {fx &&
          last?.king &&
          dest &&
          Array.from({ length: TRAIL }, (_, i) => (
            <div
              key={`trail-${view.history.length}-${i}`}
              data-trail={i}
              className="cwd-trail"
              style={{
                left: `${dest.c * 12.5}%`,
                top: `${dest.r * 12.5}%`,
                ["--ts" as string]: `${0.92 - i * 0.13}`,
              }}
              aria-hidden="true"
            >
              <i />
            </div>
          ))}

        {pieces.map((p) => {
          const { c, r } = toDisplay(p.square);
          const key = lastTo === p.square ? `${p.square}:${view.history.length}` : p.square;
          const crowned = fx && !!last?.promoted && lastTo === p.square;
          return (
            <div
              key={key}
              data-piece={p.square}
              className={[
                "cwd-piece",
                drag?.moved && drag.from === p.square ? "cwd-ghost" : "",
                partial[0] === p.square && !drag?.moved ? "cwd-lifted" : "",
                pendingCaptures.includes(p.square) ? "cwd-pending" : "",
                mustCapture && partial.length === 0 && movable.has(p.square) ? "cwd-mustp" : "",
                crowned ? "cwd-crowned" : "",
                intro ? "cwd-intro" : "",
                loserColor === p.color ? "cwd-topple" : "",
                winnerColor === p.color ? "cwd-cheer" : "",
                isDraw ? "cwd-shrug" : "",
              ].join(" ")}
              style={{
                left: `${c * 12.5}%`,
                top: `${r * 12.5}%`,
                ["--d" as string]: intro
                  ? `${r * 50 + c * 12}ms`
                  : `${((c * 3 + r * 5) % 9) * 70}ms`,
                ["--rot" as string]: (c + r) % 4 < 2 ? "-1" : "1",
                ...(crowned && tl
                  ? { ["--delay" as string]: `${tl.landAt}ms`, ["--crown" as string]: `${CROWN_AT}ms` }
                  : {}),
              }}
            >
              <span className="cwd-shadow" />
              <span className="cwd-fx">
                <Disc color={p.color} king={p.king} shadow={false} />
              </span>
            </div>
          );
        })}

        {/* caminho da captura: trecho feito em linha cheia, o que falta tracejado, pousos marcados */}
        {capSegs.size > 0 && (
          <svg
            key={`path-${partial[0]}`}
            className="cwd-path"
            viewBox="0 0 800 800"
            aria-hidden="true"
            focusable="false"
          >
            {[...capSegs.values()].map(({ a, b, done }) => {
              const p = ctr(a);
              const q = ctr(b);
              return (
                <g key={`${a}-${b}`} className={done ? "cwd-path-done" : "cwd-path-next"}>
                  <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="cwd-path-under" />
                  <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="cwd-path-line" />
                </g>
              );
            })}
            {[...capStops.entries()].map(([sq, end]) => {
              const p = ctr(sq);
              return end ? (
                <g key={sq} className="cwd-path-end" style={{ transformOrigin: `${p.x}px ${p.y}px` }}>
                  <circle cx={p.x} cy={p.y} r="30" className="cwd-path-under" />
                  <circle cx={p.x} cy={p.y} r="30" className="cwd-path-line cwd-path-ring" />
                </g>
              ) : (
                <circle key={sq} cx={p.x} cy={p.y} r="11" className="cwd-path-stop" />
              );
            })}
          </svg>
        )}

        {/* capturadas no último lance: atingidas no ritmo do salto, fantasma a 30% e saem juntas no fim */}
        {last?.captures.map((sq, k) => {
          const d = toDisplay(sq);
          const victim = last.seat === 0 ? "b" : "w";
          const at = tl?.impacts[k] ?? 0;
          return (
            <div key={`cap-${view.history.length}-${sq}`} className="cwd-capslot">
              <div
                data-victim={k}
                className="cwd-victim"
                style={{ left: `${d.c * 12.5}%`, top: `${d.r * 12.5}%` }}
                aria-hidden="true"
              >
                <Disc color={victim} king={false} />
              </div>
              {fx && (
                <div
                  className="cwd-hit"
                  style={{
                    left: `${d.c * 12.5}%`,
                    top: `${d.r * 12.5}%`,
                    ["--delay" as string]: `${at}ms`,
                  }}
                  aria-hidden="true"
                >
                  <span className="cwd-burst" />
                  {Array.from({ length: 8 }, (_, j) => (
                    <i key={j} style={{ ["--a" as string]: `${j * 45 + 22}deg` }} />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* COMBO x2 / x3!: um letreiro por captura a mais, cada um maior que o anterior */}
        {fx &&
          tl &&
          last &&
          last.captures.length > 1 &&
          last.captures.map((_, k) => {
            if (k === 0) return null;
            const isLast = k === last.captures.length - 1;
            const at = tl.impacts[k]!;
            const dur = isLast ? 900 : (tl.impacts[k + 1] ?? at + 300) - at + 40;
            return (
              <div
                key={`combo-${view.history.length}-${k}`}
                className="cwd-combo"
                style={{ ["--s" as string]: `${Math.min(1.45, 1 + (k - 1) * 0.15)}` }}
                aria-hidden="true"
              >
                <span
                  className={isLast ? "cwd-combo-in cwd-combo-last" : "cwd-combo-in"}
                  style={{ animationDelay: `${at}ms`, animationDuration: `${dur}ms` }}
                >
                  {t("damas.combo")} <b>x{k + 1}!</b>
                </span>
              </div>
            );
          })}

        {/* coroação: no meio do giro, brilho limão de 300ms, faíscas e o selo DAMA! */}
        {fx && last?.promoted && dest && tl && (
          <div
            key={`spark-${view.history.length}`}
            className="cwd-sparks"
            style={{
              left: `${dest.c * 12.5}%`,
              top: `${dest.r * 12.5}%`,
              ["--delay" as string]: `${tl.landAt}ms`,
              ["--crown" as string]: `${CROWN_AT}ms`,
            }}
            aria-hidden="true"
          >
            <span className="cwd-shockring" />
            <span className="cwd-shine" />
            {Array.from({ length: 12 }, (_, k) => (
              <i
                key={k}
                style={{
                  ["--a" as string]: `${k * 30}deg`,
                  ["--r" as string]: `${k % 2 ? 300 : 460}%`,
                }}
              />
            ))}
            <b className="cwd-kingtag">{t("damas.crowned")}</b>
          </div>
        )}

        {drag?.moved && pieceAt.get(drag.from) && (
          <div
            className="cwd-drag"
            style={{ transform: `translate(${drag.x}px, ${drag.y}px) translate(-50%, -62%)` }}
          >
            <span className="cwd-drag-shadow" />
            <span className="cwd-drag-body">
              <Disc
                color={pieceAt.get(drag.from)!.color}
                king={pieceAt.get(drag.from)!.king}
                shadow={false}
              />
            </span>
          </div>
        )}

        {view.result && endOpen && (
          <EndOverlay view={view} seat={seat} onClose={() => setEndOpen(false)} />
        )}
      </div>
      {/* embaixo: o que eu já tirei do adversário */}
      <Cemetery
        victim={oppColor}
        n={capturedOf(oppColor)}
        arrive={arrivals(oppColor)}
        side="bottom"
      />
      {canAct && mustCapture && (
        <p
          key={partial.length > 1 ? "cont" : `must-${nope}`}
          className={nope && partial.length <= 1 ? "cwd-hint cwd-hint-nope" : "cwd-hint"}
          role="status"
        >
          {partial.length > 1 ? t("damas.continueCapture") : t("damas.mustCapture")}
        </p>
      )}
    </div>
  );
}

/** Cemitério: as peças de `victim` que já saíram do tabuleiro, com contador que salta. */
function Cemetery({
  victim,
  n,
  arrive,
  side,
}: {
  victim: "w" | "b";
  n: number;
  /** atraso (ms) de chegada das últimas peças, quando acabaram de ser capturadas */
  arrive: number[];
  side: "top" | "bottom";
}) {
  const { t } = useTranslation();
  const firstNew = n - arrive.length;
  return (
    <div className={`cwd-cem cwd-cem-${side}`} aria-label={t("damas.captured", { n })}>
      <span className="cwd-cem-slots">
        {Array.from({ length: n }, (_, i) => (
          <Chip
            key={i}
            victim={victim}
            idx={i}
            delay={i >= firstNew ? (arrive[i - firstNew] ?? 0) : 0}
          />
        ))}
      </span>
      {n > 0 && (
        <b
          key={n}
          className="cwd-cem-count"
          style={{ animationDelay: `${arrive.length ? arrive[arrive.length - 1]! + 40 : 0}ms` }}
        >
          ×{n}
        </b>
      )}
    </div>
  );
}

function Chip({ victim, idx, delay }: { victim: "w" | "b"; idx: number; delay: number }) {
  // o atraso vale só na montagem: re-renders não reiniciam a chegada
  const [d] = useState(delay);
  return (
    <span
      data-chip={`${victim}-${idx}`}
      className={d ? "cwd-chip cwd-chip-new" : "cwd-chip"}
      style={{ ["--i" as string]: idx, ...(d ? { animationDelay: `${d}ms` } : {}) }}
    >
      <Disc color={victim} king={false} />
    </span>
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
          {Array.from({ length: 22 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 37) % 100}%`,
                animationDelay: `${(i % 7) * 60}ms`,
                ["--sway" as string]: `${((i * 53) % 60) - 30}px`,
              }}
            />
          ))}
        </div>
      )}
      <div className="cwd-end-card">
        <p className="cwd-end-reason">
          {t(`damas.reason.${res.reason}`, { defaultValue: res.reason })}
        </p>
        <h3 className="cwd-end-title">
          {t(`damas.result.${outcome}`)
            .split("")
            .map((ch, i) => (
              <span key={i} style={{ animationDelay: `${180 + i * 45}ms` }}>
                {ch}
              </span>
            ))}
        </h3>
        <dl className="cwd-end-stats">
          {stats.map((s, i) => (
            <div key={s.k} style={{ animationDelay: `${380 + i * 90}ms` }}>
              <dt>{t(`damas.stats.${s.k}`)}</dt>
              <dd>{s.v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="cwd-btn" onClick={onClose}>
          {t("damas.showBoard")}
        </button>
      </div>
    </div>
  );
}

/** Atraso da "onda" de casas possíveis, a partir da peça escolhida. */
function waveDelay(from: string | undefined, to: string) {
  if (!from) return 0;
  const d = Math.max(
    Math.abs(from.charCodeAt(0) - to.charCodeAt(0)),
    Math.abs(Number(from[1]) - Number(to[1])),
  );
  return 30 + (d - 1) * 40;
}
