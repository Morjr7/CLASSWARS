// Tabuleiro da batalha naval: grade estilo radar (preto, linhas finas, limão nos destaques).
// Fase 1: posicionar a frota (tocar para colocar, girar, aleatório). Fase 2: grade de tiros
// grande + minha frota pequena. Tiro com estouro de pixels, tremida no acerto, navio afundando.
import { ShipSvg } from "./ShipArt";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
.bn-title{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--text-3);margin-bottom:6px;display:flex;justify-content:space-between;gap:8px}
.bn-gridwrap{position:relative;width:100%;display:grid;grid-template-columns:18px 1fr;grid-template-rows:16px auto;gap:3px}
.bn-cols,.bn-rows{display:grid;font-family:"JetBrains Mono",monospace;font-size:9px;color:var(--text-3);text-align:center}
.bn-cols{grid-template-columns:repeat(10,1fr);grid-column:2}
.bn-rows{grid-template-rows:repeat(10,1fr);align-items:center}
.bn-grid{position:relative;aspect-ratio:1/1;border:1px solid var(--border-strong);background-color:#070707;background-image:linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px);background-size:10% 10%;border-radius:4px;overflow:hidden;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);touch-action:manipulation}
:root[data-theme="light"] .bn-grid{background-color:#fbfbf8}
.bn-cell{border:0;padding:0;background:transparent;position:relative;min-width:0;min-height:0}
.bn-cell:not(:disabled):hover{background:color-mix(in srgb,var(--lime) 16%,transparent)}
.bn-cell:disabled{cursor:default;opacity:1}
.bn-cell:focus-visible{outline:2px solid var(--lime);outline-offset:-2px;z-index:3}
.bn-ship{position:absolute;pointer-events:none;padding:2px;filter:drop-shadow(0 2px 0 #000)}
.bn-ship.sel{filter:drop-shadow(0 0 4px rgba(200,241,53,.6))}
.bn-ship i{display:block;width:100%;height:100%;border-radius:999px;background:var(--surface-3);border:2px solid var(--text-2)}
.bn-ship.mine i{background:#262626;border-color:var(--text)}
.bn-ship.bad i{border-color:var(--danger);background:color-mix(in srgb,var(--danger) 25%,transparent)}
.bn-ship.preview i{border-style:dashed;border-color:var(--lime);background:color-mix(in srgb,var(--lime) 14%,transparent)}
.bn-ship.sunk i{background:repeating-linear-gradient(45deg,#1a1a1a 0 4px,#2c2c2c 4px 8px);border-color:var(--danger)}
.bn-ship.sel i{border-color:var(--lime);box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--lime)}
.bn-mark{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:2}
.bn-miss{width:22%;height:22%;border-radius:50%;background:var(--text-3)}
.bn-hit{width:64%;height:64%}
.bn-px{position:absolute;width:6px;height:6px;left:50%;top:50%;margin:-3px 0 0 -3px;pointer-events:none;z-index:4}
.bn-ring{position:absolute;inset:10%;border:2px solid var(--text-2);border-radius:50%;pointer-events:none}
.bn-sweep{position:absolute;left:-50%;top:-50%;width:200%;height:200%;pointer-events:none;z-index:1;background:conic-gradient(from 0deg,transparent 0deg 300deg,color-mix(in srgb,var(--lime) 5%,transparent) 330deg,color-mix(in srgb,var(--lime) 22%,transparent) 359deg,transparent 360deg);animation:bn-spin 4s linear infinite;will-change:transform}
.bn-sweep::after{content:"";position:absolute;left:50%;top:0;width:1px;height:50%;background:color-mix(in srgb,var(--lime) 60%,transparent)}
@keyframes bn-spin{to{transform:rotate(360deg)}}
.bn-grid::before{content:"";position:absolute;inset:-20% 0;pointer-events:none;background-image:repeating-linear-gradient(170deg,transparent 0 13px,color-mix(in srgb,var(--lime) 7%,transparent) 13px 14px,transparent 14px 31px);animation:bn-wave 9s ease-in-out infinite alternate;will-change:transform}
@keyframes bn-wave{from{transform:translate3d(-3%,-4%,0)}to{transform:translate3d(3%,4%,0)}}
.bn-shot{position:absolute;width:10%;height:10%;pointer-events:none;z-index:5;display:flex;align-items:center;justify-content:center}
.bn-shot i{width:30%;height:30%;border-radius:50%;background:#fff;box-shadow:0 0 0 2px var(--lime)}
.bn-shot b{position:absolute;left:50%;top:50%;width:3px;height:260%;margin-left:-1.5px;background:linear-gradient(to bottom,transparent,var(--lime));transform-origin:top center}
.bn-toolbar{display:flex;flex-wrap:wrap;gap:8px}
.bn-btn{min-height:44px;border-radius:var(--r-md);border:1px solid var(--border-strong);background:transparent;color:var(--text);font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:12px;padding:0 14px;display:inline-flex;align-items:center;gap:8px}
.bn-btn.primary{background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.bn-ships{display:flex;flex-wrap:wrap;gap:6px}
.bn-chip{min-height:40px;border-radius:var(--r-md);border:1px solid var(--border-strong);background:var(--surface-1);color:var(--text);font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:0 10px;display:inline-flex;align-items:center;gap:8px}
.bn-chip[aria-pressed="true"]{border-color:var(--lime);box-shadow:inset 0 0 0 1px var(--lime)}
.bn-chip.done{color:var(--text-3)}
.bn-blocks{display:inline-flex;gap:2px}
.bn-blocks b{width:7px;height:7px;background:currentColor;display:block}
.bn-banner{position:absolute;left:50%;top:44%;z-index:8;pointer-events:none;font-family:"Archivo",sans-serif;font-stretch:75%;font-weight:900;text-transform:uppercase;font-size:clamp(22px,7vw,40px);white-space:nowrap;padding:4px 14px;border:3px solid currentColor;border-radius:6px;background:var(--bg)}
.bn-status{display:flex;flex-wrap:wrap;gap:6px}
.bn-st{font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:4px 8px;border-radius:6px;border:1px solid var(--border-strong);color:var(--text-2);display:inline-flex;gap:6px;align-items:center}
.bn-st.down{color:var(--danger);border-color:var(--danger);text-decoration:line-through}
.bn-hint{font-size:12px;color:var(--text-3)}
@keyframes bn-shake{0%,100%{transform:translate(0,0)}20%{transform:translate(-5px,2px)}40%{transform:translate(5px,-2px)}60%{transform:translate(-3px,1px)}80%{transform:translate(2px,0)}}
.bn-shake{animation:bn-shake .3s ease-out}
@media (prefers-reduced-motion: reduce){.bn-shake{animation:none}.bn-sweep{display:none}.bn-grid::before{animation:none}}
`;

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const cellIdx = (x: number, y: number) => y * GRID + x;

function shipBox(p: ShipPlacement) {
  const size = SHIP_SIZE[p.id];
  return {
    left: `${p.x * 10}%`,
    top: `${p.y * 10}%`,
    width: `${(p.dir === "h" ? size : 1) * 10}%`,
    height: `${(p.dir === "v" ? size : 1) * 10}%`,
  };
}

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

/** Estouro de pixels (pixel art discreta). */
function PixelBurst({ color, reduced }: { color: string; reduced: boolean }) {
  if (reduced) return null;
  const parts = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.3;
    const d = 22 + (i % 3) * 12;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: i % 3 === 0 ? 1.4 : 1 };
  });
  return (
    <>
      {parts.map((p, i) => (
        <motion.span
          key={i}
          className="bn-px"
          style={{ background: i % 4 === 0 ? "var(--text)" : color }}
          initial={{ x: 0, y: 0, scale: p.s, opacity: 1 }}
          animate={{ x: p.x, y: p.y, scale: 0, opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.2, 0.7, 0.3, 1] }}
        />
      ))}
    </>
  );
}

function Splash({ reduced }: { reduced: boolean }) {
  if (reduced) return null;
  return (
    <>
      {[0, 0.12].map((d) => (
        <motion.span
          key={d}
          className="bn-ring"
          initial={{ scale: 0.2, opacity: 0.9 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.5, delay: d }}
        />
      ))}
    </>
  );
}

interface GridProps {
  label: string;
  shots: ShotView[];
  ships: { p: ShipPlacement; kind: "mine" | "sunk" | "bad" | "preview" | "sel" | "enemy" }[];
  onCell?: (x: number, y: number) => void;
  onHover?: (x: number | null, y: number | null) => void;
  cellLabel: (x: number, y: number, shot?: ShotView) => string;
  disabledCell: (x: number, y: number) => boolean;
  fresh: ShotView | null;
  freshKey: number;
  reduced: boolean;
  sweep?: boolean;
  sinking?: Set<ShipId> | undefined;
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
  sinking,
}: GridProps) {
  const byCell = useMemo(() => {
    const m = new Map<number, ShotView>();
    for (const s of shots) m.set(cellIdx(s.x, s.y), s);
    return m;
  }, [shots]);
  const [shakeKey, setShakeKey] = useState(0);
  useEffect(() => {
    if (fresh && fresh.result !== "miss" && !reduced) setShakeKey((k) => k + 1);
  }, [freshKey, fresh, reduced]);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const onKey = (e: React.KeyboardEvent<HTMLButtonElement>, x: number, y: number) => {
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
  return (
    <div className="bn-gridwrap">
      <span />
      <div className="bn-cols" aria-hidden="true">
        {COLS.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <div className="bn-rows" aria-hidden="true">
        {Array.from({ length: GRID }, (_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>
      <div key={shakeKey} className={shakeKey ? "bn-shake" : undefined}>
        <div
          ref={gridRef}
          className="bn-grid"
          role="grid"
          aria-label={label}
          onMouseLeave={() => onHover?.(null, null)}
        >
          {sweep && !reduced && (
            <div className="bn-sweep" aria-hidden="true" />
          )}
          {fresh && !reduced && (
            <motion.span
              key={`shot${freshKey}`}
              className="bn-shot"
              aria-hidden="true"
              style={{ left: `${fresh.x * 10}%`, top: `${fresh.y * 10}%` }}
              initial={{ y: 260, scale: 1.6, opacity: 1 }}
              animate={{ y: 0, scale: 1, opacity: [1, 1, 0] }}
              transition={{ duration: 0.32, ease: "easeIn", opacity: { times: [0, 0.85, 1], duration: 0.36 } }}
            >
              <b style={{ transform: "rotate(0deg)" }} />
              <i />
            </motion.span>
          )}
          {ships.map(({ p, kind }) => {
            const isSinking = kind === "sunk" && sinking?.has(p.id);
            return (
              <motion.div
                key={`${p.id}-${kind}`}
                className={`bn-ship ${kind === "enemy" ? "" : kind}`}
                style={{ ...shipBox(p), zIndex: kind === "preview" || kind === "bad" ? 3 : 1 }}
                initial={
                  reduced
                    ? false
                    : kind === "sunk"
                      ? { scale: 1.3, opacity: 0 }
                      : kind === "mine" || kind === "sel"
                        ? { scale: 0.6, opacity: 0 }
                        : false
                }
                animate={
                  isSinking && !reduced
                    ? { scale: [1.3, 1, 0.96], opacity: 1, rotate: [0, -4, 3, -2, 0], y: [0, 0, 3] }
                    : { scale: 1, opacity: kind === "enemy" ? 0.7 : 1, rotate: 0, y: 0 }
                }
                transition={
                  reduced
                    ? { duration: 0 }
                    : isSinking
                      ? { duration: 0.9 }
                      : { type: "spring", stiffness: 500, damping: 26 }
                }
              >
                <ShipSvg id={p.id} len={SHIP_SIZE[p.id]} dir={p.dir} kind={kind} />
              </motion.div>
            );
          })}
          {Array.from({ length: GRID * GRID }, (_, i) => {
            const x = i % GRID;
            const y = Math.floor(i / GRID);
            const shot = byCell.get(i);
            const isFresh = !!fresh && fresh.x === x && fresh.y === y;
            const disabled = disabledCell(x, y);
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                data-c={`${x}-${y}`}
                className="bn-cell"
                disabled={disabled}
                aria-label={lab(x, y, shot)}
                onClick={() => onCell?.(x, y)}
                onMouseEnter={() => onHover?.(x, y)}
                onFocus={() => onHover?.(x, y)}
                onKeyDown={(e) => onKey(e, x, y)}
              >
                {shot && (
                  <span className="bn-mark" key={isFresh ? `f${freshKey}` : "s"}>
                    {shot.result === "miss" ? (
                      <motion.span
                        className="bn-miss"
                        initial={isFresh && !reduced ? { scale: 3, opacity: 0 } : false}
                        animate={{ scale: 1, opacity: 1 }}
                      />
                    ) : (
                      <motion.span
                        style={{
                          display: "flex",
                          width: "100%",
                          height: "100%",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                        initial={
                          isFresh && !reduced ? { scale: 2.6, rotate: 45, opacity: 0 } : false
                        }
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 600, damping: 14 }}
                      >
                        <HitMark />
                      </motion.span>
                    )}
                    {isFresh &&
                      (shot.result === "miss" ? (
                        <Splash reduced={reduced} />
                      ) : (
                        <PixelBurst
                          color={shot.result === "sunk" ? "var(--danger)" : "var(--lime)"}
                          reduced={reduced}
                        />
                      ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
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
  const rollRef = useRef(0);

  const placeAt = (x: number, y: number) => {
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
    if (shipProblem(p, rest)) return;
    const next = [...rest, p];
    setDraft(next);
    const missing = FLEET.find((f) => !next.some((d) => d.id === f.id));
    setSel(missing ? missing.id : null);
  };

  const rotate = () => {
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
    rollRef.current++;
    setDraft(randomFleet(createRng(`board|${view.moveNo}|${rollRef.current}|${draft.length}`)));
    setSel(null);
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
  const [sinking, setSinking] = useState<Set<ShipId>>(new Set());
  useEffect(() => {
    if (view.moveNo === lastSeen.current) return;
    lastSeen.current = view.moveNo;
    const ls = view.lastShot;
    if (!ls) return;
    setFx({ key: view.moveNo, by: ls.by, shot: ls });
    if (ls.result === "sunk" && ls.ship) {
      setSinking(new Set([ls.ship]));
      try {
        if (!reduced && typeof navigator !== "undefined" && "vibrate" in navigator)
          navigator.vibrate?.(ls.by === seat ? 60 : [40, 40, 80]);
      } catch {
        /* sem vibração */
      }
    }
    const key = view.moveNo;
    setTimeout(() => setFx((f) => (f && f.key === key ? null : f)), 1600);
  }, [view.moveNo, view.lastShot, reduced, seat]);

  const turnPill = (mine: boolean) => (
    <motion.span
      key={mine ? "me" : "them"}
      role="status"
      className={`bn-pill${mine ? " on" : ""}`}
      initial={reduced ? false : { scale: 0.4, rotate: -8 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 14 }}
    >
      <motion.span
        className="dot"
        animate={reduced || !mine ? {} : { opacity: [1, 0.2, 1] }}
        transition={{ duration: 0.9, repeat: Infinity }}
      />
      {mine ? t("batalhaNaval.board.yourTurn") : t("batalhaNaval.board.opponentTurn")}
    </motion.span>
  );

  const btn = (props: {
    onClick: () => void;
    children: React.ReactNode;
    primary?: boolean;
    disabled?: boolean;
    label?: string;
  }) => (
    <motion.button
      type="button"
      className={`bn-btn${props.primary ? " primary" : ""}`}
      onClick={props.onClick}
      disabled={!!props.disabled}
      {...(props.label ? { "aria-label": props.label } : {})}
      whileHover={reduced || props.disabled ? {} : { y: -2 }}
      whileTap={reduced || props.disabled ? {} : { scale: 0.92 }}
    >
      {props.children}
    </motion.button>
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
              ships={view.myFleet.map((p) => ({ p, kind: "mine" as const }))}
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
    const ships = draft
      .filter((d) => !(preview && d.id === sel))
      .map((p) => ({ p, kind: (p.id === sel ? "sel" : "mine") as "sel" | "mine" }));
    if (preview) ships.push({ p: preview.p, kind: (preview.bad ? "bad" : "preview") as never });
    return (
      <div className="bn-root">
        <style>{CSS}</style>
        <div className="bn-bar">
          <h3 style={{ fontSize: 24 }}>{t("batalhaNaval.board.setupTitle")}</h3>
          {view.placed[other(seat)] && (
            <span className="bn-pill">{t("batalhaNaval.board.opponentReady")}</span>
          )}
        </div>
        <p className="bn-hint">{t("batalhaNaval.board.setupHint")}</p>
        <div className="bn-ships" role="group" aria-label={t("batalhaNaval.board.myFleet")}>
          {FLEET.map((f) => {
            const done = draft.some((d) => d.id === f.id);
            return (
              <motion.button
                key={f.id}
                type="button"
                className={`bn-chip${done && sel !== f.id ? " done" : ""}`}
                aria-pressed={sel === f.id}
                onClick={() => {
                  setSel(f.id);
                  const cur = draft.find((d) => d.id === f.id);
                  if (cur) setDir(cur.dir);
                }}
                whileTap={reduced ? {} : { scale: 0.92 }}
                animate={sel === f.id && !reduced ? { y: -3 } : { y: 0 }}
              >
                <Blocks n={f.size} />
                {shipName(f.id)}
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
            freshKey={0}
            reduced={reduced}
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
          {btn({
            onClick: rotate,
            label: `${t("batalhaNaval.board.rotate")}: ${dir === "h" ? t("batalhaNaval.board.vertical") : t("batalhaNaval.board.horizontal")}`,
            children: (
              <>
                <motion.span
                  animate={{ rotate: dir === "h" ? 0 : 90 }}
                  style={{ display: "inline-flex" }}
                >
                  <Blocks n={3} />
                </motion.span>
                {t("batalhaNaval.board.rotate")}
              </>
            ),
          })}
          {btn({ onClick: randomize, children: t("batalhaNaval.board.random") })}
          {btn({
            onClick: () => {
              setDraft([]);
              setSel("porta-avioes");
            },
            disabled: !draft.length,
            children: t("batalhaNaval.board.clear"),
          })}
          <div style={{ flex: 1 }} />
          <motion.button
            type="button"
            className="bn-btn primary"
            disabled={!complete || !canAct}
            onClick={() => {
              if (complete) onMove({ type: "place", ships: draft });
            }}
            animate={complete && !reduced ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={complete && !reduced ? { duration: 1, repeat: Infinity } : {}}
            whileTap={reduced ? {} : { scale: 0.9 }}
          >
            {t("batalhaNaval.board.confirm")}
          </motion.button>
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
  const enemyShips = [
    ...view.sunkEnemy.map((p) => ({ p, kind: "sunk" as const })),
    ...(view.opponentFleet ?? [])
      .filter((p) => !sunkEnemyIds.has(p.id))
      .map((p) => ({ p, kind: "enemy" as const })),
  ];
  const myShips = (view.myFleet ?? []).map((p) => ({
    p,
    kind: (sunkMine.has(p.id) ? "sunk" : "mine") as "sunk" | "mine",
  }));
  const myFx = fx && fx.by === seat ? fx : null;
  const theirFx = fx && fx.by !== seat ? fx : null;

  const banner = (f: NonNullable<typeof fx>) => {
    const mine = f.by === seat;
    const r = f.shot.result;
    const text =
      r === "miss"
        ? mine
          ? t("batalhaNaval.board.miss")
          : t("batalhaNaval.board.theyMiss")
        : r === "hit"
          ? mine
            ? t("batalhaNaval.board.hit")
            : t("batalhaNaval.board.theyHit")
          : mine
            ? t("batalhaNaval.board.sunk", { ship: shipName(f.shot.ship!) })
            : t("batalhaNaval.board.theySunk", { ship: shipName(f.shot.ship!) });
    const color = r === "miss" ? "var(--text-2)" : mine ? "var(--lime-text)" : "var(--danger)";
    return (
      <motion.div
        key={f.key}
        className="bn-banner"
        role="status"
        style={{ color, x: "-50%", y: "-50%" }}
        initial={
          reduced ? { opacity: 0 } : { opacity: 0, scale: r === "sunk" ? 3 : 2, rotate: -12 }
        }
        animate={{ opacity: 1, scale: 1, rotate: -4 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={
          reduced ? { duration: 0 } : { type: "spring", stiffness: 650, damping: 16, delay: 0.12 }
        }
      >
        {text}
      </motion.div>
    );
  };

  return (
    <div className="bn-root">
      <style>{CSS}</style>
      <div className="bn-bar">
        {view.result ? (
          <motion.span
            className={`bn-pill${view.result.winner === seat ? " on" : ""}`}
            initial={reduced ? false : { scale: 0.3 }}
            animate={{ scale: 1 }}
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
          </div>
          <Grid
            label={t("batalhaNaval.board.myShots")}
            shots={view.myShots}
            ships={enemyShips}
            onCell={(x, y) => {
              if (myTurn && !shotSet.has(cellIdx(x, y))) onMove({ type: "fire", x, y });
            }}
            cellLabel={(x, y, s) =>
              !s
                ? myTurn
                  ? t("batalhaNaval.board.fireAt", { cell: cellLabel(x, y) })
                  : t("batalhaNaval.board.cell", { cell: cellLabel(x, y) })
                : s.result === "miss"
                  ? t("batalhaNaval.board.cellMiss", { cell: cellLabel(x, y) })
                  : sunkEnemyIds.size &&
                      view.sunkEnemy.some((p) =>
                        shipCells(p).some(([cx, cy]) => cx === x && cy === y),
                      )
                    ? t("batalhaNaval.board.cellSunk", { cell: cellLabel(x, y) })
                    : t("batalhaNaval.board.cellHit", { cell: cellLabel(x, y) })
            }
            disabledCell={(x, y) => !myTurn || shotSet.has(cellIdx(x, y))}
            fresh={myFx ? myFx.shot : null}
            freshKey={myFx?.key ?? 0}
            reduced={reduced}
            sweep={myTurn}
            sinking={myFx?.shot.result === "sunk" ? sinking : undefined}
          />
          <AnimatePresence>{myFx && banner(myFx)}</AnimatePresence>
          <div
            className="bn-status"
            style={{ marginTop: 8 }}
            aria-label={t("batalhaNaval.board.enemyFleet")}
          >
            {FLEET.map((f) => (
              <motion.span
                key={f.id}
                className={`bn-st${sunkEnemyIds.has(f.id) ? " down" : ""}`}
                animate={sunkEnemyIds.has(f.id) && !reduced ? { scale: [1.3, 1] } : {}}
              >
                <Blocks n={f.size} />
                {shipName(f.id)}
              </motion.span>
            ))}
          </div>
        </div>
        <div className="bn-side" style={{ position: "relative" }}>
          <div className="bn-title">
            <span>{t("batalhaNaval.board.myFleet")}</span>
            <span>
              {FLEET.length - sunkMine.size}/{FLEET.length} {t("batalhaNaval.board.afloat")}
            </span>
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
            sinking={theirFx?.shot.result === "sunk" ? sinking : undefined}
          />
          <AnimatePresence>
            {theirFx && theirFx.shot.result !== "miss" && banner(theirFx)}
          </AnimatePresence>
          {view.timeouts[seat] > 0 && !view.result && (
            <div className="bn-hint" style={{ color: "var(--warning)", marginTop: 6 }}>
              {t("batalhaNaval.board.timeouts", { n: view.timeouts[seat] })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
