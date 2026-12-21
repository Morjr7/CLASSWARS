import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

/*
 * Interruptor de tema com pixel art.
 * Escuro: botão à esquerda, cinza-escuro, lua + estrela de 4 pontas.
 * Claro: botão à direita, branco, sol.
 * Na troca, os pixels do ícone se desfazem em partículas quadradas enquanto o botão
 * desliza (com um leve passo além do fim) e se remontam formando o outro ícone.
 * Tudo em SVG + requestAnimationFrame, sem biblioteca. Com prefers-reduced-motion a troca
 * é instantânea.
 */

const TRACK_W = 62;
const TRACK_H = 34;
const PAD = 4;
const KNOB = TRACK_H - PAD * 2; // 26
const PX = 2; // tamanho de cada pixel do ícone
const GRID = 9;
const ICON_OFFSET = (KNOB - GRID * PX) / 2; // 4
const KNOB_DARK_X = PAD;
const KNOB_LIGHT_X = TRACK_W - PAD - KNOB;
const DURATION = 720;

type Pixel = { x: number; y: number; accent?: boolean };

// Lua crescente: círculo menos outro círculo deslocado para cima e para a direita.
const MOON: Pixel[] = (() => {
  const out: Pixel[] = [];
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      const inner = (cx - 4.5) ** 2 + (cy - 4.7) ** 2 <= 4.1 ** 2;
      const bite = (cx - 6.6) ** 2 + (cy - 2.9) ** 2 <= 3.5 ** 2;
      if (inner && !bite) out.push({ x, y });
    }
  // estrela de 4 pontas dentro da "mordida" da lua
  for (const [x, y] of [
    [7, 0],
    [6, 1],
    [7, 1],
    [8, 1],
    [7, 2],
  ] as const)
    out.push({ x, y, accent: true });
  return out;
})();

const SUN_ART = [
  "....#....",
  ".#.....#.",
  "...###...",
  "..#####..",
  "#.#####.#",
  "..#####..",
  "...###...",
  ".#.....#.",
  "....#....",
];
const SUN: Pixel[] = SUN_ART.flatMap((row, y) =>
  [...row].flatMap((c, x) => (c === "#" ? [{ x, y }] : [])),
);

const COUNT = Math.max(MOON.length, SUN.length);

const COLORS = {
  darkKnob: [42, 42, 42],
  lightKnob: [255, 255, 255],
  moon: [242, 241, 238],
  star: [200, 241, 53],
  sun: [10, 10, 10],
} as const;

function rgb(c: readonly number[]) {
  return `rgb(${c.join(",")})`;
}
function mix(a: readonly number[], b: readonly number[], t: number) {
  return `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(",")})`;
}
// Desliza com um pequeno passo além do fim (overshoot) e volta.
function easeOutBack(t: number) {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}
function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}
function pixelColor(p: Pixel | undefined, light: boolean) {
  if (light) return COLORS.sun;
  return p?.accent ? COLORS.star : COLORS.moon;
}

export function ThemeSwitch({
  light,
  onChange,
  label,
  className = "",
}: {
  light: boolean;
  onChange: (light: boolean) => void;
  label?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const frame = useRef(0);
  const [animating, setAnimating] = useState(false);
  // Estado mostrado (pode atrasar o prop durante a animação)
  const [shown, setShown] = useState(light);

  useEffect(() => {
    if (!animating) setShown(light);
  }, [light, animating]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const run = useCallback((toLight: boolean) => {
    const root = svg.current;
    if (!root) return;
    const knob = root.querySelector<SVGRectElement>("[data-knob]");
    const parts = Array.from(root.querySelectorAll<SVGRectElement>("[data-particle]"));
    if (!knob || parts.length === 0) return;
    const from = toLight ? MOON : SUN;
    const to = toLight ? SUN : MOON;
    const fromX = toLight ? KNOB_DARK_X : KNOB_LIGHT_X;
    const toX = toLight ? KNOB_LIGHT_X : KNOB_DARK_X;
    const fromKnob = toLight ? COLORS.darkKnob : COLORS.lightKnob;
    const toKnob = toLight ? COLORS.lightKnob : COLORS.darkKnob;
    // Cada partícula: origem (pixel do ícone atual), espalhamento aleatório, destino.
    const plan = parts.map((_, i) => {
      const a = from[i % from.length]!;
      const b = to[i % to.length]!;
      const angle = Math.random() * Math.PI * 2;
      const dist = 6 + Math.random() * 12;
      return {
        a,
        b,
        sx: TRACK_W / 2 + Math.cos(angle) * dist * 1.6 - PX / 2,
        sy: TRACK_H / 2 + Math.sin(angle) * dist * 0.7 - PX / 2,
        size: PX * (0.7 + Math.random() * 0.8),
        delay: Math.random() * 0.12,
        ca: pixelColor(a, !toLight),
        cb: pixelColor(b, toLight),
      };
    });
    const start = performance.now();
    cancelAnimationFrame(frame.current);
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      const slide = easeOutBack(Math.min(1, p / 0.8));
      const kx = fromX + (toX - fromX) * slide;
      knob.setAttribute("x", kx.toFixed(2));
      knob.setAttribute("fill", mix(fromKnob, toKnob, easeInOutCubic(Math.min(1, p / 0.7))));
      plan.forEach((q, i) => {
        const el = parts[i]!;
        const local = Math.max(0, Math.min(1, (p - q.delay) / (1 - q.delay)));
        const ax = fromX + ICON_OFFSET + q.a.x * PX;
        const ay = PAD + ICON_OFFSET + q.a.y * PX;
        const bx = kx + ICON_OFFSET + q.b.x * PX;
        const by = PAD + ICON_OFFSET + q.b.y * PX;
        let x: number;
        let y: number;
        let size: number;
        if (local < 0.42) {
          const e = easeOutCubic(local / 0.42);
          x = ax + (q.sx - ax) * e;
          y = ay + (q.sy - ay) * e;
          size = PX + (q.size - PX) * e;
        } else {
          const e = easeInOutCubic((local - 0.42) / 0.58);
          x = q.sx + (bx - q.sx) * e;
          y = q.sy + (by - q.sy) * e;
          size = q.size + (PX - q.size) * e;
        }
        el.setAttribute("x", x.toFixed(2));
        el.setAttribute("y", y.toFixed(2));
        el.setAttribute("width", size.toFixed(2));
        el.setAttribute("height", size.toFixed(2));
        el.setAttribute("fill", mix(q.ca, q.cb, easeInOutCubic(local)));
      });
      if (p < 1) frame.current = requestAnimationFrame(step);
      else {
        setShown(toLight);
        setAnimating(false);
      }
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  function toggle() {
    if (animating) return;
    const next = !shown;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    onChange(next);
    if (reduced) {
      setShown(next);
      return;
    }
    setAnimating(true);
    // Espera o React desenhar as partículas antes de animar.
    requestAnimationFrame(() => run(next));
  }

  const icon = shown ? SUN : MOON;
  const knobX = shown ? KNOB_LIGHT_X : KNOB_DARK_X;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={light}
      aria-label={label ?? t("site.theme.label")}
      title={light ? t("site.theme.toDark") : t("site.theme.toLight")}
      className={`cw-theme-switch ${className}`}
      data-light={shown}
      data-animating={animating}
      onClick={toggle}
    >
      <svg
        ref={svg}
        width={TRACK_W}
        height={TRACK_H}
        viewBox={`0 0 ${TRACK_W} ${TRACK_H}`}
        aria-hidden="true"
        shapeRendering="crispEdges"
        overflow="visible"
      >
        <rect
          className="cw-theme-track"
          x="0.5"
          y="0.5"
          width={TRACK_W - 1}
          height={TRACK_H - 1}
          rx="9"
        />
        {/* marcas do trilho: três pontos de cada lado, como um interruptor de painel */}
        <g className="cw-theme-ticks">
          {[0, 1, 2].map((i) => (
            <rect key={`l${i}`} x={12 + i * 5} y={TRACK_H / 2 - 1} width="2" height="2" />
          ))}
          {[0, 1, 2].map((i) => (
            <rect
              key={`r${i}`}
              x={TRACK_W - 14 - i * 5}
              y={TRACK_H / 2 - 1}
              width="2"
              height="2"
            />
          ))}
        </g>
        <rect
          data-knob
          className="cw-theme-knob"
          x={knobX}
          y={PAD}
          width={KNOB}
          height={KNOB}
          rx="7"
          fill={rgb(shown ? COLORS.lightKnob : COLORS.darkKnob)}
        />
        {animating
          ? Array.from({ length: COUNT }, (_, i) => {
              const source = shown ? SUN : MOON;
              const a = source[i % source.length]!;
              return (
                <rect
                  key={i}
                  data-particle
                  x={knobX + ICON_OFFSET + a.x * PX}
                  y={PAD + ICON_OFFSET + a.y * PX}
                  width={PX}
                  height={PX}
                  fill={rgb(pixelColor(a, shown))}
                />
              );
            })
          : icon.map((p, i) => (
              <rect
                key={i}
                x={knobX + ICON_OFFSET + p.x * PX}
                y={PAD + ICON_OFFSET + p.y * PX}
                width={PX}
                height={PX}
                fill={rgb(pixelColor(p, shown))}
              />
            ))}
      </svg>
    </button>
  );
}

/** Lê e grava o tema do visitante (sem conta) no navegador. */
export function useLocalTheme() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    setLight(document.documentElement.dataset["theme"] === "light");
    const observer = new MutationObserver(() =>
      setLight(document.documentElement.dataset["theme"] === "light"),
    );
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  const change = useCallback((next: boolean) => {
    const value = next ? "light" : "dark";
    try {
      localStorage.setItem("classwars-theme", value);
    } catch {
      /* navegador sem armazenamento: vale só nesta visita */
    }
    document.documentElement.dataset["theme"] = value;
    setLight(next);
  }, []);
  return [light, change] as const;
}
