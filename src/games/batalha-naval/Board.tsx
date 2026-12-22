// Tabuleiro da batalha naval: grade estilo radar (preto, linhas finas, limão nos destaques).
// Fase 1: posicionar a frota (navios caem na água e balançam, giram em torno da proa, aleatório
// distribui um por vez). Fase 2: grade de tiros grande + minha frota pequena. Mira que trava,
// projétil em arco com rastro, explosão com fogo/fumaça/faíscas/pedaços, splash com ondas,
// navio afundando inclinado com bolhas, "AFUNDOU!" estourando, tremida da tela e frota inimiga
// revelada um navio por vez no fim. Só transform/opacity; prefers-reduced-motion respeitado.
import { ShipSvg } from "./ShipArt";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { Anchor, ArrowClockwise, Check, Eraser, Shuffle } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { createRng } from "../rng";
import type { BoardProps, Seat } from "../types";
import {
  COLS,
  FLEET,
  GRID,
  SHIP_SIZE,
  cellLabel,
  randomFleet,
  shipCells,
  shipProblem,
  validateFleet,
} from "./engine";
import type { Dir, NavalMove, NavalView, ShipId, ShipPlacement, ShotView } from "./engine";

const FIRE = "#ff8a1f"; // laranja: só na explosão
const SPARK = "#ffb020";

const CSS = `
.bn-root{display:flex;flex-direction:column;gap:14px;width:100%;max-width:980px;margin:0 auto;user-select:none;-webkit-user-select:none}
.bn-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.bn-pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 12px;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--border-strong);color:var(--text-2);white-space:nowrap}
.bn-pill.on{background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.bn-pill .dot{width:7px;height:7px;border-radius:50%;background:currentColor}
.bn-boards{display:flex;flex-direction:column;gap:14px}
@media (min-width:760px){.bn-boards{flex-direction:row;align-items:flex-start}.bn-boards>.bn-main{flex:1.3}.bn-boards>.bn-side{flex:1}}
.bn-side .bn-gridwrap{max-width:300px}
@media (min-width:760px){.bn-side .bn-gridwrap{max-width:none}}
.bn-title{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--text-3);margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:18px}
.bn-gridwrap{position:relative;width:100%;display:grid;grid-template-columns:18px 1fr;grid-template-rows:16px auto;gap:3px}
.bn-cols,.bn-rows{display:grid;font-family:"JetBrains Mono",monospace;font-size:9px;color:var(--text-3);text-align:center}
.bn-cols{grid-template-columns:repeat(10,1fr);grid-column:2}
.bn-rows{grid-template-rows:repeat(10,1fr);align-items:center}
.bn-cols span,.bn-rows span{transition:color .12s,transform .12s}
.bn-cols span.on,.bn-rows span.on{color:var(--lime-text);transform:scale(1.35);font-weight:800}
.bn-grid{position:relative;aspect-ratio:1/1;border:1px solid var(--border-strong);background-color:var(--bg);border-radius:4px;overflow:hidden;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);touch-action:manipulation}
:root[data-theme="light"] .bn-grid{background-color:#fbfbf8}
.bn-cell{border:0;border-right:1px solid var(--border);border-bottom:1px solid var(--border);padding:0;background:transparent;position:relative;min-width:0;min-height:0}
.bn-cell.hit{background:color-mix(in srgb,var(--danger) 13%,transparent)}
.bn-cell:not(:disabled):hover{background:color-mix(in srgb,var(--lime) 14%,transparent)}
.bn-cell:disabled{cursor:default;opacity:1}
.bn-cell:focus-visible{outline:2px solid var(--lime);outline-offset:-2px;z-index:3}
.bn-grid::before,.bn-grid::after{content:"";position:absolute;inset:-20% 0;pointer-events:none;border-top:1px solid var(--border);border-bottom:1px solid var(--border);animation:bn-wave 9s ease-in-out infinite alternate;will-change:transform}
.bn-grid::after{inset:-30% -10%;animation-duration:13s;animation-direction:alternate-reverse;opacity:.6}
@keyframes bn-wave{from{transform:translate3d(-3%,-4%,0)}to{transform:translate3d(3%,4%,0)}}

/* navios */
.bn-ship{position:absolute;left:0;top:0;pointer-events:none;padding:2px}
.bn-ship svg{filter:drop-shadow(0 2px 0 rgba(0,0,0,.85))}
.bn-ship.k-ghost{opacity:.3}
.bn-ship.k-sel svg,.bn-ship.k-preview svg,.bn-ship.k-bad svg{filter:none}
.bn-shipin{width:100%;height:100%}
.bn-bob{display:block;width:100%;height:100%;animation:bn-bob 3.2s ease-in-out infinite}
@keyframes bn-bob{0%,100%{transform:translateY(0) rotate(0)}30%{transform:translateY(-1.5px) rotate(.7deg)}70%{transform:translateY(1px) rotate(-.6deg)}}
.bn-ripple{position:absolute;inset:-8% -6%;border:1.5px solid color-mix(in srgb,var(--text) 55%,transparent);border-radius:999px;pointer-events:none;opacity:0}
.bn-ping{position:absolute;inset:-30%;border:2px solid var(--lime);border-radius:999px;pointer-events:none;opacity:0}
.bn-bubble{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--text) 75%,transparent);pointer-events:none;z-index:4;opacity:0}

/* radar do meu turno */
.bn-radar{position:absolute;inset:0;pointer-events:none;z-index:1;overflow:hidden}
.bn-radar .rg{position:absolute;left:50%;top:50%;border:1px solid color-mix(in srgb,var(--lime) 24%,transparent);border-radius:50%;transform:translate(-50%,-50%)}
.bn-radar .ax{position:absolute;background:color-mix(in srgb,var(--lime) 16%,transparent)}
.bn-sweep{position:absolute;left:-50%;top:-50%;width:200%;height:200%;animation:bn-spin 3.4s linear infinite;will-change:transform}
.bn-sweep i{position:absolute;inset:0;background:var(--lime)}
.bn-sweep i:nth-child(1){clip-path:polygon(50% 50%,50% 0,45% 0);opacity:.26}
.bn-sweep i:nth-child(2){clip-path:polygon(50% 50%,50% 0,37% 0);opacity:.12}
.bn-sweep i:nth-child(3){clip-path:polygon(50% 50%,50% 0,24% 0);opacity:.06}
.bn-sweep b{position:absolute;left:50%;top:0;width:2px;margin-left:-1px;height:50%;background:var(--lime);opacity:.9}
@keyframes bn-spin{to{transform:rotate(360deg)}}
.bn-rping{position:absolute;left:50%;top:50%;width:24%;height:24%;margin:-12% 0 0 -12%;border:1.5px solid var(--lime);border-radius:50%;opacity:0;animation:bn-rping 2.6s ease-out infinite;will-change:transform,opacity}
@keyframes bn-rping{0%{transform:scale(.15);opacity:.8}100%{transform:scale(4.6);opacity:0}}
.bn-scan{position:absolute;inset:0;pointer-events:none;z-index:2;border-bottom:2px solid color-mix(in srgb,var(--text) 45%,transparent);background:color-mix(in srgb,var(--text) 4%,transparent);animation:bn-scan 2s linear infinite;will-change:transform}
@keyframes bn-scan{from{transform:translateY(-100%)}to{transform:translateY(0)}}
.bn-tflash{position:absolute;inset:0;border:3px solid var(--lime);border-radius:3px;pointer-events:none;z-index:8}

/* mira */
.bn-ret{position:absolute;left:0;top:0;width:10%;height:10%;pointer-events:none;z-index:6}
.bn-retin{position:absolute;inset:0}
.bn-ret .c{position:absolute;width:34%;height:34%;border:0 solid var(--lime)}
.bn-ret .c1{left:-8%;top:-8%;border-left-width:2px;border-top-width:2px}
.bn-ret .c2{right:-8%;top:-8%;border-right-width:2px;border-top-width:2px}
.bn-ret .c3{left:-8%;bottom:-8%;border-left-width:2px;border-bottom-width:2px}
.bn-ret .c4{right:-8%;bottom:-8%;border-right-width:2px;border-bottom-width:2px}
.bn-ret .dot{position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;background:var(--lime);border-radius:50%}
.bn-ret.lock .c{border-color:#fff}
.bn-ret.lock .dot{background:#fff}
.bn-ret .tag{position:absolute;left:100%;top:-3px;margin-left:5px;font:800 9px/1.3 "JetBrains Mono",monospace;background:var(--lime);color:var(--on-lime);padding:1px 4px;border-radius:2px;white-space:nowrap}
.bn-ret .tag.l{left:auto;right:100%;margin:0 5px 0 0}
.bn-ret .tag.lk{background:#fff;color:#0a0a0a}
.bn-lockring{position:absolute;inset:-25%;border:2px solid #fff;border-radius:50%}
.bn-xh{position:absolute;left:0;top:0;pointer-events:none;z-index:2;background:color-mix(in srgb,var(--lime) 8%,transparent)}
.bn-xh.row{width:100%;height:10%}
.bn-xh.col{height:100%;width:10%}

/* projétil */
.bn-proj{position:absolute;width:10%;height:10%;pointer-events:none;z-index:7}
.bn-proj i{position:absolute;left:33%;top:33%;width:34%;height:34%;border-radius:50%;background:#fff;box-shadow:0 0 0 2px var(--lime)}
.bn-proj.trail i{background:var(--lime);box-shadow:none}
.bn-proj.shadow i{background:#000;box-shadow:none;left:38%;top:38%;width:24%;height:24%}

/* impacto */
.bn-fx{position:absolute;width:10%;height:10%;pointer-events:none;z-index:6}
.bn-fx>*{position:absolute;pointer-events:none}
.bn-c{left:30%;top:30%;width:40%;height:40%;border-radius:50%}
.bn-flash{left:20%;top:20%;width:60%;height:60%;border-radius:50%;background:#fff}
.bn-shock{left:10%;top:10%;width:80%;height:80%;border-radius:50%;border:2px solid ${FIRE}}
.bn-spark{left:50%;top:50%;width:2px;height:34%;margin:-17% 0 0 -1px;border-radius:2px}
.bn-debris{left:50%;top:50%;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;background:#1c1c1c;border:1px solid var(--text-2)}
.bn-smoke{left:25%;top:25%;width:50%;height:50%;border-radius:50%;background:var(--text-3)}
.bn-ring{left:15%;top:15%;width:70%;height:70%;border:2px solid color-mix(in srgb,var(--text) 70%,transparent);border-radius:50%}
.bn-drop{left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:var(--text)}
.bn-foam{left:25%;top:25%;width:50%;height:50%;border-radius:50%;background:color-mix(in srgb,var(--text) 80%,transparent)}

/* marcas fixas */
.bn-mark{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2}
.bn-miss{width:22%;height:22%;border-radius:50%;background:var(--text-3);box-shadow:0 0 0 3px color-mix(in srgb,var(--text-3) 25%,transparent)}
.bn-hit{width:60%;height:60%;position:relative;z-index:1}
.bn-flame{position:absolute;right:12%;top:10%;width:26%;height:30%;border-radius:50% 50% 45% 45%;background:${FIRE};transform-origin:50% 100%;animation:bn-flick .42s ease-in-out infinite alternate;will-change:transform,opacity}
.bn-flame::after{content:"";position:absolute;left:28%;top:38%;width:44%;height:50%;border-radius:50%;background:${SPARK}}
@keyframes bn-flick{from{transform:scale(.7,.8);opacity:.7}to{transform:scale(1,1.15);opacity:1}}
.bn-wisp{position:absolute;right:14%;top:2%;width:20%;height:20%;border-radius:50%;background:var(--text-3);opacity:0;animation:bn-wisp 1.9s ease-out infinite;will-change:transform,opacity}
@keyframes bn-wisp{0%{transform:translate(0,0) scale(.5);opacity:0}25%{opacity:.55}100%{transform:translate(40%,-150%) scale(1.7);opacity:0}}
.bn-last{position:absolute;inset:2px;border:1.5px solid var(--lime);border-radius:2px;animation:bn-blink 1.4s ease-in-out 2}
.bn-last.in{border-color:var(--text)}
@keyframes bn-blink{50%{opacity:.2}}

/* barra, botões e contadores */
.bn-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.bn-btn{position:relative;min-height:44px;border-radius:var(--r-md);border:1px solid var(--border-strong);background:var(--surface-1);color:var(--text);font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:12px;padding:0 14px;display:inline-flex;align-items:center;gap:8px;box-shadow:0 3px 0 var(--border-strong)}
.bn-btn:disabled{opacity:.42;cursor:not-allowed}
.bn-btn .ic{display:inline-flex;font-size:17px}
.bn-btn.primary{background:var(--lime);border-color:var(--lime);color:var(--on-lime);box-shadow:0 4px 0 var(--lime-depth);padding:0 18px}
.bn-btn.primary.ready::after{content:"";position:absolute;inset:-5px;border:2px solid var(--lime);border-radius:calc(var(--r-md) + 4px);opacity:0;animation:bn-glow 1.5s ease-out infinite;pointer-events:none}
@keyframes bn-glow{0%{transform:scale(.96);opacity:.8}100%{transform:scale(1.12);opacity:0}}
.bn-shinebox{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}
.bn-shine{position:absolute;top:-20%;left:0;width:28%;height:140%;background:#fff;opacity:.35;transform:translateX(-150%) skewX(-20deg);animation:bn-shine 2.4s ease-in-out infinite}
@keyframes bn-shine{0%,55%{transform:translateX(-150%) skewX(-20deg)}100%{transform:translateX(420%) skewX(-20deg)}}
.bn-ships{display:flex;flex-wrap:wrap;gap:6px}
.bn-chip{position:relative;min-height:40px;border-radius:var(--r-md);border:1px solid var(--border-strong);background:var(--surface-1);color:var(--text);font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:0 10px;display:inline-flex;align-items:center;gap:8px;overflow:hidden}
.bn-chip[aria-pressed="true"]{border-color:var(--lime);box-shadow:inset 0 0 0 1px var(--lime)}
.bn-chip.done{color:var(--text-3)}
.bn-chip .ok{display:inline-flex;color:var(--lime-text);font-size:14px}
.bn-chipbar{position:absolute;left:8px;right:8px;bottom:3px;height:3px;border-radius:2px;background:var(--lime)}
.bn-blocks{display:inline-flex;gap:2px}
.bn-blocks b{width:7px;height:7px;background:currentColor;display:block}
.bn-banner{position:absolute;left:50%;top:44%;z-index:9;pointer-events:none;font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;text-transform:uppercase;font-size:clamp(22px,7vw,40px);white-space:nowrap;padding:4px 14px;border:3px solid currentColor;border-radius:6px;background:var(--bg)}
.bn-side .bn-banner{font-size:clamp(15px,4.6vw,24px);border-width:2px;padding:3px 10px}
.bn-sunkbn{position:absolute;left:50%;top:46%;z-index:10;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px}
.bn-sunkbn .big{display:flex;font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;font-size:clamp(40px,13vw,80px);line-height:.9;color:var(--lime-text);text-shadow:4px 4px 0 #000;white-space:nowrap}
.bn-sunkbn .big span{display:inline-block}
.bn-sunkbn.them .big{color:var(--text);text-shadow:4px 4px 0 var(--danger)}
.bn-sunkbn.compact .big{font-size:clamp(30px,9vw,52px)}
.bn-sunkbn .sub{display:inline-block;background:var(--lime);color:var(--on-lime);font-weight:900;text-transform:uppercase;font-size:12px;letter-spacing:.12em;padding:3px 10px;border-radius:4px;white-space:nowrap}
.bn-sunkbn.them .sub{background:var(--text);color:var(--bg)}
.bn-rays{position:absolute;left:50%;top:40%;width:0;height:0;z-index:-1}
.bn-rays i{position:absolute;left:-3px;bottom:0;width:6px;height:clamp(70px,20vw,140px);background:var(--lime);transform-origin:50% 100%;border-radius:3px}
.bn-sunkbn.them .bn-rays i{background:${FIRE}}
.bn-count{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}
.bn-countlbl{font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--text-3)}
.bn-num{position:relative;display:inline-flex;justify-content:center;overflow:hidden;height:26px;min-width:18px;font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;font-size:26px;line-height:26px;color:var(--text)}
.bn-num>span{display:block}
.bn-of{font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;font-size:15px;color:var(--text-3);margin-left:-6px}
.bn-fleetrow{display:inline-flex;gap:7px;flex-wrap:wrap;align-items:center}
.bn-mini{position:relative;height:13px;display:inline-block}
.bn-mini .strike{position:absolute;left:-3px;right:-3px;top:50%;height:2px;margin-top:-1px;background:var(--danger);transform-origin:0 50%;border-radius:1px}
.bn-hint{font-size:12px;color:var(--text-3)}
@media (hover:none){.bn-kbdhint{display:none}}
kbd.bn-kbd{font:800 10px "JetBrains Mono",monospace;border:1px solid var(--border-strong);border-bottom-width:2px;border-radius:4px;padding:0 4px;color:var(--text-2)}
@media (prefers-reduced-motion: reduce){
  .bn-bob,.bn-flame,.bn-wisp,.bn-last,.bn-btn.primary.ready::after,.bn-shine,.bn-grid::before,.bn-grid::after,.bn-rping,.bn-scan,.bn-sweep{animation:none!important}
  .bn-wisp,.bn-rping,.bn-sweep,.bn-scan{display:none}
  .bn-cols span,.bn-rows span{transition:none}
}
`;

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const cellIdx = (x: number, y: number) => y * GRID + x;
const ELASTIC = { type: "spring", stiffness: 520, damping: 11, mass: 0.7 } as const;
const WRECK = { opacity: 0.45, rotate: -5, scale: 0.88, y: 2 };

type ShipKind = "mine" | "sunk" | "bad" | "preview" | "sel" | "ghost" | "enemy";
interface GridShip {
  p: ShipPlacement;
  kind: ShipKind;
  /** atraso da entrada (aleatório distribui um por vez; frota inimiga revelada um por vez) */
  delay?: number;
}
type ExitMode = "none" | "fade";

function Blocks({ n }: { n: number }) {
  return (
    <span className="bn-blocks" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <b key={i} />
      ))}
    </span>
  );
}

function HitMark() {
  return (
    <svg viewBox="0 0 20 20" className="bn-hit" aria-hidden="true">
      <path
        d="M3 3h3v3H3zM14 3h3v3h-3zM6 6h3v3H6zM11 6h3v3h-3zM8.5 8.5h3v3h-3zM6 11h3v3H6zM11 11h3v3h-3zM3 14h3v3H3zM14 14h3v3h-3z"
        fill="var(--danger)"
      />
    </svg>
  );
}

const OUTER: Variants = {
  exit: (mode: ExitMode) =>
    mode === "fade"
      ? { opacity: 0, scale: 0.6, transition: { duration: 0.22, ease: "easeIn" } }
      : { opacity: 0, transition: { duration: 0 } },
};

/** Um navio na grade. Camada de fora: posição (desliza). Camada de dentro: queda, giro, afundar. */
function ShipPiece({
  s,
  idx,
  reduced,
  rotFrom,
  sinking,
  sinkReveal,
}: {
  s: GridShip;
  idx: number;
  reduced: boolean;
  rotFrom: boolean;
  sinking: boolean;
  sinkReveal: boolean;
}) {
  const { p, kind } = s;
  const size = SHIP_SIZE[p.id];
  const wc = p.dir === "h" ? size : 1;
  const hc = p.dir === "v" ? size : 1;
  const pos = { x: `${(p.x / wc) * 100}%`, y: `${(p.y / hc) * 100}%` };
  const delay = s.delay ?? 0;
  const own = kind === "mine" || kind === "sel" || kind === "ghost";
  const origin =
    p.dir === "h" ? { originX: 0.5 / size, originY: 0.5 } : { originX: 0.5, originY: 0.5 / size };
  // giro: o navio vira em torno da proa (primeira casa)
  const fromRot = p.dir === "h" ? 90 : -90;

  let init: Record<string, number> | false = false;
  let anim: Record<string, number | number[]> = { opacity: 1, scale: 1, rotate: 0, y: 0, x: 0 };
  let tr: Record<string, unknown> = { duration: 0 };
  if (kind === "sunk") anim = { ...WRECK };
  if (kind === "enemy") anim = { opacity: 0.85, scale: 1, rotate: 0, y: 0 };
  if (!reduced) {
    if (own || kind === "preview" || kind === "bad") {
      if (rotFrom) {
        init = { rotate: fromRot };
        tr = { type: "spring", stiffness: 300, damping: 12 };
      } else if (kind === "preview" || kind === "bad") {
        init = kind === "bad" ? { x: -7, opacity: 1 } : { opacity: 0, scale: 0.9 };
        tr = { type: "spring", stiffness: 900, damping: kind === "bad" ? 7 : 30 };
      } else {
        init = { y: -28, scale: 1.22, opacity: 0, rotate: -9 };
        tr = {
          default: { type: "spring", stiffness: 420, damping: 19, delay },
          opacity: { duration: 0.12, delay },
          rotate: { type: "spring", stiffness: 190, damping: 4.5, delay },
        };
      }
    } else if (kind === "enemy") {
      init = { opacity: 0, scale: 0.4, y: 12, rotate: 8 };
      tr = { type: "spring", stiffness: 240, damping: 12, delay };
    } else if (kind === "sunk" && sinking) {
      const o0 = sinkReveal ? 0 : 1;
      init = { opacity: o0, rotate: 0, scale: 1, y: 0 };
      anim = {
        opacity: [o0, 1, 1, WRECK.opacity],
        rotate: [0, 0, -3, WRECK.rotate - 4, WRECK.rotate],
        scale: [1, 1, 0.97, WRECK.scale],
        y: [0, 0, 1, WRECK.y],
      };
      tr = {
        default: { duration: 2, delay: 0.42, ease: "easeInOut", times: [0, 0.06, 0.4, 1] },
        rotate: { duration: 2, delay: 0.42, ease: "easeInOut", times: [0, 0.06, 0.3, 0.75, 1] },
      };
    }
  }
  const bob = !reduced && (kind === "mine" || kind === "sel" || kind === "enemy");
  const z = kind === "preview" || kind === "bad" ? 3 : 1;

  return (
    <motion.div
      className={`bn-ship k-${kind}`}
      style={{ width: `${wc * 10}%`, height: `${hc * 10}%`, zIndex: z }}
      variants={OUTER}
      initial={pos}
      animate={pos}
      exit="exit"
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 34 }}
    >
      {!reduced && (kind === "mine" || kind === "sel") && !rotFrom && (
        <>
          {[0, 1].map((r) => (
            <motion.span
              key={r}
              className="bn-ripple"
              aria-hidden="true"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: [0.85, 1.35 + r * 0.2], opacity: [0.75, 0] }}
              transition={{ duration: 0.75, delay: delay + 0.12 + r * 0.18, ease: "easeOut" }}
            />
          ))}
        </>
      )}
      {!reduced && kind === "enemy" && (
        <motion.span
          className="bn-ping"
          aria-hidden="true"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: [0.5, 1.4], opacity: [0.9, 0] }}
          transition={{ duration: 0.8, delay, ease: "easeOut" }}
        />
      )}
      {!reduced && sinking && <SinkFx size={size} dir={p.dir} />}
      <motion.div
        key={kind === "bad" ? `b${idx}` : "in"}
        className="bn-shipin"
        style={origin}
        initial={init}
        animate={anim}
        transition={tr}
      >
        <span
          className={bob ? "bn-bob" : undefined}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            animationDelay: `${-idx * 0.7}s`,
          }}
        >
          <ShipSvg
            id={p.id}
            len={size}
            dir={p.dir}
            kind={kind === "ghost" ? "sel" : kind === "enemy" ? "mine" : kind}
          />
        </span>
      </motion.div>
    </motion.div>
  );
}

/** Bolhas e anéis de água subindo do navio que afunda. */
function SinkFx({ size, dir }: { size: number; dir: Dir }) {
  const n = 5 + size * 2;
  return (
    <span aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const along = 8 + ((i * 37) % 84);
        const left = dir === "h" ? along : 30 + ((i * 23) % 40);
        const top = dir === "h" ? 30 + ((i * 29) % 40) : along;
        return (
          <motion.span
            key={i}
            className="bn-bubble"
            style={{ left: `${left}%`, top: `${top}%` }}
            initial={{ y: 0, x: 0, opacity: 0, scale: 0.4 }}
            animate={{
              y: [0, -14 - (i % 4) * 9, -30 - (i % 3) * 12],
              x: [0, (i % 2 ? 3 : -3), (i % 2 ? -2 : 2)],
              opacity: [0, 1, 0],
              scale: [0.4, 1, 1.25],
            }}
            transition={{ duration: 1.2 + (i % 3) * 0.2, delay: 0.55 + i * 0.07, ease: "easeOut" }}
          />
        );
      })}
      {[0, 1].map((r) => (
        <motion.span
          key={`r${r}`}
          className="bn-ripple"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: [0.9, 1.5 + r * 0.3], opacity: [0.8, 0] }}
          transition={{ duration: 1, delay: 0.7 + r * 0.35, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}

/** Projétil em arco (vista de cima: cresce no meio do voo) com rastro e sombra no chão. */
function Projectile({
  shot,
  from,
  onLand,
}: {
  shot: ShotView;
  from: "below" | "above";
  onLand: () => void;
}) {
  const start = from === "below" ? [4.5, 11.5] : [10.6, -1.6];
  const sx = start[0]! - shot.x;
  const sy = start[1]! - shot.y;
  const len = Math.hypot(sx, sy) || 1;
  const nx = -sy / len;
  const ny = sx / len;
  const bulge = Math.min(2.2, len * 0.28) * (from === "below" ? 1 : -1);
  const N = 10;
  const xs: string[] = [];
  const ys: string[] = [];
  const sc: number[] = [];
  const shx: string[] = [];
  const shy: string[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const b = Math.sin(Math.PI * t) * bulge;
    const r = 1 - t;
    xs.push(`${(sx * r + nx * b) * 100}%`);
    ys.push(`${(sy * r + ny * b) * 100}%`);
    sc.push(1 + 1.5 * Math.sin(Math.PI * t));
    shx.push(`${sx * r * 100}%`);
    shy.push(`${sy * r * 100}%`);
  }
  const tr = { duration: 0.34, ease: "linear" as const };
  const style = { left: `${shot.x * 10}%`, top: `${shot.y * 10}%` };
  return (
    <>
      <motion.span
        className="bn-proj shadow"
        style={style}
        initial={{ x: shx[0]!, y: shy[0]!, opacity: 0 }}
        animate={{ x: shx, y: shy, opacity: [0, 0.45, 0.45] }}
        transition={tr}
      >
        <i />
      </motion.span>
      {[4, 3, 2, 1].map((k) => (
        <motion.span
          key={k}
          className="bn-proj trail"
          style={{ ...style, opacity: 0.62 - k * 0.12 }}
          initial={{ x: xs[0]!, y: ys[0]!, scale: sc[0]! * (1 - k * 0.16) }}
          animate={{ x: xs, y: ys, scale: sc.map((v) => v * (1 - k * 0.16)) }}
          transition={{ ...tr, delay: k * 0.022 }}
        >
          <i />
        </motion.span>
      ))}
      <motion.span
        className="bn-proj"
        style={style}
        initial={{ x: xs[0]!, y: ys[0]!, scale: sc[0]! }}
        animate={{ x: xs, y: ys, scale: sc }}
        transition={tr}
        onAnimationComplete={onLand}
      >
        <i />
      </motion.span>
    </>
  );
}

/** Explosão: clarão, bolas de fogo, onda de choque, faíscas, pedaços e fumaça. */
function Blast({ big }: { big: boolean }) {
  const k = big ? 1.45 : 1;
  const nSparks = big ? 16 : 11;
  const sparks = Array.from({ length: nSparks }, (_, i) => {
    const ang = (i / nSparks) * Math.PI * 2 + (i % 3) * 0.21;
    const d = (32 + (i % 4) * 11) * k;
    return { ang, d };
  });
  const debris = Array.from({ length: big ? 9 : 5 }, (_, i) => {
    const dir = i % 2 ? 1 : -1;
    return { dx: dir * (14 + ((i * 7) % 22)) * k, up: (22 + ((i * 11) % 18)) * k, rot: dir * (260 + i * 70) };
  });
  const balls = [
    { dx: 0, dy: 0, s: 2.3, c: FIRE },
    { dx: -9, dy: -6, s: 1.6, c: "var(--danger)" },
    { dx: 10, dy: -3, s: 1.7, c: SPARK },
    { dx: 3, dy: 9, s: 1.4, c: "var(--danger)" },
    ...(big
      ? [
          { dx: -14, dy: 8, s: 1.5, c: FIRE },
          { dx: 15, dy: 10, s: 1.3, c: "var(--danger)" },
        ]
      : []),
  ];
  return (
    <>
      <motion.span
        className="bn-shock"
        initial={{ scale: 0.2, opacity: 0.95 }}
        animate={{ scale: 3.4 * k, opacity: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      />
      {balls.map((b, i) => (
        <motion.span
          key={`b${i}`}
          className="bn-c"
          style={{ background: b.c }}
          initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
          animate={{
            scale: [0, b.s * k, b.s * k * 1.12],
            x: b.dx * k,
            y: [0, b.dy * k, b.dy * k - 6],
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 0.6, delay: i * 0.035, ease: "easeOut", times: [0, 0.35, 1] }}
        />
      ))}
      {big && (
        <motion.span
          className="bn-c"
          style={{ background: FIRE }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 3.2, 3.4], opacity: [1, 1, 0] }}
          transition={{ duration: 0.55, delay: 0.26, times: [0, 0.4, 1] }}
        />
      )}
      <motion.span
        className="bn-flash"
        initial={{ scale: 0.2, opacity: 1 }}
        animate={{ scale: 2.4 * k, opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      />
      {sparks.map((s, i) => (
        <motion.span
          key={`s${i}`}
          className="bn-spark"
          style={{
            rotate: (s.ang * 180) / Math.PI + 90,
            background: i % 3 === 0 ? "#fff" : SPARK,
          }}
          initial={{ x: 0, y: 0, opacity: 1, scaleY: 1.2 }}
          animate={{ x: Math.cos(s.ang) * s.d, y: Math.sin(s.ang) * s.d, opacity: 0, scaleY: 0.25 }}
          transition={{ duration: 0.42 + (i % 3) * 0.08, ease: [0.1, 0.8, 0.3, 1] }}
        />
      ))}
      {debris.map((d, i) => (
        <motion.span
          key={`d${i}`}
          className="bn-debris"
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{
            x: [0, d.dx * 0.6, d.dx],
            y: [0, -d.up, 14],
            rotate: d.rot,
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 0.85, ease: "linear", times: [0, 0.4, 1] }}
        />
      ))}
      {Array.from({ length: big ? 7 : 4 }, (_, i) => (
        <motion.span
          key={`m${i}`}
          className="bn-smoke"
          initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
          animate={{
            x: ((i % 3) - 1) * 7 * k,
            y: -22 - i * 8 * k,
            scale: 1.3 + i * 0.22 * k,
            opacity: [0, 0.6, 0],
          }}
          transition={{ duration: 1.35, delay: 0.14 + i * 0.1, ease: "easeOut" }}
        />
      ))}
    </>
  );
}

/** Splash na água: coluna de espuma, gotas e ondas concêntricas. */
function Splash() {
  return (
    <>
      <motion.span
        className="bn-foam"
        initial={{ scale: 0, opacity: 0.9 }}
        animate={{ scale: [0, 1.4, 0.6], opacity: [0.9, 0.7, 0] }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
      {Array.from({ length: 11 }, (_, i) => {
        const a = -Math.PI / 2 + ((i - 5) / 5) * 1.2;
        const d = 10 + (i % 3) * 7;
        return (
          <motion.span
            key={`d${i}`}
            className="bn-drop"
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: [0, Math.cos(a) * d, Math.cos(a) * d * 1.5],
              y: [0, Math.sin(a) * (d + 14), 10],
              opacity: [1, 1, 0],
              scale: [1, 1.2, 0.6],
            }}
            transition={{ duration: 0.7, ease: "easeOut", times: [0, 0.45, 1] }}
          />
        );
      })}
      {[0, 0.11, 0.24, 0.4].map((d, i) => (
        <motion.span
          key={`r${d}`}
          className="bn-ring"
          initial={{ scale: 0.2, opacity: 0.95 }}
          animate={{ scale: 2 + i * 0.45, opacity: 0 }}
          transition={{ duration: 0.8, delay: d, ease: "easeOut" }}
        />
      ))}
    </>
  );
}

function Radar() {
  return (
    <div className="bn-radar" aria-hidden="true">
      {[30, 60, 90, 120].map((r) => (
        <span key={r} className="rg" style={{ width: `${r}%`, height: `${r}%` }} />
      ))}
      <span className="ax" style={{ left: "50%", top: 0, bottom: 0, width: 1 }} />
      <span className="ax" style={{ top: "50%", left: 0, right: 0, height: 1 }} />
      <span className="bn-rping" />
      <div className="bn-sweep">
        <i />
        <i />
        <i />
        <b />
      </div>
    </div>
  );
}

interface Reticle {
  x: number;
  y: number;
  locked: boolean;
}

function ReticleView({ r, reduced }: { r: Reticle; reduced: boolean }) {
  const spring = reduced
    ? { duration: 0 }
    : ({ type: "spring", stiffness: 650, damping: 36 } as const);
  return (
    <>
      <motion.span
        className="bn-xh row"
        aria-hidden="true"
        initial={false}
        animate={{ y: `${r.y * 100}%` }}
        transition={spring}
      />
      <motion.span
        className="bn-xh col"
        aria-hidden="true"
        initial={false}
        animate={{ x: `${r.x * 100}%` }}
        transition={spring}
      />
      <motion.span
        className={`bn-ret${r.locked ? " lock" : ""}`}
        aria-hidden="true"
        initial={false}
        animate={{ x: `${r.x * 100}%`, y: `${r.y * 100}%` }}
        transition={spring}
      >
        <motion.span
          key={r.locked ? "lk" : "free"}
          className="bn-retin"
          initial={r.locked && !reduced ? { scale: 1.8, rotate: 45 } : false}
          animate={
            reduced
              ? { scale: 1 }
              : r.locked
                ? { scale: [1.8, 0.74, 0.88], rotate: [45, 0, 0] }
                : { scale: [1, 1.1, 1], rotate: 0 }
          }
          transition={
            reduced
              ? { duration: 0 }
              : r.locked
                ? { duration: 0.22, ease: "easeOut" }
                : { duration: 1.1, repeat: Infinity, ease: "easeInOut" }
          }
        >
          <i className="c c1" />
          <i className="c c2" />
          <i className="c c3" />
          <i className="c c4" />
          <b className="dot" />
        </motion.span>
        {r.locked && !reduced && (
          <motion.span
            className="bn-lockring"
            initial={{ scale: 2.4, opacity: 0 }}
            animate={{ scale: [2.4, 0.9, 1.6], opacity: [0, 1, 0] }}
            transition={{ duration: 0.36, times: [0, 0.55, 1] }}
          />
        )}
        <span className={`tag${r.x >= 8 ? " l" : ""}${r.locked ? " lk" : ""}`}>
          {cellLabel(r.x, r.y)}
        </span>
      </motion.span>
    </>
  );
}

interface GridProps {
  label: string;
  shots: ShotView[];
  ships: GridShip[];
  onCell?: ((x: number, y: number) => void) | undefined;
  onHover?: ((x: number | null, y: number | null) => void) | undefined;
  cellLabel: (x: number, y: number, shot?: ShotView) => string;
  disabledCell: (x: number, y: number) => boolean;
  fresh: ShotView | null;
  freshKey: number;
  reduced: boolean;
  sweep?: boolean | undefined;
  scan?: boolean | undefined;
  /** de onde vem o projétil: meus tiros saem de baixo; os do adversário chegam de cima */
  from?: "below" | "above" | undefined;
  onLand?: ((s: ShotView) => void) | undefined;
  reticle?: Reticle | null | undefined;
  /** o navio afundado aparece só quando o projétil chega (grade do adversário) */
  sinkReveal?: boolean | undefined;
  sunkCells?: Set<number> | undefined;
  lastCell?: number | null | undefined;
  flashKey?: number | undefined;
  exitMode?: ExitMode | undefined;
  roll?: number | undefined;
}

function Grid({
  label,
  shots,
  ships,
  onCell,
  onHover,
  cellLabel: lab,
  disabledCell,
  fresh,
  freshKey,
  reduced,
  sweep,
  scan,
  from = "below",
  onLand,
  reticle,
  sinkReveal,
  sunkCells,
  lastCell,
  flashKey,
  exitMode = "none",
  roll = 0,
}: GridProps) {
  const byCell = useMemo(() => {
    const m = new Map<number, ShotView>();
    for (const s of shots) m.set(cellIdx(s.x, s.y), s);
    return m;
  }, [shots]);
  const [landedKey, setLandedKey] = useState<number | undefined>();
  const landed = reduced || landedKey === freshKey;
  const gridRef = useRef<HTMLDivElement | null>(null);

  // direção de cada navio no último render: se mudou, o novo nasce girando
  const prevDirs = useRef(new Map<string, Dir>());
  const dirKey = (s: GridShip) =>
    s.kind === "preview" || s.kind === "bad" ? `pv:${s.p.id}` : `${roll}:${s.p.id}:${s.kind === "sunk" || s.kind === "enemy" ? s.kind : "own"}`;
  useEffect(() => {
    const m = new Map<string, Dir>();
    for (const s of ships) m.set(dirKey(s), s.p.dir);
    prevDirs.current = m;
  });

  const onKey = (e: ReactKeyboardEvent<HTMLButtonElement>, x: number, y: number) => {
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    const nx = Math.max(0, Math.min(GRID - 1, x + v[0]));
    const ny = Math.max(0, Math.min(GRID - 1, y + v[1]));
    const el = gridRef.current?.querySelector<HTMLButtonElement>(`[data-c="${nx}-${ny}"]`);
    el?.focus();
    onHover?.(nx, ny);
  };

  const sinkingShip = fresh && fresh.result === "sunk" ? (fresh.ship ?? null) : null;

  return (
    <div className="bn-gridwrap">
      <span />
      <div className="bn-cols" aria-hidden="true">
        {COLS.map((c, i) => (
          <span key={c} className={reticle && reticle.x === i ? "on" : undefined}>
            {c}
          </span>
        ))}
      </div>
      <div className="bn-rows" aria-hidden="true">
        {Array.from({ length: GRID }, (_, i) => (
          <span key={i} className={reticle && reticle.y === i ? "on" : undefined}>
            {i + 1}
          </span>
        ))}
      </div>
      <div
        ref={gridRef}
        className="bn-grid"
        role="grid"
        aria-label={label}
        onMouseLeave={() => onHover?.(null, null)}
      >
        {sweep && !reduced && <Radar />}
        {scan && !reduced && <div className="bn-scan" aria-hidden="true" />}
        {flashKey !== undefined && !reduced && (
          <motion.span
            key={`tf${flashKey}`}
            className="bn-tflash"
            aria-hidden="true"
            initial={{ opacity: 1, scale: 1.03 }}
            animate={{ opacity: [1, 0.2, 0.8, 0], scale: 1 }}
            transition={{ duration: 0.9 }}
          />
        )}
        <AnimatePresence custom={exitMode} initial={!reduced}>
          {ships.map((s, i) => {
            const dk = dirKey(s);
            const before = prevDirs.current.get(dk);
            const rotFrom = before !== undefined && before !== s.p.dir;
            const key =
              s.kind === "preview" || s.kind === "bad"
                ? `pv-${s.p.id}-${s.p.dir}`
                : `${dk}-${s.p.dir}`;
            return (
              <ShipPiece
                key={key}
                s={s}
                idx={s.kind === "bad" ? freshKey : i}
                reduced={reduced}
                rotFrom={rotFrom}
                sinking={s.kind === "sunk" && sinkingShip === s.p.id}
                sinkReveal={!!sinkReveal}
              />
            );
          })}
        </AnimatePresence>
        {reticle && <ReticleView r={reticle} reduced={reduced} />}
        {fresh && !reduced && !landed && (
          <Projectile
            key={`p${freshKey}`}
            shot={fresh}
            from={from}
            onLand={() => {
              setLandedKey(freshKey);
              onLand?.(fresh);
            }}
          />
        )}
        {fresh && !reduced && landed && (
          <div
            key={`fx${freshKey}`}
            className="bn-fx"
            aria-hidden="true"
            style={{ left: `${fresh.x * 10}%`, top: `${fresh.y * 10}%` }}
          >
            {fresh.result === "miss" ? <Splash /> : <Blast big={fresh.result === "sunk"} />}
          </div>
        )}
        {Array.from({ length: GRID * GRID }, (_, i) => {
          const x = i % GRID;
          const y = Math.floor(i / GRID);
          const shot = byCell.get(i);
          const isFresh = !!fresh && fresh.x === x && fresh.y === y;
          const disabled = disabledCell(x, y);
          const show = shot && (!isFresh || landed);
          const isHit = show && shot.result !== "miss";
          const wreck = !!sunkCells?.has(i);
          return (
            <button
              key={i}
              type="button"
              role="gridcell"
              data-c={`${x}-${y}`}
              className={`bn-cell${isHit ? " hit" : ""}`}
              disabled={disabled}
              aria-label={lab(x, y, shot)}
              onClick={() => onCell?.(x, y)}
              onMouseEnter={() => onHover?.(x, y)}
              onFocus={() => onHover?.(x, y)}
              onKeyDown={(e) => onKey(e, x, y)}
            >
              {show && (
                <span className="bn-mark" key={isFresh ? `f${freshKey}` : "s"}>
                  {shot.result === "miss" ? (
                    <motion.span
                      className="bn-miss"
                      initial={isFresh && !reduced ? { scale: 0, opacity: 0 } : false}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 12, delay: 0.25 }}
                    />
                  ) : (
                    <>
                      {!wreck && !reduced && (
                        <>
                          <span className="bn-flame" style={{ animationDelay: `${-(i % 7) * 0.13}s` }} />
                          <span className="bn-wisp" style={{ animationDelay: `${-(i % 5) * 0.37}s` }} />
                        </>
                      )}
                      <motion.span
                        style={{
                          display: "flex",
                          width: "100%",
                          height: "100%",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                        initial={
                          isFresh && !reduced ? { scale: 2.8, rotate: 60, opacity: 0 } : false
                        }
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 600, damping: 13, delay: 0.08 }}
                      >
                        <HitMark />
                      </motion.span>
                    </>
                  )}
                  {lastCell === i && (
                    <span className={`bn-last${from === "above" ? " in" : ""}`} />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Número que troca rolando (contador de navios). */
function Num({ n, reduced, delay = 0 }: { n: number; reduced: boolean; delay?: number }) {
  return (
    <span className="bn-num" aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={n}
          initial={reduced ? false : { y: "-110%", opacity: 0, scale: 1.6 }}
          animate={{ y: "0%", opacity: 1, scale: 1 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { y: "110%", opacity: 0 }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 16, delay }}
        >
          {n}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Mini frota: cada navio afundado tomba, apaga e ganha um risco. */
function FleetRow({ sunk, reduced }: { sunk: Set<ShipId>; reduced: boolean }) {
  return (
    <span className="bn-fleetrow" aria-hidden="true">
      {FLEET.map((f) => {
        const d = sunk.has(f.id);
        return (
          <motion.span
            key={f.id}
            className="bn-mini"
            style={{ width: f.size * 11 }}
            initial={false}
            animate={
              d
                ? reduced
                  ? { opacity: 0.4 }
                  : { rotate: -9, y: 2, opacity: 0.4, scale: [1.4, 0.9] }
                : { rotate: 0, y: 0, opacity: 1, scale: 1 }
            }
            transition={reduced ? { duration: 0 } : { duration: 0.55, ease: "easeOut", delay: 0.45 }}
          >
            <ShipSvg id={f.id} len={f.size} dir="h" kind={d ? "sunk" : "mine"} />
            {d && (
              <motion.b
                className="strike"
                initial={reduced ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.7, duration: 0.3 }}
              />
            )}
          </motion.span>
        );
      })}
    </span>
  );
}

function SunkBanner({
  word,
  ship,
  mine,
  compact,
  reduced,
}: {
  word: string;
  ship: string;
  mine: boolean;
  compact?: boolean;
  reduced: boolean;
}) {
  const delay = reduced ? 0 : 0.36;
  return (
    <motion.div
      className={`bn-sunkbn${mine ? "" : " them"}${compact ? " compact" : ""}`}
      role="status"
      style={{ x: "-50%", y: "-50%" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.7, transition: { duration: 0.2 } }}
      transition={{ delay, duration: 0.05 }}
    >
      <span className="sr-only">
        {word} {ship}
      </span>
      {!reduced && (
        <span className="bn-rays" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <motion.i
              key={i}
              style={{ rotate: i * 30 + 15 }}
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{ scaleY: [0, 1, 0.5], opacity: [0, 1, 0] }}
              transition={{ duration: 0.75, delay: delay + 0.05, ease: "easeOut" }}
            />
          ))}
        </span>
      )}
      <span className="big" aria-hidden="true">
        {Array.from(word).map((c, i) => (
          <motion.span
            key={i}
            initial={reduced ? false : { scale: 0, y: -34, rotate: i % 2 ? 16 : -16, opacity: 0 }}
            animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 700, damping: 12, delay: delay + i * 0.045 }
            }
          >
            {c}
          </motion.span>
        ))}
      </span>
      <motion.span
        className="sub"
        aria-hidden="true"
        initial={reduced ? false : { scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={
          reduced ? { duration: 0 } : { delay: delay + 0.38, type: "spring", stiffness: 500, damping: 18 }
        }
      >
        {ship}
      </motion.span>
    </motion.div>
  );
}

function Btn(props: {
  onClick: () => void;
  children: ReactNode;
  icon?: ReactNode;
  primary?: boolean;
  ready?: boolean;
  disabled?: boolean;
  label?: string;
  reduced: boolean;
}) {
  const live = !props.reduced && !props.disabled;
  return (
    <motion.button
      type="button"
      className={`bn-btn${props.primary ? " primary" : ""}${props.ready ? " ready" : ""}`}
      onClick={props.onClick}
      disabled={!!props.disabled}
      {...(props.label ? { "aria-label": props.label } : {})}
      whileHover={live ? { y: -2, scale: 1.03 } : {}}
      whileTap={live ? { scale: 0.84, y: 2 } : {}}
      transition={ELASTIC}
    >
      {props.ready && !props.reduced && (
        <span className="bn-shinebox" aria-hidden="true">
          <span className="bn-shine" />
        </span>
      )}
      {props.icon && (
        <span className="ic" aria-hidden="true">
          {props.icon}
        </span>
      )}
      <span style={{ position: "relative" }}>{props.children}</span>
    </motion.button>
  );
}

export function Board({ view, seat, canAct, onMove }: BoardProps<NavalView, NavalMove>) {
  const { t } = useTranslation();
  const reduced = !!useReducedMotion();
  const shipName = (id: ShipId) => t(`batalhaNaval.ships.${id}`);

  // ---------- posicionamento ----------
  const [draft, setDraft] = useState<ShipPlacement[]>([]);
  const [sel, setSel] = useState<ShipId | null>("porta-avioes");
  const [dir, setDir] = useState<Dir>("h");
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [roll, setRoll] = useState(0);
  const [rotCount, setRotCount] = useState(0);
  const [clearCount, setClearCount] = useState(0);
  const [bump, setBump] = useState(0);
  const exitRef = useRef<ExitMode>("none");
  const dropDelayRef = useRef(false);

  const buzz = (p: number | number[]) => {
    try {
      if (!reduced && typeof navigator !== "undefined" && "vibrate" in navigator)
        navigator.vibrate?.(p);
    } catch {
      /* sem vibração */
    }
  };

  const placeAt = (x: number, y: number) => {
    exitRef.current = "none";
    dropDelayRef.current = false;
    // toque num navio já posto: pega ele de volta
    const hitShip = draft.find((p) => shipCells(p).some(([cx, cy]) => cx === x && cy === y));
    if (hitShip && (!sel || hitShip.id !== sel)) {
      setSel(hitShip.id);
      setDir(hitShip.dir);
      return;
    }
    if (!sel) return;
    const size = SHIP_SIZE[sel];
    const p: ShipPlacement = {
      id: sel,
      x: dir === "h" ? Math.min(x, GRID - size) : x,
      y: dir === "v" ? Math.min(y, GRID - size) : y,
      dir,
    };
    const rest = draft.filter((d) => d.id !== sel);
    if (shipProblem(p, rest)) {
      setBump((b) => b + 1);
      buzz(30);
      return;
    }
    const next = [...rest, p];
    setDraft(next);
    buzz(12);
    const missing = FLEET.find((f) => !next.some((d) => d.id === f.id));
    setSel(missing ? missing.id : null);
  };

  const rotate = () => {
    exitRef.current = "none";
    dropDelayRef.current = false;
    setRotCount((c) => c + 1);
    const nd: Dir = dir === "h" ? "v" : "h";
    setDir(nd);
    if (sel) {
      const cur = draft.find((d) => d.id === sel);
      if (cur) {
        const size = SHIP_SIZE[sel];
        const p: ShipPlacement = {
          ...cur,
          dir: nd,
          x: nd === "h" ? Math.min(cur.x, GRID - size) : cur.x,
          y: nd === "v" ? Math.min(cur.y, GRID - size) : cur.y,
        };
        if (
          !shipProblem(
            p,
            draft.filter((d) => d.id !== sel),
          )
        )
          setDraft(draft.map((d) => (d.id === sel ? p : d)));
      }
    }
  };

  const randomize = () => {
    exitRef.current = "fade";
    dropDelayRef.current = true;
    const r = roll + 1;
    setRoll(r);
    setDraft(randomFleet(createRng(`board|${view.moveNo}|${r}|${draft.length}`)));
    setSel(null);
    buzz([10, 30, 10, 30, 10]);
  };

  const clear = () => {
    exitRef.current = "fade";
    dropDelayRef.current = false;
    setClearCount((c) => c + 1);
    setDraft([]);
    setSel("porta-avioes");
  };

  useEffect(() => {
    if (view.phase !== "setup" || view.myFleet) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "r" || e.key === "R") rotate();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  // ---------- batalha: animação do último tiro ----------
  const [fx, setFx] = useState<{ key: number; by: Seat; shot: ShotView } | null>(null);
  const lastSeen = useRef(view.moveNo);
  const shake = useAnimationControls();
  const [aim, setAim] = useState<[number, number] | null>(null);
  const [lock, setLock] = useState<{ x: number; y: number } | null>(null);
  const lockRef = useRef(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((h) => window.clearTimeout(h)), []);

  useLayoutEffect(() => {
    if (view.moveNo === lastSeen.current) return;
    lastSeen.current = view.moveNo;
    lockRef.current = false;
    setLock(null);
    const ls = view.lastShot;
    if (!ls) return;
    setFx({ key: view.moveNo, by: ls.by, shot: ls });
    const key = view.moveNo;
    timers.current.push(
      window.setTimeout(
        () => setFx((f) => (f && f.key === key ? null : f)),
        ls.result === "sunk" ? 2600 : 1500,
      ),
    );
  }, [view.moveNo, view.lastShot]);

  const onLand = (s: ShotView, mine: boolean) => {
    if (reduced || s.result === "miss") return;
    const big = s.result === "sunk";
    const a = big ? 11 : 6;
    buzz(big ? (mine ? [60, 40, 90] : [40, 40, 120]) : 25);
    void shake.start({
      x: [0, -a, a * 0.85, -a * 0.6, a * 0.4, -a * 0.2, 0],
      y: [0, a * 0.5, -a * 0.45, a * 0.3, -a * 0.15, 0, 0],
      rotate: big ? [0, -0.7, 0.6, -0.4, 0.2, 0, 0] : 0,
      transition: { duration: big ? 0.6 : 0.36, ease: "easeOut" },
    });
  };

  const turnPill = (mine: boolean) => (
    <motion.span
      key={mine ? "me" : "them"}
      role="status"
      className={`bn-pill${mine ? " on" : ""}`}
      initial={reduced ? false : { scale: 0.4, rotate: -8, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 13 }}
    >
      <motion.span
        className="dot"
        animate={reduced ? {} : mine ? { opacity: [1, 0.2, 1], scale: [1, 1.4, 1] } : { opacity: [1, 0.4, 1] }}
        transition={{ duration: mine ? 0.8 : 1.6, repeat: Infinity }}
      />
      {mine ? t("batalhaNaval.board.yourTurn") : t("batalhaNaval.board.opponentTurn")}
    </motion.span>
  );

  // ---------- fase de posicionamento ----------
  if (view.phase === "setup") {
    if (view.myFleet) {
      return (
        <div className="bn-root">
          <style>{CSS}</style>
          <div className="bn-bar">
            <span className="bn-pill">
              <motion.span
                className="dot"
                animate={reduced ? {} : { opacity: [1, 0.2, 1] }}
                transition={{ duration: 0.9, repeat: Infinity }}
              />
              {t("batalhaNaval.board.waitingOpponent")}
            </span>
          </div>
          <div className="bn-side" style={{ maxWidth: 420, width: "100%", margin: "0 auto" }}>
            <div className="bn-title">{t("batalhaNaval.board.myFleet")}</div>
            <Grid
              label={t("batalhaNaval.board.myFleet")}
              shots={[]}
              ships={view.myFleet.map((p, i) => ({ p, kind: "mine" as const, delay: i * 0.1 }))}
              cellLabel={(x, y) => t("batalhaNaval.board.cell", { cell: cellLabel(x, y) })}
              disabledCell={() => true}
              fresh={null}
              freshKey={0}
              reduced={reduced}
              sweep
            />
          </div>
        </div>
      );
    }
    let preview: { p: ShipPlacement; bad: string | null } | null = null;
    if (sel && hover) {
      const size = SHIP_SIZE[sel];
      const p: ShipPlacement = {
        id: sel,
        x: dir === "h" ? Math.min(hover[0], GRID - size) : hover[0],
        y: dir === "v" ? Math.min(hover[1], GRID - size) : hover[1],
        dir,
      };
      preview = {
        p,
        bad: shipProblem(
          p,
          draft.filter((d) => d.id !== sel),
        ),
      };
    }
    const complete = validateFleet(draft) === null;
    const order = new Map(FLEET.map((f, i) => [f.id, i]));
    const ships: GridShip[] = draft.map((p) => ({
      p,
      kind: p.id === sel ? (preview ? "ghost" : "sel") : "mine",
      delay: dropDelayRef.current ? (order.get(p.id) ?? 0) * 0.09 : 0,
    }));
    if (preview) ships.push({ p: preview.p, kind: preview.bad ? "bad" : "preview" });
    return (
      <div className="bn-root">
        <style>{CSS}</style>
        <div className="bn-bar">
          <h3 style={{ fontSize: 24 }}>{t("batalhaNaval.board.setupTitle")}</h3>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            {view.placed[other(seat)] && (
              <motion.span
                className="bn-pill"
                initial={reduced ? false : { scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={ELASTIC}
              >
                {t("batalhaNaval.board.opponentReady")}
              </motion.span>
            )}
            <span className="bn-count" style={{ marginTop: 0 }} aria-live="polite">
              <span className="sr-only">
                {t("batalhaNaval.board.placedCount", { n: draft.length, total: FLEET.length })}
              </span>
              <Num n={draft.length} reduced={reduced} />
              <span className="bn-of" aria-hidden="true">
                /{FLEET.length}
              </span>
              <span className="bn-countlbl" aria-hidden="true">
                {t("batalhaNaval.board.placedLabel")}
              </span>
            </span>
          </span>
        </div>
        <p className="bn-hint">
          {t("batalhaNaval.board.setupHint")}{" "}
          <span className="bn-kbdhint">
            <kbd className="bn-kbd">R</kbd> {t("batalhaNaval.board.rotate").toLowerCase()}
          </span>
        </p>
        <div className="bn-ships" role="group" aria-label={t("batalhaNaval.board.myFleet")}>
          {FLEET.map((f) => {
            const done = draft.some((d) => d.id === f.id);
            const on = sel === f.id;
            return (
              <motion.button
                key={f.id}
                type="button"
                className={`bn-chip${done && !on ? " done" : ""}`}
                aria-pressed={on}
                onClick={() => {
                  exitRef.current = "none";
                  setSel(f.id);
                  const cur = draft.find((d) => d.id === f.id);
                  if (cur) setDir(cur.dir);
                }}
                whileTap={reduced ? {} : { scale: 0.86 }}
                animate={on && !reduced ? { y: -3 } : { y: 0 }}
                transition={ELASTIC}
              >
                <Blocks n={f.size} />
                {shipName(f.id)}
                <AnimatePresence initial={false}>
                  {done && (
                    <motion.span
                      className="ok"
                      initial={reduced ? false : { scale: 0, rotate: -90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, opacity: 0, transition: { duration: 0.12 } }}
                      transition={ELASTIC}
                    >
                      <Check weight="bold" />
                    </motion.span>
                  )}
                </AnimatePresence>
                {on && (
                  <motion.span
                    className="bn-chipbar"
                    {...(reduced ? {} : { layoutId: "bn-chipbar" })}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>
        <div style={{ maxWidth: 460, width: "100%", margin: "0 auto" }}>
          <Grid
            label={t("batalhaNaval.board.myFleet")}
            shots={[]}
            ships={ships}
            onCell={placeAt}
            onHover={(x, y) => setHover(x === null || y === null ? null : [x, y])}
            cellLabel={(x, y) => {
              const on = draft.find((p) => shipCells(p).some(([cx, cy]) => cx === x && cy === y));
              if (on)
                return t("batalhaNaval.board.cellShip", {
                  cell: cellLabel(x, y),
                  ship: shipName(on.id),
                });
              return sel
                ? t("batalhaNaval.board.placeAt", { ship: shipName(sel), cell: cellLabel(x, y) })
                : t("batalhaNaval.board.cell", { cell: cellLabel(x, y) });
            }}
            disabledCell={() => !canAct}
            fresh={null}
            freshKey={bump}
            reduced={reduced}
            exitMode={exitRef.current}
            roll={roll}
          />
          <div
            className="bn-hint"
            style={{
              minHeight: 18,
              marginTop: 6,
              color: preview?.bad ? "var(--danger)" : undefined,
            }}
            aria-live="polite"
          >
            {preview?.bad
              ? t(`batalhaNaval.board.errors.${preview.bad}`)
              : sel
                ? t("batalhaNaval.board.selected", { ship: shipName(sel) })
                : ""}
          </div>
        </div>
        <div className="bn-toolbar">
          <Btn
            reduced={reduced}
            onClick={rotate}
            label={`${t("batalhaNaval.board.rotate")}: ${dir === "h" ? t("batalhaNaval.board.vertical") : t("batalhaNaval.board.horizontal")}`}
            icon={
              <motion.span
                style={{ display: "inline-flex" }}
                animate={{ rotate: rotCount * 90 }}
                transition={reduced ? { duration: 0 } : ELASTIC}
              >
                <ArrowClockwise weight="bold" />
              </motion.span>
            }
          >
            {t("batalhaNaval.board.rotate")}
          </Btn>
          <Btn
            reduced={reduced}
            onClick={randomize}
            icon={
              <motion.span
                key={roll}
                style={{ display: "inline-flex" }}
                initial={reduced || roll === 0 ? false : { rotate: -35, scale: 1.5, x: -3 }}
                animate={{ rotate: 0, scale: 1, x: 0 }}
                transition={ELASTIC}
              >
                <Shuffle weight="bold" />
              </motion.span>
            }
          >
            {t("batalhaNaval.board.random")}
          </Btn>
          <Btn
            reduced={reduced}
            onClick={clear}
            disabled={!draft.length}
            icon={
              <motion.span
                key={clearCount}
                style={{ display: "inline-flex" }}
                initial={reduced || clearCount === 0 ? false : { x: -6, rotate: -25 }}
                animate={{ x: 0, rotate: 0 }}
                transition={ELASTIC}
              >
                <Eraser weight="bold" />
              </motion.span>
            }
          >
            {t("batalhaNaval.board.clear")}
          </Btn>
          <div style={{ flex: 1 }} />
          <Btn
            reduced={reduced}
            primary
            ready={complete && canAct}
            disabled={!complete || !canAct}
            onClick={() => {
              if (complete) {
                buzz([20, 40, 20]);
                onMove({ type: "place", ships: draft });
              }
            }}
            icon={
              <motion.span
                style={{ display: "inline-flex", originY: 0.1 }}
                animate={complete && !reduced ? { rotate: [-14, 14, -14] } : { rotate: 0 }}
                transition={
                  complete && !reduced
                    ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0.2 }
                }
              >
                <Anchor weight="bold" />
              </motion.span>
            }
          >
            {t("batalhaNaval.board.confirm")}
          </Btn>
        </div>
      </div>
    );
  }

  // ---------- batalha ----------
  const myTurn = canAct && view.turn === seat && !view.result;
  const shotSet = new Set(view.myShots.map((s) => cellIdx(s.x, s.y)));
  const sunkEnemyIds = new Set(view.sunkEnemy.map((p) => p.id));
  const sunkMine = new Set(view.sunkMine);
  const hits = view.myShots.filter((s) => s.result !== "miss").length;
  const revealOrder = (view.opponentFleet ?? []).filter((p) => !sunkEnemyIds.has(p.id));
  const enemyShips: GridShip[] = [
    ...view.sunkEnemy.map((p) => ({ p, kind: "sunk" as const })),
    ...revealOrder.map((p, i) => ({ p, kind: "enemy" as const, delay: 0.7 + i * 0.55 })),
  ];
  const myShips: GridShip[] = (view.myFleet ?? []).map((p, i) => ({
    p,
    kind: sunkMine.has(p.id) ? "sunk" : "mine",
    delay: i * 0.08,
  }));
  const enemySunkCells = new Set<number>();
  for (const p of view.sunkEnemy) for (const [x, y] of shipCells(p)) enemySunkCells.add(cellIdx(x, y));
  const mySunkCells = new Set<number>();
  for (const p of view.myFleet ?? [])
    if (sunkMine.has(p.id)) for (const [x, y] of shipCells(p)) mySunkCells.add(cellIdx(x, y));
  const myFx = fx && fx.by === seat ? fx : null;
  const theirFx = fx && fx.by !== seat ? fx : null;
  const lastMine = view.myShots.length ? view.myShots[view.myShots.length - 1]! : null;
  const lastIn = view.incoming.length ? view.incoming[view.incoming.length - 1]! : null;

  const fire = (x: number, y: number) => {
    if (!myTurn || shotSet.has(cellIdx(x, y)) || lockRef.current) return;
    if (reduced) {
      onMove({ type: "fire", x, y });
      return;
    }
    lockRef.current = true;
    setLock({ x, y });
    buzz(8);
    timers.current.push(
      window.setTimeout(() => onMove({ type: "fire", x, y }), 240),
      // segurança: se a jogada não voltar, destrava a mira
      window.setTimeout(() => {
        lockRef.current = false;
        setLock(null);
      }, 3000),
    );
  };
  const reticle: Reticle | null = !myTurn
    ? null
    : lock
      ? { x: lock.x, y: lock.y, locked: true }
      : aim
        ? { x: aim[0], y: aim[1], locked: false }
        : null;

  const banner = (f: NonNullable<typeof fx>) => {
    const mine = f.by === seat;
    const r = f.shot.result;
    const text =
      r === "miss"
        ? mine
          ? t("batalhaNaval.board.miss")
          : t("batalhaNaval.board.theyMiss")
        : mine
          ? t("batalhaNaval.board.hit")
          : t("batalhaNaval.board.theyHit");
    const color = r === "miss" ? "var(--text-2)" : mine ? "var(--lime-text)" : "var(--text)";
    return (
      <motion.div
        key={f.key}
        className="bn-banner"
        role="status"
        style={{ color, x: "-50%", y: "-50%" }}
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 2.4, rotate: -14 }}
        animate={{ opacity: 1, scale: 1, rotate: r === "miss" ? 0 : -4 }}
        exit={{ opacity: 0, scale: reduced ? 1 : 0.8, y: reduced ? "-50%" : "-80%" }}
        transition={
          reduced ? { duration: 0 } : { type: "spring", stiffness: 650, damping: 15, delay: 0.38 }
        }
      >
        {text}
      </motion.div>
    );
  };
  const fxBanner = (f: NonNullable<typeof fx>, compact: boolean) =>
    f.shot.result === "sunk" && f.shot.ship ? (
      <SunkBanner
        key={`s${f.key}`}
        word={t("batalhaNaval.board.sunkBig")}
        ship={
          f.by === seat
            ? shipName(f.shot.ship)
            : t("batalhaNaval.board.theySunkSub", { ship: shipName(f.shot.ship) })
        }
        mine={f.by === seat}
        compact={compact}
        reduced={reduced}
      />
    ) : (
      banner(f)
    );

  const enemyLeft = FLEET.length - sunkEnemyIds.size;
  const mineLeft = FLEET.length - sunkMine.size;

  return (
    <motion.div className="bn-root" animate={shake}>
      <style>{CSS}</style>
      <div className="bn-bar">
        {view.result ? (
          <motion.span
            className={`bn-pill${view.result.winner === seat ? " on" : ""}`}
            initial={reduced ? false : { scale: 0.3, rotate: -10 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={reduced ? { duration: 0 } : ELASTIC}
            style={
              view.result.winner === seat
                ? {}
                : { borderColor: "var(--danger)", color: "var(--danger)" }
            }
          >
            {view.result.winner === seat
              ? t("batalhaNaval.board.win")
              : t("batalhaNaval.board.loss")}{" "}
            ·{" "}
            {t(`batalhaNaval.board.reasons.${view.result.reason}`, {
              defaultValue: view.result.reason,
            })}
          </motion.span>
        ) : (
          turnPill(view.turn === seat)
        )}
        <span className="bn-hint mono">
          {t("batalhaNaval.board.shotsCount", { n: view.myShots.length })} ·{" "}
          {t("batalhaNaval.board.accuracy", {
            n: view.myShots.length ? Math.round((hits / view.myShots.length) * 100) : 0,
          })}
        </span>
      </div>
      <div className="bn-boards">
        <div className="bn-main" style={{ position: "relative" }}>
          <div className="bn-title">
            <span>{t("batalhaNaval.board.myShots")}</span>
            {view.result && revealOrder.length > 0 && (
              <motion.span
                style={{ color: "var(--lime-text)" }}
                initial={reduced ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: reduced ? 0 : 0.4 }}
              >
                {t("batalhaNaval.board.revealed")}
              </motion.span>
            )}
          </div>
          <Grid
            label={t("batalhaNaval.board.myShots")}
            shots={view.myShots}
            ships={enemyShips}
            onCell={fire}
            onHover={(x, y) => setAim(x === null || y === null ? null : [x, y])}
            cellLabel={(x, y, s) =>
              !s
                ? myTurn
                  ? t("batalhaNaval.board.fireAt", { cell: cellLabel(x, y) })
                  : t("batalhaNaval.board.cell", { cell: cellLabel(x, y) })
                : s.result === "miss"
                  ? t("batalhaNaval.board.cellMiss", { cell: cellLabel(x, y) })
                  : enemySunkCells.has(cellIdx(x, y))
                    ? t("batalhaNaval.board.cellSunk", { cell: cellLabel(x, y) })
                    : t("batalhaNaval.board.cellHit", { cell: cellLabel(x, y) })
            }
            disabledCell={(x, y) => !myTurn || shotSet.has(cellIdx(x, y))}
            fresh={myFx ? myFx.shot : null}
            freshKey={myFx?.key ?? 0}
            reduced={reduced}
            sweep={myTurn}
            from="below"
            onLand={(s) => onLand(s, true)}
            reticle={reticle}
            sinkReveal
            sunkCells={enemySunkCells}
            lastCell={!myFx && lastMine ? cellIdx(lastMine.x, lastMine.y) : null}
            flashKey={myTurn ? view.moveNo : undefined}
          />
          <AnimatePresence>{myFx && fxBanner(myFx, false)}</AnimatePresence>
          <div className="bn-count" role="status" aria-label={t("batalhaNaval.board.enemyFleet")}>
            <span className="sr-only">
              {t("batalhaNaval.board.enemyLeft", { n: enemyLeft, total: FLEET.length })}
            </span>
            <span className="bn-countlbl" aria-hidden="true">
              {t("batalhaNaval.board.enemyFleet")}
            </span>
            <Num n={enemyLeft} reduced={reduced} delay={0.45} />
            <span className="bn-of" aria-hidden="true">
              /{FLEET.length}
            </span>
            <FleetRow sunk={sunkEnemyIds} reduced={reduced} />
          </div>
        </div>
        <div className="bn-side" style={{ position: "relative" }}>
          <div className="bn-title">
            <span>{t("batalhaNaval.board.myFleet")}</span>
          </div>
          <Grid
            label={t("batalhaNaval.board.myFleet")}
            shots={view.incoming}
            ships={myShips}
            cellLabel={(x, y, s) => {
              const on = (view.myFleet ?? []).find((p) =>
                shipCells(p).some(([cx, cy]) => cx === x && cy === y),
              );
              if (s)
                return s.result === "miss"
                  ? t("batalhaNaval.board.cellMiss", { cell: cellLabel(x, y) })
                  : t("batalhaNaval.board.cellHit", { cell: cellLabel(x, y) });
              return on
                ? t("batalhaNaval.board.cellShip", { cell: cellLabel(x, y), ship: shipName(on.id) })
                : t("batalhaNaval.board.cell", { cell: cellLabel(x, y) });
            }}
            disabledCell={() => true}
            fresh={theirFx ? theirFx.shot : null}
            freshKey={theirFx?.key ?? 0}
            reduced={reduced}
            from="above"
            scan={!view.result && view.turn !== seat}
            onLand={(s) => onLand(s, false)}
            sunkCells={mySunkCells}
            lastCell={!theirFx && lastIn ? cellIdx(lastIn.x, lastIn.y) : null}
          />
          <AnimatePresence>
            {theirFx && theirFx.shot.result !== "miss" && fxBanner(theirFx, true)}
          </AnimatePresence>
          <div className="bn-count" role="status" aria-label={t("batalhaNaval.board.myFleet")}>
            <span className="sr-only">
              {t("batalhaNaval.board.mineLeft", { n: mineLeft, total: FLEET.length })}
            </span>
            <Num n={mineLeft} reduced={reduced} delay={0.45} />
            <span className="bn-of" aria-hidden="true">
              /{FLEET.length}
            </span>
            <span className="bn-countlbl" aria-hidden="true">
              {t("batalhaNaval.board.afloat")}
            </span>
            <FleetRow sunk={sunkMine} reduced={reduced} />
          </div>
          {view.timeouts[seat] > 0 && !view.result && (
            <div className="bn-hint" style={{ color: "var(--warning)", marginTop: 6 }}>
              {t("batalhaNaval.board.timeouts", { n: view.timeouts[seat] })}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
