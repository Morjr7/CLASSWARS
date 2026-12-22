// Tabuleiro de damas do ClassWars: clicar/arrastar, captura múltipla passo a passo (ou direto no destino).
// Animações: peça sobe com "squash" elástico, casas possíveis em onda, salto em arco sobre a capturada,
// capturada voando girando até o cemitério (com contador), letreiro COMBO x2/x3!, captura obrigatória
// pulsando, coroação com faíscas e coroa caindo, dama com rastro e fim de jogo com o perdedor tombando.
// Só transform/opacity; prefers-reduced-motion desliga tudo.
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
/** agachada antes de pular, assentamento depois de pousar, voo até o cemitério */
const CROUCH = 70;
const LAND = 190;
const FLY = 780;
const TRAIL = 4;
const reducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const diagDist = (a: string, b: string) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0));

/** Linha do tempo de um lance: início/duração de cada trecho e instante em que cada capturada é atingida. */
export function moveTimeline(path: string[], captures: string[]) {
  const cap = captures.length > 0;
  const segStart: number[] = [];
  const segDur: number[] = [];
  let t = CROUCH;
  for (let i = 1; i < path.length; i++) {
    const d = diagDist(path[i - 1]!, path[i]!);
    const dur = Math.min(560, cap ? 250 + 35 * d : 140 + 50 * d);
    segStart.push(t);
    segDur.push(dur);
    t += dur;
  }
  const impacts = captures.map((c, k) => {
    const a = path[k]!;
    const b = path[k + 1] ?? a;
    const f = diagDist(a, b) ? diagDist(a, c) / diagDist(a, b) : 0.5;
    return Math.round((segStart[k] ?? CROUCH) + (segDur[k] ?? 0) * f);
  });
  return { segStart, segDur, impacts, landAt: t, total: t + LAND };
}

export function Disc({
  color,
  king,
  shadow = true,
}: {
  color: "w" | "b";
  king: boolean;
  shadow?: boolean;
}) {
  // pedra com relevo: aro externo, canaletas concêntricas e sombra sólida curta (sem gradiente)
  const fill = color === "w" ? "#f6f5ee" : "#191919";
  const rim = color === "w" ? "#d9d7cc" : "#2c2c2c";
  const ink = "#0b0b0b";
  const groove = color === "w" ? "#0b0b0b" : "#ecece5";
  return (
    <svg viewBox="0 0 100 100" className="cwd-svg" aria-hidden="true" focusable="false">
      {shadow && <ellipse cx="52" cy="57" rx="41" ry="39" fill="#000" opacity={0.3} />}
      <circle cx="50" cy="53" r="40" fill={rim} stroke={ink} strokeWidth="5" />
      {king && <circle cx="50" cy="58" r="40" fill={rim} stroke={ink} strokeWidth="5" />}
      <g transform={king ? "translate(0 -5)" : undefined}>
        <circle cx="50" cy="47" r="40" fill={fill} stroke={ink} strokeWidth="5" />
        <circle
          cx="50"
          cy="47"
          r="31"
          fill="none"
          stroke={groove}
          strokeWidth="2.5"
          opacity={0.45}
        />
        <circle cx="50" cy="47" r="23" fill="none" stroke={groove} strokeWidth="2" opacity={0.3} />
        <circle
          cx="50"
          cy="47"
          r="15"
          fill="none"
          stroke={groove}
          strokeWidth="1.6"
          opacity={0.22}
        />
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

  const over = !!view.result;
  const [intro, setIntro] = useState(() => view.history.length === 0 && !view.result);
  useEffect(() => {
    if (!intro) return;
    const id = window.setTimeout(() => setIntro(false), 1600);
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
      { transform: tf(p0.x, p0.y, 1.14, 0.84), offset: CROUCH / T },
    ];
    for (let i = 1; i < path.length; i++) {
      const a = pos(path[i - 1]!);
      const b = pos(path[i]!);
      const d = diagDist(path[i - 1]!, path[i]!);
      const h = cap ? 72 : 10 + 5 * d;
      const grow = cap ? 0.34 : 0.07 + 0.02 * d;
      const S = 8;
      for (let s = 1; s <= S; s++) {
        const u = s / S;
        const arc = 4 * u * (1 - u);
        const x = a.x + (b.x - a.x) * u;
        const y = a.y + (b.y - a.y) * u - h * arc;
        const offset = (tl!.segStart[i - 1]! + tl!.segDur[i - 1]! * u) / T;
        if (s === S) f.push({ transform: tf(x, y, 1.2, 0.8), offset });
        else {
          const g = 1 + grow * arc;
          const up = u < 0.5;
          f.push({ transform: tf(x, y, g * (up ? 0.93 : 1.02), g * (up ? 1.08 : 0.98)), offset });
        }
      }
    }
    f.push({ transform: tf(0, 0, 0.93, 1.08), offset: (tl!.landAt + LAND * 0.45) / T });
    f.push({ transform: tf(0, 0, 1.03, 0.98), offset: (tl!.landAt + LAND * 0.75) / T });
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
        { duration: 320, easing: "ease-out" },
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
      const victim = last.seat === 0 ? "b" : "w";
      const n = 12 - pieces.filter((p) => p.color === victim).length;
      const root = rootRef.current;
      board.querySelectorAll<HTMLElement>("[data-victim]").forEach((v) => {
        const k = Number(v.dataset["victim"]);
        const chip = root?.querySelector<HTMLElement>(
          `[data-chip="${victim}-${n - last.captures.length + k}"]`,
        );
        const vr = v.getBoundingClientRect();
        const cr = chip?.getBoundingClientRect();
        const dx = cr ? cr.left + cr.width / 2 - (vr.left + vr.width / 2) : vr.width * 2;
        const dy = cr ? cr.top + cr.height / 2 - (vr.top + vr.height / 2) : -vr.height * 3;
        const sc = chip && v.offsetWidth ? chip.offsetWidth / (v.offsetWidth * 0.86) : 0.35;
        const spin = dx < 0 ? -1 : 1;
        v.animate(
          [
            { transform: "none", opacity: 1, offset: 0 },
            { transform: "scale(1.3, .75)", opacity: 1, offset: 0.1 },
            {
              transform: `translate(${dx * 0.3}px, ${dy * 0.3 - vr.height * 1.6}px) rotate(${spin * 320}deg) scale(1.08)`,
              offset: 0.48,
            },
            {
              transform: `translate(${dx}px, ${dy}px) rotate(${spin * 760}deg) scale(${sc})`,
              opacity: 1,
              offset: 0.94,
            },
            {
              transform: `translate(${dx}px, ${dy}px) rotate(${spin * 760}deg) scale(${sc})`,
              opacity: 0,
              offset: 1,
            },
          ],
          {
            duration: FLY,
            delay: tl.impacts[k] ?? 0,
            easing: "cubic-bezier(.45,.05,.35,1)",
            fill: "both",
          },
        );
      });
      // combo: o tabuleiro treme mais a cada peça a mais
      tl.impacts.forEach((at, k) => {
        if (k === 0) return;
        const a = 2 + k * 1.6;
        board.animate(
          [
            { transform: "none" },
            { transform: `translate(${a}px, ${-a * 0.6}px) rotate(${a * 0.12}deg)` },
            { transform: `translate(${-a}px, ${a * 0.4}px) rotate(${-a * 0.12}deg)` },
            { transform: `translate(${a * 0.5}px, 0)` },
            { transform: "none" },
          ],
          { duration: 260, delay: at },
        );
      });
      navigator.vibrate?.(last.captures.flatMap((_, k) => (k ? [60, 25 + k * 10] : [25])));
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
    fresh && tl && lastVictim === victim ? tl.impacts.map((at) => Math.round(at + FLY * 0.94)) : [];
  const lastTo = last?.path[last.path.length - 1];
  const dest = lastTo ? toDisplay(lastTo) : null;
  const sel = partial[partial.length - 1];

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
                  ...(intro ? { ["--d" as string]: `${(c + r) * 28}ms` } : {}),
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
                {pendingCaptures.includes(sq) && <span className="cwd-x" />}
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
                  ? `${r * 80 + c * 20}ms`
                  : `${((c * 3 + r * 5) % 9) * 70}ms`,
                ["--rot" as string]: (c + r) % 4 < 2 ? "-1" : "1",
                ...(crowned && tl ? { ["--delay" as string]: `${tl.landAt}ms` } : {}),
              }}
            >
              <span className="cwd-shadow" />
              <span className="cwd-fx">
                <Disc color={p.color} king={p.king} shadow={false} />
              </span>
            </div>
          );
        })}

        {/* capturadas no último lance: são atingidas no ritmo do salto e voam girando ao cemitério */}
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
            const dur = isLast ? 1250 : (tl.impacts[k + 1] ?? at + 300) - at + 40;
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

        {/* coroação: faíscas limão, onda de choque e o selo DAMA! */}
        {fx && last?.promoted && dest && tl && (
          <div
            key={`spark-${view.history.length}`}
            className="cwd-sparks"
            style={{
              left: `${dest.c * 12.5}%`,
              top: `${dest.r * 12.5}%`,
              ["--delay" as string]: `${tl.landAt}ms`,
            }}
            aria-hidden="true"
          >
            <span className="cwd-shockring" />
            {Array.from({ length: 16 }, (_, k) => (
              <i
                key={k}
                style={{
                  ["--a" as string]: `${k * 22.5}deg`,
                  ["--r" as string]: `${k % 2 ? 320 : 520}%`,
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
        <p key={partial.length > 1 ? "cont" : "must"} className="cwd-hint" role="status">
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
  return 60 + (d - 1) * 70;
}
