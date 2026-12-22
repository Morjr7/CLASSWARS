// Mesa do dominó: cobrinha na mesa, mão embaixo (tocar ou arrastar), mão do adversário virada,
// monte, placar, avisos de "passou"/"comprou" e resumo de cada mão.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { buzz, ease } from "@/lib/motion";
import { useTranslation } from "react-i18next";
import type { BoardProps, Seat } from "../types";
import type { DominoMove, DominoView, HandSummary, Side, Tile } from "./engine";
import { tileKey } from "./engine";
import { layoutLine } from "./layout";
import type { Ghost } from "./layout";
import { TileSvg } from "./Tile";
import { DominoShuffle } from "./Shuffle";

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
let noticeSeq = 0;

const TIPS_KEY = "cw.domino.tips";
const SPRING_POP = { type: "spring", stiffness: 420, damping: 14 } as const;
function readTips() {
  try {
    return typeof localStorage === "undefined" || localStorage.getItem(TIPS_KEY) !== "0";
  } catch {
    return true;
  }
}

/** Tremor curto da mesa com decaimento (Web Animations, só transform). */
function jolt(el: HTMLElement | null, amp: number, ms: number) {
  if (!el || typeof el.animate !== "function") return;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    return;
  const k = [1, -0.8, 0.55, -0.3, 0.12, 0];
  el.animate(
    k.map((f, i) => ({
      transform: `translate(${(amp * f).toFixed(2)}px, ${(amp * 0.35 * (i % 2 ? 1 : -1) * Math.abs(f)).toFixed(2)}px)`,
    })),
    { duration: ms, easing: "ease-out" },
  );
}

/** "Não" com a cabeça: pedra que não encaixa (C7). */
function nope(el: HTMLElement | null) {
  if (!el || typeof el.animate !== "function") return;
  if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    return;
  el.animate(
    [0, -5, 5, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 320, easing: "cubic-bezier(.36,.07,.19,.97)" },
  );
}

type FlySource = { x: number; y: number; h: number };

/**
 * Pedra entrando na mesa: voa 300ms (ease-out) da origem até a ponta girando para a orientação
 * final, segura 70ms achatada (hit-stop do "clack") e assenta. A do robô vem virada e vira no ar.
 */
function FlyIn({
  fresh,
  faceDown,
  rot0,
  reduced,
  source,
  onLand,
  children,
}: {
  fresh: boolean;
  faceDown: boolean;
  rot0: number;
  reduced: boolean;
  source: () => FlySource | null;
  onLand: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const flipRef = useRef<HTMLSpanElement | null>(null);
  const backRef = useRef<HTMLSpanElement | null>(null);
  // só na montagem: a pedra nasce no lugar final e é "puxada" de volta até a origem
  useLayoutEffect(() => {
    const el = ref.current;
    if (!fresh || reduced || !el) return;
    const src = source();
    if (!src) return;
    const r = el.getBoundingClientRect();
    const dx = src.x - (r.left + r.width / 2);
    const dy = src.y - (r.top + r.height / 2);
    const s0 = Math.max(0.6, Math.min(1.8, src.h / Math.max(r.width, r.height, 1)));
    const ctl = animate(
      el,
      { x: [dx, 0, 0, 0], y: [dy, 0, 0, 0], rotate: [rot0, 0, 0, 0], scale: [s0, 1.07, 1.07, 1] },
      { duration: 0.5, times: [0, 0.6, 0.74, 1], ease: [ease.out, "linear", ease.back] },
    );
    const flips: Array<{ stop: () => void }> = [];
    if (faceDown && flipRef.current && backRef.current) {
      flips.push(
        animate(flipRef.current, { scaleX: [1, 0, 1] }, { duration: 0.3, times: [0, 0.5, 1] }),
        animate(backRef.current, { opacity: [1, 1, 0, 0] }, { duration: 0.3, times: [0, 0.5, 0.51, 1] }),
      );
    }
    const tm = window.setTimeout(onLand, 300);
    return () => {
      ctl.stop();
      flips.forEach((f) => f.stop());
      window.clearTimeout(tm);
      el.style.transform = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span ref={ref} className="dm-fly">
      <span ref={flipRef} style={{ display: "block", width: "100%", height: "100%", position: "relative" }}>
        {children}
        {fresh && faceDown && !reduced && (
          <span ref={backRef} className="dm-flip" style={{ opacity: 0 }}>
            <TileSvg first={0} second={0} orient="h" faceDown />
          </span>
        )}
      </span>
    </span>
  );
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(340);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth || 340);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 340));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

interface Notice {
  id: number;
  seat: Seat;
  kind: "pass" | "draw";
  count: number;
}

const CSS = `
.dm-root{--u:24px;position:relative;overflow-x:clip;display:flex;flex-direction:column;gap:12px;width:100%;max-width:960px;margin:0 auto;user-select:none;-webkit-user-select:none}
.dm-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--border-strong);border-radius:var(--r-md);background:var(--surface-1);padding:8px 10px}
.dm-score{display:flex;align-items:center;gap:10px;font-family:"JetBrains Mono",monospace;font-variant-numeric:tabular-nums;font-weight:700;font-size:22px;line-height:1}
.dm-score small{font-family:"Archivo",sans-serif;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--text-3);display:block;margin-bottom:3px;font-weight:700}
.dm-meta{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--text-3);font-weight:700;text-align:right;line-height:1.5}
.dm-progress{height:4px;background:var(--surface-3);border-radius:2px;overflow:hidden;margin-top:4px;width:64px}
.dm-progress i{display:block;height:100%;background:var(--lime)}
.dm-opp{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;position:relative}
.dm-backs{display:flex;gap:3px;align-items:center}
.dm-back{width:13px;height:26px}
.dm-backs{gap:2px}
@media (max-width:400px){.dm-bone-word{display:none}}
.dm-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--border-strong);color:var(--text-2);white-space:nowrap}
.dm-pill.on{background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.dm-pill .dot{width:7px;height:7px;border-radius:50%;background:currentColor}
.dm-table{position:relative;border:2px solid #000;border-radius:var(--r-lg);background-color:#101010;background-image:radial-gradient(circle,rgb(255 255 255 / .045) 1px,transparent 1.6px);background-size:16px 16px;box-shadow:inset 0 0 0 1px #2a2a2a,0 4px 0 #000;padding:14px 0;overflow:hidden;min-height:180px}
.dm-table::before{content:"";position:absolute;inset:7px;border:1px dashed #2c2c2c;border-radius:calc(var(--r-lg) - 5px);pointer-events:none}
.dm-table::after{content:"";position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border:1px solid #1f1f1f;border-radius:50%;pointer-events:none}
:root[data-theme="light"] .dm-table{background-color:#1a1a1a}
.dm-field{position:relative;margin:0 auto}
.dm-tile{position:absolute;z-index:1}
.dm-tile>.dm-fly{display:block;width:100%;height:100%;filter:drop-shadow(0 3px 0 #000);will-change:transform}
.dm-flip{position:absolute;inset:0;pointer-events:none}
.dm-ghost{position:absolute;z-index:3;border:2px dashed var(--lime);border-radius:6px;background:color-mix(in srgb,var(--lime) 10%,transparent);display:flex;align-items:center;justify-content:center;color:var(--lime-text);font-weight:900;font-size:11px;padding:0}
.dm-ghost:focus-visible{outline:2px solid var(--lime);outline-offset:2px}
.dm-last{position:absolute;left:20%;right:20%;bottom:-6px;height:3px;border-radius:2px;background:var(--lime)}
.dm-px{position:absolute;width:7px;height:7px;left:50%;top:40%;pointer-events:none}
.dm-ring{position:absolute;border:2px solid var(--lime);border-radius:8px;pointer-events:none}
.dm-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 24px;color:var(--text-3);font-size:12px;font-weight:600;letter-spacing:.04em}
.dm-bone{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--text-2)}
.dm-bone-stack{position:relative;width:22px;height:34px}
.dm-bone-stack span{position:absolute;inset:0}
.dm-hand{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:10px 4px 4px;min-height:96px;touch-action:none}
.dm-htile{width:40px;height:80px;padding:0;border:0;background:transparent;border-radius:8px;position:relative;touch-action:none;filter:drop-shadow(0 3px 0 #000)}
.dm-htile.ok::after{content:"";position:absolute;inset:-5px;border:3px solid var(--lime);border-radius:11px;pointer-events:none}
.dm-htile.sel::after{inset:-6px;border-width:3px;border-style:solid}
.dm-htile.no{opacity:.4;filter:grayscale(1)}
.dm-htile.ok.quiet::after{display:none}
.dm-hint{text-align:center;font-size:11px;color:var(--text-3);letter-spacing:.04em;min-height:16px}
.dm-stamp{position:absolute;z-index:5;pointer-events:none;font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;text-transform:uppercase;font-size:28px;letter-spacing:-.01em;border:3px solid currentColor;padding:2px 12px;border-radius:6px;background:var(--bg);white-space:nowrap}
.dm-overlay{position:absolute;inset:-6px;z-index:30;display:flex;align-items:flex-start;justify-content:center;background:color-mix(in srgb,var(--bg) 94%,transparent);padding:56px 12px 12px;border-radius:var(--r-lg);overflow:auto}
.dm-card{width:100%;max-width:420px;background:var(--surface-1);border:1px solid var(--border-strong);border-radius:var(--r-lg);padding:18px;display:flex;flex-direction:column;gap:12px;text-align:left}
.dm-card h3{font-size:30px}
.dm-row{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.dm-mini{width:20px;height:40px}
.dm-btn{min-height:44px;border-radius:var(--r-md);border:1px solid var(--lime);background:var(--lime);color:var(--on-lime);font-weight:900;text-transform:uppercase;letter-spacing:.06em;font-size:13px}
.dm-shuffle{position:absolute;inset:-6px;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);border-radius:var(--r-lg);cursor:pointer;overflow:hidden}
.dm-shuffle-c{position:relative;width:0;height:0}
.dm-shuffle-t{position:absolute;left:-12px;top:-24px;width:24px;height:48px;will-change:transform;filter:drop-shadow(0 2px 0 #000)}
.dm-shuffle-skip{position:absolute;bottom:14px;left:0;right:0;text-align:center;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--lime-text,#c8f135)}
.dm-wob{display:block;width:100%;height:100%}
@keyframes dm-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.dm-htile.ok:not(.sel):not(.quiet) .dm-wob{animation:dm-bob 1.4s ease-in-out infinite}
.dm-dust{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--text-3);pointer-events:none}
.dm-btn{transition:transform .08s ease-out}
.dm-glow{position:absolute;inset:-5px;border-radius:9px;border:3px solid var(--lime);pointer-events:none}
.dm-dbl{position:absolute;left:50%;top:-6px;z-index:6;pointer-events:none;font-family:"Archivo",sans-serif;font-weight:900;text-transform:uppercase;font-size:10px;letter-spacing:.06em;white-space:nowrap;padding:1px 6px;border:1.5px solid var(--lime);color:var(--lime-text);border-radius:4px;background:var(--bg)}
.dm-rain{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}
.dm-rain span{position:absolute;top:-90px;width:30px;height:60px;will-change:transform}
.dm-bot{width:30px;height:30px;display:inline-block;color:var(--text)}
.dm-endmark{position:absolute;pointer-events:none;border-radius:6px;border:2px dashed var(--lime);opacity:.0;animation:dm-endp 1.4s ease-in-out infinite}
@keyframes dm-endp{0%,100%{opacity:.15;transform:scale(.92)}50%{opacity:.75;transform:scale(1)}}
.dm-endchip{position:absolute;z-index:2;pointer-events:none;display:flex;align-items:center;justify-content:center}
.dm-endchip b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#000;border:1.5px solid var(--lime);color:var(--lime-text);font:800 12px/1 "JetBrains Mono",monospace}
.dm-tips{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 10px;border-radius:999px;border:1px solid var(--border-strong);background:transparent;color:var(--text-3);font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
.dm-tips[aria-pressed="true"]{color:var(--lime-text);border-color:color-mix(in srgb,var(--lime) 55%,transparent)}
.dm-tips i{width:22px;height:12px;border-radius:999px;background:var(--surface-3);position:relative;display:inline-block}
.dm-tips i::after{content:"";position:absolute;left:2px;top:2px;width:8px;height:8px;border-radius:50%;background:var(--text-3);transition:transform .14s cubic-bezier(.34,1.56,.64,1)}
.dm-tips[aria-pressed="true"] i{background:var(--lime)}
.dm-tips[aria-pressed="true"] i::after{transform:translateX(10px);background:#000}
.dm-hintrow{display:flex;align-items:center;justify-content:center;gap:10px;min-height:28px}
.dm-plus{position:absolute;left:0;top:-4px;font-size:13px;font-weight:900;color:var(--lime-text);pointer-events:none;white-space:nowrap}
.dm-btn:active{transform:scale(.94)}
.dm-bang{position:absolute;left:50%;top:22px;z-index:2;pointer-events:none;font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;text-transform:uppercase;font-size:clamp(40px,13vw,72px);line-height:1;white-space:nowrap;padding:2px 16px;border:4px solid currentColor;border-radius:8px;background:var(--bg);display:flex;align-items:center;gap:10px}
.dm-bang svg{width:.8em;height:.8em}
@media (prefers-reduced-motion: reduce){.dm-endmark{animation:none;opacity:.6}.dm-htile .dm-wob{animation:none!important}.dm-tips i::after{transition:none}}
`;

export function Board({ view, seat, canAct, onMove }: BoardProps<DominoView, DominoMove>) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [tableRef, width] = useWidth<HTMLDivElement>();
  const u = Math.max(18, Math.min(30, Math.floor(width / 14)));
  const units = Math.max(12, Math.floor(width / u));
  const lay = useMemo(() => layoutLine(view.line, units), [view.line, units]);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const dragged = useRef(false);
  const ghostRefs = useRef<Record<Side, HTMLButtonElement | null>>({ left: null, right: null });
  const tableBox = useRef<HTMLDivElement | null>(null);
  const shakeRef = useRef<HTMLDivElement | null>(null);
  const oppRef = useRef<HTMLDivElement | null>(null);
  const handRefs = useRef(new Map<string, HTMLElement>());
  const flyFrom = useRef<{ key: string; rect: DOMRect } | null>(null);
  const [tips, setTips] = useState(readTips);
  const toggleTips = () =>
    setTips((v) => {
      try {
        localStorage.setItem(TIPS_KEY, v ? "0" : "1");
      } catch {
        /* sem storage */
      }
      return !v;
    });

  // embaralhar no começo de cada mão (mesa vazia)
  const [shuffling, setShuffling] = useState<number | null>(() =>
    !view.line.center && !view.result ? view.handNo : null,
  );
  const shuffledHand = useRef(view.handNo);
  useEffect(() => {
    if (view.handNo !== shuffledHand.current) {
      shuffledHand.current = view.handNo;
      if (!view.result) setShuffling(view.handNo);
    }
  }, [view.handNo, view.result]);
  const endShuffle = useCallback(() => setShuffling(null), []);

  const myTurn = canAct && view.turn === seat && !view.result;

  // pedras novas na mesa (para animar a chegada)
  const seen = useRef<{ hand: number; keys: Set<string> } | null>(null);
  if (!seen.current || seen.current.hand !== view.handNo) {
    seen.current = {
      hand: view.handNo,
      keys: new Set(seen.current ? [] : lay.tiles.map((x) => x.key)),
    };
  }
  const fresh = new Set(lay.tiles.filter((x) => !seen.current!.keys.has(x.key)).map((x) => x.key));
  useEffect(() => {
    for (const k of fresh) seen.current!.keys.add(k);
  });
  // de onde a pedra nova sai: da sua mão (posição real do botão) ou da mão virada do robô
  const sourceFor = (key: string, mine: boolean) => (): FlySource | null => {
    const f = flyFrom.current;
    if (mine && f && f.key === key) {
      flyFrom.current = null;
      return { x: f.rect.left + f.rect.width / 2, y: f.rect.top + f.rect.height / 2, h: f.rect.height };
    }
    const tb = tableBox.current?.getBoundingClientRect();
    if (!mine) {
      const o = oppRef.current?.getBoundingClientRect();
      if (o) return { x: o.left + Math.min(o.width, 120) / 2, y: o.top + o.height / 2, h: 30 };
      if (tb) return { x: tb.left + tb.width / 2, y: tb.top - 40, h: 30 };
      return null;
    }
    if (tb) return { x: tb.left + tb.width / 2, y: tb.bottom + 70, h: 80 };
    return null;
  };
  const landed = (isDouble: boolean) => {
    jolt(shakeRef.current, isDouble ? 4 : 2.5, 160);
    buzz(isDouble ? 30 : 15);
  };

  // avisos de passou / comprou
  const [notices, setNotices] = useState<Notice[]>([]);
  const [double, setDouble] = useState<{ id: number; key: string } | null>(null);
  useEffect(() => {
    if (!double) return;
    const id = double.id;
    const tm = setTimeout(() => setDouble((d) => (d && d.id === id ? null : d)), 1300);
    return () => clearTimeout(tm);
  }, [double]);
  // reação do robô: treme quando você bate, comemora quando ele bate
  const [mood, setMood] = useState<{ id: number; kind: "sad" | "happy" } | null>(null);
  const logSeen = useRef<{ hand: number; len: number }>({
    hand: view.handNo,
    len: view.log.length,
  });
  useEffect(() => {
    const prev = logSeen.current;
    const start = prev.hand === view.handNo ? prev.len : 0;
    const fresh = view.log.slice(start);
    logSeen.current = { hand: view.handNo, len: view.log.length };
    const add: Notice[] = [];
    for (const e of fresh) {
      if (e.t === "play" && e.tile[0] === e.tile[1] && e.side !== "center")
        setDouble({ id: ++noticeSeq, key: tileKey(e.tile) });
      if (e.t === "pass") add.push({ id: ++noticeSeq, seat: e.seat, kind: "pass", count: 0 });
      if (e.t === "draw") add.push({ id: ++noticeSeq, seat: e.seat, kind: "draw", count: e.count });
    }
    if (!add.length) return;
    setNotices((n) => [...n, ...add]);
    const ids = new Set(add.map((a) => a.id));
    setTimeout(() => setNotices((n) => n.filter((x) => !ids.has(x.id))), 1800);
    return undefined;
  }, [view.log, view.handNo]);

  // resumo da mão que acabou
  const [summary, setSummary] = useState<HandSummary | null>(null);
  const lastHandNo = useRef(view.lastHand?.handNo ?? 0);
  useEffect(() => {
    const lh = view.lastHand;
    if (lh && lh.handNo !== lastHandNo.current) {
      lastHandNo.current = lh.handNo;
      setSummary(lh);
      // batida: a última pedra bate com tremor de 240ms e 8px
      if (lh.reason === "domino") window.setTimeout(() => jolt(tableBox.current, 8, 240), 300);
      if (lh.winner !== null)
        setMood({ id: lh.handNo, kind: lh.winner === seat ? "sad" : "happy" });
      if (!view.result) setTimeout(() => setSummary((s) => (s === lh ? null : s)), 5000);
    }
  }, [view.lastHand, view.result, seat]);

  useEffect(() => {
    if (!myTurn) setSelected(null);
  }, [myTurn]);

  const movesFor = (tile: Tile): DominoMove[] =>
    view.legal.filter((m) => tileKey(m.tile) === tileKey(tile));
  const sidesFor = (tile: Tile): Side[] => {
    const ms = movesFor(tile);
    if (!view.ends) return ms.length ? ["left"] : [];
    // mesma ponta dos dois lados e mesmo resultado: tanto faz
    return ms.map((m) => m.side);
  };

  const play = (tile: Tile, side: Side) => {
    const m = movesFor(tile).find((x) => x.side === side) ?? movesFor(tile)[0];
    if (!m) return;
    const k = tileKey(tile);
    const el = handRefs.current.get(k);
    flyFrom.current = el ? { key: k, rect: el.getBoundingClientRect() } : null;
    setSelected(null);
    onMove(m);
  };

  const tapTile = (tile: Tile) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (!myTurn) return;
    const sides = sidesFor(tile);
    if (!sides.length) {
      nope(handRefs.current.get(tileKey(tile))?.querySelector<HTMLElement>(".dm-wob") ?? null);
      return;
    }
    if (sides.length === 1) return play(tile, sides[0]!);
    setSelected((k) => (k === tileKey(tile) ? null : tileKey(tile)));
  };

  const dropTile = (tile: Tile, x: number, y: number) => {
    const sides = sidesFor(tile);
    setDragKey(null);
    if (!myTurn || !sides.length) return;
    for (const side of sides) {
      const el = ghostRefs.current[side];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const pad = 24;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad)
        return play(tile, side);
    }
    const tb = tableBox.current?.getBoundingClientRect();
    if (tb && sides.length === 1 && x >= tb.left && x <= tb.right && y >= tb.top && y <= tb.bottom)
      play(tile, sides[0]!);
  };

  const activeKey = dragKey ?? selected;
  const activeTile = activeKey ? (view.myHand.find((x) => tileKey(x) === activeKey) ?? null) : null;
  const activeSides = activeTile ? sidesFor(activeTile) : [];

  const offX = -lay.minX;
  const offY = -lay.minY;
  const fieldW = (lay.maxX - lay.minX) * u;
  const fieldH = (lay.maxY - lay.minY) * u;
  const ends = view.ends;
  const lastPlay = [...view.log].reverse().find((e) => e.t === "play");
  const lastKey = lastPlay && lastPlay.t === "play" ? tileKey(lastPlay.tile) : null;

  const spring = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 380, damping: 26, mass: 0.9 };
  const score = view.score;
  const oppSeat = other(seat);
  const opener =
    !view.line.center && view.legal.length === 1 && myTurn ? view.legal[0]!.tile : null;

  const ghostLabel = (g: Ghost) =>
    g.side === "left"
      ? t("domino.board.playLeft", { n: ends?.[0] ?? "" })
      : t("domino.board.playRight", { n: ends?.[1] ?? "" });

  const noticeFor = (s: Seat) => notices.filter((n) => n.seat === s).slice(-1)[0];

  return (
    <div className="dm-root" aria-label={t("domino.board.label")}>
      <style>{CSS}</style>

      {/* placar */}
      <div className="dm-bar">
        <div className="dm-score" aria-label={t("domino.board.score")}>
          <div>
            <small>{t("domino.board.you")}</small>
            <ScoreNum n={score[seat]} reduced={!!reduced} lime />
          </div>
          <span style={{ color: "var(--text-3)", fontSize: 16 }}>×</span>
          <div>
            <small>{t("domino.board.opponent")}</small>
            <ScoreNum n={score[oppSeat]} reduced={!!reduced} />
          </div>
        </div>
        <div className="dm-meta">
          <div>{t("domino.board.target", { n: view.target })}</div>
          <div>
            {t("domino.board.hand", { n: view.handNo })}
            {view.mirror ? ` · ${t("domino.board.mirror")}` : ""}
          </div>
          <div className="dm-progress" aria-hidden="true">
            <i
              style={{
                width: `${Math.min(100, (Math.max(score[0], score[1]) / view.target) * 100)}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* adversário */}
      <div className="dm-opp">
        <div
          ref={oppRef}
          className="dm-backs"
          aria-label={t("domino.board.opponentTiles", { n: view.opponentCount })}
          role="img"
        >
          <AnimatePresence initial={false}>
            {Array.from({ length: view.opponentCount }, (_, i) => (
              <motion.div
                key={i}
                className="dm-back"
                initial={reduced ? false : { y: 40, opacity: 0, rotate: 20 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                exit={reduced ? { opacity: 0 } : { y: 60, opacity: 0, scale: 1.3 }}
                transition={spring}
              >
                <TileSvg first={0} second={0} orient="v" faceDown />
              </motion.div>
            ))}
          </AnimatePresence>
          <span className="mono" style={{ marginLeft: 6, fontWeight: 700, color: "var(--text-2)" }}>
            {view.opponentCount}
          </span>
          <BotFace mood={mood} reduced={!!reduced} />
        </div>
        <TurnPill mine={view.turn === seat} active={view.turn !== null} reduced={!!reduced} />
        <div
          className="dm-bone"
          aria-label={t("domino.board.boneyardCount", { n: view.boneyardCount })}
          role="img"
        >
          <motion.div
            key={`b${view.boneyardCount}`}
            className="dm-bone-stack"
            aria-hidden="true"
            initial={reduced || !view.line.center ? false : { x: 0, rotate: 0 }}
            animate={{ x: [0, -6, 3, 0], rotate: [0, -8, 4, 0] }}
            transition={{ duration: 0.45 }}
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  transform: `translate(${i * 3}px, ${-i * 3}px)`,
                  opacity: view.boneyardCount > i ? 1 : 0.15,
                }}
              >
                <TileSvg first={0} second={0} orient="v" faceDown />
              </span>
            ))}
          </motion.div>
          <span>
            <span className="dm-bone-word">{t("domino.board.boneyard")} </span>
            <b className="mono" style={{ color: "var(--text)" }}>
              {view.boneyardCount}
            </b>
          </span>
        </div>
        <AnimatePresence>
          {noticeFor(oppSeat) && (
            <Stamp
              key={noticeFor(oppSeat)!.id}
              n={noticeFor(oppSeat)!}
              mine={false}
              reduced={!!reduced}
            />
          )}
        </AnimatePresence>
      </div>

      {/* mesa */}
      <div
        ref={(el) => {
          tableRef.current = el;
          tableBox.current = el;
        }}
        className="dm-table"
        role="region"
        aria-label={
          ends ? t("domino.board.ends", { l: ends[0], r: ends[1] }) : t("domino.board.emptyTable")
        }
      >
        <div ref={shakeRef}>
          <div className="dm-field" style={{ width: fieldW, height: fieldH }}>
            {lay.tiles.map((tl) => {
              const w = (tl.orient === "h" ? 2 : 1) * u;
              const h = (tl.orient === "h" ? 1 : 2) * u;
              const isFresh = fresh.has(tl.key);
              const mine = tl.seat === seat;
              const isDouble = tl.tile[0] === tl.tile[1];
              // a mão é em pé: pedra deitada começa girada; carroça entra girando 90°
              const rot0 = isDouble ? 90 : tl.orient === "h" ? (mine ? -90 : 90) : 0;
              return (
                <motion.div
                  key={tl.key}
                  className="dm-tile"
                  role="img"
                  aria-label={t("domino.board.tileOnTable", { a: tl.first, b: tl.second })}
                  layout={reduced ? false : "position"}
                  transition={spring}
                  style={{ left: (tl.x + offX) * u, top: (tl.y + offY) * u, width: w, height: h }}
                >
                  <FlyIn
                    fresh={isFresh}
                    faceDown={!mine}
                    rot0={rot0}
                    reduced={!!reduced}
                    source={sourceFor(tl.key, mine)}
                    onLand={() => landed(isDouble)}
                  >
                    <TileSvg first={tl.first} second={tl.second} orient={tl.orient} />
                  </FlyIn>
                  {tl.key === lastKey && (
                    <motion.span
                      className="dm-last"
                      aria-hidden="true"
                      initial={reduced || !isFresh ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ delay: 0.37, duration: 0.18, ease: ease.out }}
                    />
                  )}
                  {isFresh && !reduced && <Dust />}
                  {double?.key === tl.key && !reduced && (
                    <motion.span
                      className="dm-glow"
                      aria-hidden="true"
                      initial={{ opacity: 0, scale: 1.25 }}
                      animate={{ opacity: [0, 1, 0], scale: [1.25, 1, 1] }}
                      transition={{ duration: 0.2, delay: 0.3, ease: "easeOut" }}
                    />
                  )}
                  {double?.key === tl.key && (
                    <motion.span
                      className="dm-dbl"
                      role="status"
                      initial={
                        reduced
                          ? { opacity: 0, x: "-50%" }
                          : { opacity: 0, x: "-50%", y: 6, scale: 0.6 }
                      }
                      animate={
                        reduced
                          ? { opacity: [0, 1, 1, 0], x: "-50%" }
                          : { opacity: [0, 1, 1, 0], x: "-50%", y: -16, scale: 1 }
                      }
                      transition={{
                        duration: 0.9,
                        delay: reduced ? 0 : 0.3,
                        times: [0, 0.15, 0.7, 1],
                        ease: "easeOut",
                      }}
                    >
                      {t("domino.board.double")}
                    </motion.span>
                  )}
                  {isFresh && !reduced && (
                    <motion.span
                      className="dm-ring"
                      style={{ inset: -2 }}
                      initial={{ opacity: 0, scale: 1 }}
                      animate={{ opacity: [0, 0.9, 0], scale: [1, 1, 1.6] }}
                      transition={{ duration: 0.42, delay: 0.3, times: [0, 0.05, 1], ease: "easeOut" }}
                    />
                  )}
                </motion.div>
              );
            })}
            {/* chip do número que serve em cada ponta */}
            {!!view.line.center &&
              !!ends &&
              !activeTile &&
              lay.ghosts.map((g) => (
                <motion.span
                  key={`chip-${g.side}-${g.side === "left" ? ends[0] : ends[1]}`}
                  className="dm-endchip"
                  aria-hidden="true"
                  initial={reduced ? false : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={reduced ? { duration: 0 } : { ...SPRING_POP, delay: 0.38 }}
                  style={{
                    left: (g.x + offX) * u,
                    top: (g.y + offY) * u,
                    width: (g.orient === "h" ? 2 : 1) * u,
                    height: (g.orient === "h" ? 1 : 2) * u,
                  }}
                >
                  <b>{g.side === "left" ? ends[0] : ends[1]}</b>
                </motion.span>
              ))}
            {myTurn &&
              !activeTile &&
              !!view.line.center &&
              lay.ghosts
                .filter((g) => view.legal.some((m) => m.side === g.side))
                .map((g) => (
                  <span
                    key={`end-${g.side}`}
                    className="dm-endmark"
                    aria-hidden="true"
                    style={{
                      left: (g.x + offX) * u,
                      top: (g.y + offY) * u,
                      width: (g.orient === "h" ? 2 : 1) * u,
                      height: (g.orient === "h" ? 1 : 2) * u,
                    }}
                  />
                ))}
            {lay.ghosts.map((g) => {
              const show = activeSides.includes(g.side) || (!view.line.center && !!activeTile);
              const w = (g.orient === "h" ? 2 : 1) * u;
              const h = (g.orient === "h" ? 1 : 2) * u;
              return (
                <AnimatePresence key={g.side}>
                  {show && activeTile && (
                    <motion.button
                      type="button"
                      ref={(el: HTMLButtonElement | null) => {
                        ghostRefs.current[g.side] = el;
                      }}
                      className="dm-ghost"
                      aria-label={view.line.center ? ghostLabel(g) : t("domino.board.playHere")}
                      onClick={() => play(activeTile, g.side)}
                      initial={reduced ? false : { opacity: 0, scale: 0.6 }}
                      animate={
                        reduced
                          ? { opacity: 1, scale: 1 }
                          : { opacity: [0.6, 1, 0.6], scale: [0.96, 1.04, 0.96] }
                      }
                      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.12 } }}
                      transition={
                        reduced ? { duration: 0 } : { duration: 1.1, repeat: Infinity, ease: "easeInOut" }
                      }
                      style={{ left: (g.x + offX) * u, top: (g.y + offY) * u, width: w, height: h }}
                    >
                      {view.line.center ? (g.side === "left" ? "◀" : "▶") : "+"}
                    </motion.button>
                  )}
                </AnimatePresence>
              );
            })}
          </div>
        </div>
        {!view.line.center && !activeTile && (
          <div className="dm-empty">
            {opener
              ? t("domino.board.mustOpen", { tile: `${opener[0]}|${opener[1]}` })
              : t("domino.board.emptyTable")}
          </div>
        )}
      </div>

      <AnimatePresence>
        {shuffling !== null && !reduced && !summary && (
          <DominoShuffle
            key={shuffling}
            handNo={shuffling}
            onDone={endShuffle}
            skipLabel={t("domino.board.shuffling")}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {summary && (
          <motion.div
            className="dm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !view.result && setSummary(null)}
          >
            {!reduced && <Bang s={summary} seat={seat} />}
            <HandCard s={summary} seat={seat} reduced={!!reduced} result={view.result} />
          </motion.div>
        )}
      </AnimatePresence>
      {view.result?.winner === seat && !reduced && <TileRain />}
      {/* minha mão */}
      <div style={{ position: "relative" }}>
        <AnimatePresence>
          {noticeFor(seat) && (
            <Stamp key={noticeFor(seat)!.id} n={noticeFor(seat)!} mine reduced={!!reduced} />
          )}
        </AnimatePresence>
        <div className="dm-hintrow">
          <div className="dm-hint" aria-live="polite">
            {myTurn
              ? activeSides.length > 1
                ? t("domino.board.pickSide")
                : t("domino.board.dragHint")
              : ""}
          </div>
          <button
            type="button"
            className="dm-tips"
            aria-pressed={tips}
            title={t("domino.board.tipsToggle")}
            onClick={toggleTips}
          >
            <i aria-hidden="true" />
            {tips ? t("domino.board.tipsOn") : t("domino.board.tipsOff")}
          </button>
        </div>
        <div className="dm-hand" role="group" aria-label={t("domino.board.yourHand")}>
          <AnimatePresence initial={false}>
            {view.myHand.map((tile, i) => {
              const k = tileKey(tile);
              const sides = myTurn ? sidesFor(tile) : [];
              const ok = sides.length > 0;
              const sel = selected === k;
              return (
                <motion.button
                  key={k}
                  type="button"
                  ref={(el: HTMLButtonElement | null) => {
                    if (el) handRefs.current.set(k, el);
                    else handRefs.current.delete(k);
                  }}
                  layout={!reduced}
                  className={`dm-htile${ok ? " ok" : myTurn && tips ? " no" : ""}${sel ? " sel" : ""}${ok && !tips && !sel ? " quiet" : ""}`}
                  aria-label={
                    myTurn
                      ? ok
                        ? t("domino.board.tilePlayable", { a: tile[0], b: tile[1] })
                        : t("domino.board.tileBlocked", { a: tile[0], b: tile[1] })
                      : t("domino.board.tileLabel", { a: tile[0], b: tile[1] })
                  }
                  aria-pressed={sel}
                  aria-disabled={!ok}
                  initial={reduced ? false : { y: -80, opacity: 0, rotate: -25, scale: 0.6 }}
                  animate={{
                    y: sel ? -16 : ok && tips ? -10 : 0,
                    opacity: 1,
                    rotate: 0,
                    scale: sel ? 1.06 : 1,
                  }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.06 } }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 500,
                          damping: 24,
                          delay: Math.min(i, 8) * 0.015,
                        }
                  }
                  whileHover={ok && !reduced ? { y: sel ? -18 : -14, rotate: -2 } : {}}
                  whileTap={ok && !reduced ? { scale: 0.94, transition: { duration: 0.08 } } : {}}
                  drag={ok}
                  dragSnapToOrigin
                  dragElastic={0.9}
                  dragMomentum={false}
                  whileDrag={{ scale: 1.12, zIndex: 20, rotate: 4 }}
                  onDragStart={() => {
                    dragged.current = true;
                    setDragKey(k);
                  }}
                  onDragEnd={(e) => {
                    const pe = e as PointerEvent;
                    const touch = (e as TouchEvent).changedTouches?.[0];
                    dropTile(
                      tile,
                      touch ? touch.clientX : pe.clientX,
                      touch ? touch.clientY : pe.clientY,
                    );
                    setTimeout(() => (dragged.current = false), 0);
                  }}
                  onClick={() => tapTile(tile)}
                >
                  <span className="dm-wob" style={{ animationDelay: `${(i % 5) * 0.35}s` }}>
                    <TileSvg first={tile[0]} second={tile[1]} orient="v" />
                  </span>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
        {activeTile && activeSides.length > 1 && (
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 8 }}>
            {activeSides.map((side) => (
              <motion.button
                key={side}
                type="button"
                className="dm-btn"
                style={{ padding: "0 16px", flex: 1, maxWidth: 180 }}
                whileTap={reduced ? {} : { scale: 0.92 }}
                whileHover={reduced ? {} : { y: -2 }}
                onClick={() => play(activeTile, side)}
              >
                {side === "left"
                  ? `◀ ${t("domino.board.left")} ${ends?.[0] ?? ""}`
                  : `${t("domino.board.right")} ${ends?.[1] ?? ""} ▶`}
              </motion.button>
            ))}
          </div>
        )}
        {view.timeouts[seat] > 0 && !view.result && (
          <div className="dm-hint" style={{ color: "var(--warning)" }}>
            {t("domino.board.timeouts", { n: view.timeouts[seat] })}
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreNum({ n, reduced, lime }: { n: number; reduced: boolean; lime?: boolean }) {
  const prev = useRef(n);
  const [plus, setPlus] = useState<{ id: number; d: number } | null>(null);
  useEffect(() => {
    const d = n - prev.current;
    prev.current = n;
    if (d > 0 && !reduced) setPlus({ id: n, d });
  }, [n, reduced]);
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <AnimatePresence>
        {plus && (
          <motion.span
            key={plus.id}
            className="dm-plus mono"
            aria-hidden="true"
            initial={{ y: 0, opacity: 0, scale: 0.6 }}
            animate={{ y: -24, opacity: [0, 1, 1, 0], scale: [0.6, 1.15, 1, 1] }}
            transition={{ duration: 0.7, ease: "easeOut", times: [0, 0.25, 0.6, 1] }}
            onAnimationComplete={() => setPlus(null)}
          >
            +{plus.d}
          </motion.span>
        )}
      </AnimatePresence>
      <ScoreVal n={n} reduced={reduced} lime={!!lime} />
    </span>
  );
}

function ScoreVal({ n, reduced, lime }: { n: number; reduced: boolean; lime?: boolean }) {
  return (
    <motion.span
      key={n}
      initial={reduced ? false : { scale: 1.8, y: -6 }}
      animate={{ scale: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 15 }}
      style={{ display: "inline-block", color: lime ? "var(--lime-text)" : "var(--text)" }}
    >
      {n}
    </motion.span>
  );
}

function TurnPill({ mine, active, reduced }: { mine: boolean; active: boolean; reduced: boolean }) {
  const { t } = useTranslation();
  if (!active) return <span className="dm-pill">{t("domino.board.waiting")}</span>;
  return (
    <motion.span
      key={mine ? "me" : "them"}
      className={`dm-pill${mine ? " on" : ""}`}
      role="status"
      initial={reduced ? false : { scale: 0.4, rotate: -8 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 14 }}
    >
      <motion.span
        className="dot"
        animate={reduced || !mine ? {} : { opacity: [1, 0.2, 1] }}
        transition={{ duration: 0.9, repeat: Infinity }}
      />
      {mine ? t("domino.board.yourTurn") : t("domino.board.opponentTurn")}
    </motion.span>
  );
}

function Stamp({ n, mine, reduced }: { n: Notice; mine: boolean; reduced: boolean }) {
  const { t } = useTranslation();
  const text =
    n.kind === "pass"
      ? mine
        ? t("domino.board.youPassed")
        : t("domino.board.passed")
      : mine
        ? t("domino.board.youDrew", { count: n.count })
        : t("domino.board.drew", { count: n.count });
  return (
    <motion.div
      className="dm-stamp"
      role="status"
      style={{
        left: "50%",
        top: mine ? -20 : 4,
        x: "-50%",
        color: n.kind === "pass" ? "var(--text)" : "var(--lime-text)",
        fontSize: mine && n.kind === "draw" ? 16 : 26,
      }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 2.4, rotate: -14 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 700, damping: 18 }}
    >
      {text}
    </motion.div>
  );
}

function HandCard({
  s,
  seat,
  reduced,
  result,
}: {
  s: HandSummary;
  seat: Seat;
  reduced: boolean;
  result: DominoView["result"];
}) {
  const { t } = useTranslation();
  const opp = other(seat);
  const title =
    s.reason === "domino"
      ? s.winner === seat
        ? t("domino.board.youDomino")
        : t("domino.board.oppDomino")
      : s.winner === null
        ? t("domino.board.blockedTie")
        : t("domino.board.blocked");
  const won = s.winner === seat;
  return (
    <motion.div
      className="dm-card"
      role="dialog"
      aria-label={t("domino.board.handOver", { n: s.handNo })}
      initial={reduced ? false : { y: 60, scale: 0.85, rotate: -2, opacity: 0 }}
      animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
      transition={
        reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 20, delay: 0.95 }
      }
    >
      <div className="label">
        {result ? t("domino.board.matchOver") : t("domino.board.handOver", { n: s.handNo })}
      </div>
      <h3 style={{ color: won ? "var(--lime-text)" : "var(--text)" }}>
        {result
          ? result.winner === seat
            ? t("domino.board.win")
            : result.winner === null
              ? t("domino.board.draw")
              : t("domino.board.loss")
          : title}
      </h3>
      {won && !reduced && <WinBurst />}
      {s.winner !== null && (
        <motion.div
          className="mono"
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: won ? "var(--lime-text)" : "var(--text-2)",
          }}
          initial={reduced ? false : { scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            reduced ? { duration: 0 } : { delay: 0.2, type: "spring", stiffness: 500, damping: 12 }
          }
        >
          <CountUp
            to={s.points}
            delay={reduced ? 0 : 1}
            instant={reduced}
            render={(n) =>
              t("domino.board.pointsFor", {
                n,
                who: won ? t("domino.board.you") : t("domino.board.opponent"),
              })
            }
          />
        </motion.div>
      )}
      {result && (
        <div className="muted">
          {t(`domino.board.reasons.${result.reason}`, { defaultValue: result.reason })}
        </div>
      )}
      {([seat, opp] as Seat[]).map((who) => (
        <div key={who}>
          <div className="label">
            {who === seat ? t("domino.board.remainingYou") : t("domino.board.remainingOpp")} ·{" "}
            {t("domino.board.pips", { n: s.pips[who] })}
          </div>
          <div className="dm-row">
            {s.remaining[who].map((tile, i) => (
              <motion.div
                key={tileKey(tile)}
                className="dm-mini"
                initial={reduced ? false : { rotateY: 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                transition={reduced ? { duration: 0 } : { delay: 1 + i * 0.08 }}
              >
                <TileSvg first={tile[0]} second={tile[1]} orient="v" />
              </motion.div>
            ))}
          </div>
        </div>
      ))}
      {!result && <div className="dm-hint">{t("domino.board.tapToContinue")}</div>}
    </motion.div>
  );
}

/** Chuva de pixels quando o aluno ganha a mão (pixel art discreta, só preto/branco/limão). */
function WinBurst() {
  const parts = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2;
    const d = 70 + (i % 4) * 30;
    return {
      x: Math.cos(a) * d,
      y: Math.sin(a) * d * 0.7 - 20,
      c: i % 3 === 0 ? "var(--text)" : "var(--lime)",
    };
  });
  return (
    <div aria-hidden="true" style={{ position: "relative", height: 0 }}>
      {parts.map((p, i) => (
        <motion.span
          key={i}
          className="dm-px"
          style={{ background: p.c }}
          initial={{ x: 0, y: 0, scale: 1.4, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: p.y + 40, scale: 0, opacity: 0, rotate: 180 }}
          transition={{ duration: 0.9, delay: 0.15 + (i % 5) * 0.02, ease: [0.15, 0.8, 0.3, 1] }}
        />
      ))}
    </div>
  );
}

/** Poeirinha quando a pedra bate na mesa ("clack"). */
function Dust() {
  return (
    <span aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="dm-dust"
            initial={{ x: 0, y: 0, scale: 1.2, opacity: 0 }}
            animate={{ x: Math.cos(a) * 34, y: Math.sin(a) * 22, scale: 0, opacity: [0, 0.8, 0] }}
            transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}

/** "BATEU!" / "TRANCOU!" estourando antes do resumo da mão. */
function Bang({ s, seat }: { s: HandSummary; seat: Seat }) {
  const { t } = useTranslation();
  const locked = s.reason !== "domino";
  const won = s.winner === seat;
  return (
    <motion.div
      className="dm-bang"
      role="status"
      style={{ x: "-50%", color: won ? "var(--lime-text)" : "var(--text)" }}
      initial={{ scale: 3.2, opacity: 0, rotate: -18 }}
      animate={{
        scale: [3.2, 0.9, 1, 1, 0.5],
        opacity: [0, 1, 1, 1, 0],
        rotate: [-18, -6, -6, -6, -10],
        y: [0, 0, 0, 0, -60],
      }}
      transition={{ duration: 1.3, times: [0, 0.25, 0.35, 0.75, 1], ease: "easeOut" }}
    >
      {locked && (
        <motion.svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          initial={{ y: -120, rotate: -30 }}
          animate={{ y: [-120, 0, -10, 0], rotate: [-30, 0, 6, 0] }}
          transition={{ duration: 0.7, delay: 0.25 }}
        >
          <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="3" y="7" width="10" height="8" rx="1" fill="currentColor" />
        </motion.svg>
      )}
      {locked ? t("domino.board.locked") : t("domino.board.bang")}
    </motion.div>
  );
}

/** Número que conta de 0 até o valor. */
function CountUp({
  to,
  delay = 0,
  instant,
  render,
}: {
  to: number;
  delay?: number;
  instant?: boolean;
  render: (n: number) => string;
}) {
  const [n, setN] = useState(instant ? to : 0);
  useEffect(() => {
    if (instant) return setN(to);
    let raf = 0;
    let start = 0;
    const dur = 700;
    const tick = (ts: number) => {
      if (!start) start = ts + delay * 1000;
      const k = Math.max(0, Math.min(1, (ts - start) / dur));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, delay, instant]);
  return <>{render(n)}</>;
}

/** Carinha pixel do robô que reage ao fim de cada mão. */
function BotFace({
  mood,
  reduced,
}: {
  mood: { id: number; kind: "sad" | "happy" } | null;
  reduced: boolean;
}) {
  const happy = mood?.kind === "happy";
  const sad = mood?.kind === "sad";
  return (
    <motion.svg
      key={mood ? `${mood.id}-${mood.kind}` : "idle"}
      viewBox="0 0 16 16"
      className="dm-bot"
      aria-hidden="true"
      style={{ marginLeft: 8 }}
      initial={false}
      animate={
        reduced || !mood
          ? {}
          : happy
            ? { y: [0, -10, 0, -6, 0], rotate: [0, -10, 10, -6, 0], scale: [1, 1.2, 1, 1.1, 1] }
            : { x: [0, -3, 3, -3, 3, -2, 0], rotate: [0, -4, 4, -3, 0] }
      }
      transition={{ duration: happy ? 0.9 : 0.6, delay: 0.3 }}
    >
      <rect x="7" y="0" width="2" height="2" fill="currentColor" />
      <rect
        x="2"
        y="3"
        width="12"
        height="10"
        rx="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      {sad ? (
        <>
          <rect x="4.5" y="6" width="2.5" height="1.2" fill="currentColor" />
          <rect x="9" y="6" width="2.5" height="1.2" fill="currentColor" />
          <rect x="5.5" y="10" width="5" height="1.2" fill="currentColor" />
          <rect x="4.5" y="9" width="1.2" height="1.2" fill="currentColor" />
          <rect x="10.3" y="9" width="1.2" height="1.2" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="5" y="5.5" width="2" height="2" fill={happy ? "var(--lime)" : "currentColor"} />
          <rect x="9" y="5.5" width="2" height="2" fill={happy ? "var(--lime)" : "currentColor"} />
          {happy ? (
            <>
              <rect x="4.5" y="9" width="1.2" height="1.2" fill="currentColor" />
              <rect x="10.3" y="9" width="1.2" height="1.2" fill="currentColor" />
              <rect x="5.5" y="10" width="5" height="1.2" fill="currentColor" />
            </>
          ) : (
            <rect x="5.5" y="9.5" width="5" height="1.2" fill="currentColor" />
          )}
        </>
      )}
    </motion.svg>
  );
}

/** Chuva de pedras quando o aluno ganha a partida. */
function TileRain() {
  const drops = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: (i * 37) % 100,
        a: i % 7,
        b: (i * 3) % 7,
        delay: (i % 9) * 0.18 + Math.floor(i / 9) * 0.5,
        dur: 1.8 + (i % 4) * 0.35,
        rot: (i % 2 ? 1 : -1) * (180 + (i % 5) * 60),
      })),
    [],
  );
  return (
    <div className="dm-rain" aria-hidden="true">
      {drops.map((d, i) => (
        <motion.span
          key={i}
          style={{ left: `${d.left}%` }}
          initial={{ y: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "115vh", rotate: d.rot, opacity: [1, 1, 0] }}
          transition={{ duration: d.dur, delay: d.delay, ease: "easeIn" }}
        >
          <TileSvg first={d.a} second={d.b} orient="v" />
        </motion.span>
      ))}
    </div>
  );
}
