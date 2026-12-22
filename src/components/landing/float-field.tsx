import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { prefersReduced } from "./fx";

/*
 * Fundo com peças dos 6 jogos flutuando devagar. Cada peça tem uma "profundidade"
 * (--z): as mais próximas andam mais quando a pessoa rola a página ou mexe o mouse
 * (paralaxe). Só CSS transform; as variáveis são atualizadas num único rAF.
 */

const S = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

const GLYPHS: Record<string, ReactNode> = {
  knight: (
    <path
      {...S}
      d="M30 76 C30 64 36 58 44 52 C40 52 34 54 28 58 C22 61 15 57 16 50 C17 42 26 34 32 26 C34 20 36 14 40 9 L45 17 C50 15 56 15 61 18 C72 24 78 38 78 54 C78 62 77 70 76 76 Z M18 90 C18 80 22 76 30 76 H72 C79 76 83 80 83 90 Z"
    />
  ),
  rook: (
    <path
      {...S}
      d="M24 14 H36 V22 H44 V14 H56 V22 H64 V14 H76 V36 L70 40 V68 L76 74 H24 L30 68 V40 L24 36 Z M18 90 C18 80 22 74 30 74 H70 C78 74 82 80 82 90 Z"
    />
  ),
  pawn: (
    <path
      {...S}
      d="M50 17 A14 14 0 1 1 49.9 17 Z M36 50 C36 45 42 43 50 43 C58 43 64 45 64 50 L61 54 C64 62 67 70 70 76 H30 C33 70 36 62 39 54 Z M22 88 C22 80 27 76 34 76 H66 C73 76 78 80 78 88 Z"
    />
  ),
  checker: (
    <g {...S}>
      <ellipse cx="50" cy="58" rx="36" ry="14" />
      <path d="M14 46 V58 M86 46 V58" />
      <ellipse cx="50" cy="46" rx="36" ry="14" />
      <ellipse cx="50" cy="46" rx="18" ry="7" />
    </g>
  ),
  domino: (
    <g {...S}>
      <rect x="30" y="6" width="40" height="88" rx="8" />
      <path d="M34 50 H66" />
      <circle cx="42" cy="20" r="3.5" fill="currentColor" />
      <circle cx="58" cy="36" r="3.5" fill="currentColor" />
      <circle cx="50" cy="28" r="3.5" fill="currentColor" />
      <circle cx="42" cy="64" r="3.5" fill="currentColor" />
      <circle cx="58" cy="80" r="3.5" fill="currentColor" />
    </g>
  ),
  ship: (
    <g {...S}>
      <path d="M8 60 H92 L80 80 H20 Z" />
      <path d="M32 60 V44 H60 V60 M44 44 V30 H52 V44" />
      <path d="M68 52 H82" />
    </g>
  ),
  card: (
    <g {...S}>
      <rect x="24" y="8" width="52" height="84" rx="7" />
      <path d="M50 34 C44 42 38 46 38 54 C38 60 44 62 48 58 L46 68 H54 L52 58 C56 62 62 60 62 54 C62 46 56 42 50 34 Z" />
    </g>
  ),
  card2: (
    <g {...S}>
      <rect x="24" y="8" width="52" height="84" rx="7" />
      <path d="M50 30 L62 50 L50 70 L38 50 Z" />
      <path d="M32 18 V24 M68 76 V82" />
    </g>
  ),
  target: (
    <g {...S}>
      <circle cx="50" cy="50" r="30" />
      <circle cx="50" cy="50" r="14" />
      <path d="M50 8 V26 M50 74 V92 M8 50 H26 M74 50 H92" />
    </g>
  ),
};

type Item = { g: keyof typeof GLYPHS; x: number; y: number; s: number; z: number; r: number; t: number; lime?: boolean; mobile?: boolean };

// x/y em % da área; s = tamanho em px; z = profundidade (0.3 longe … 1.4 perto).
const ITEMS: Item[] = [
  { g: "knight", x: 3, y: 6, s: 64, z: 1.1, r: -12, t: 9, mobile: true },
  { g: "domino", x: 44, y: 3, s: 54, z: 0.6, r: 24, t: 11 },
  { g: "card", x: 88, y: 2, s: 58, z: 0.9, r: 14, t: 10, mobile: true },
  { g: "checker", x: 92, y: 30, s: 62, z: 1.3, r: -8, t: 8, lime: true },
  { g: "ship", x: 1, y: 44, s: 74, z: 0.5, r: 6, t: 13, mobile: true },
  { g: "pawn", x: 47, y: 52, s: 40, z: 0.4, r: -18, t: 12 },
  { g: "target", x: 82, y: 62, s: 50, z: 0.7, r: 0, t: 14, mobile: true },
  { g: "card2", x: 26, y: 72, s: 52, z: 1.2, r: -20, t: 9 },
  { g: "rook", x: 62, y: 84, s: 46, z: 0.8, r: 10, t: 11, mobile: true },
  { g: "domino", x: 8, y: 90, s: 44, z: 1.4, r: -34, t: 10, lime: true },
  { g: "checker", x: 36, y: 34, s: 34, z: 0.3, r: 12, t: 15 },
  { g: "knight", x: 94, y: 88, s: 42, z: 1, r: 18, t: 12 },
];

export function FloatField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced()) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const paint = () => {
      raf = 0;
      el.style.setProperty("--mx", mx.toFixed(3));
      el.style.setProperty("--my", my.toFixed(3));
      el.style.setProperty("--sy", String(Math.round(window.scrollY)));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
      queue();
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    queue();
    return () => {
      window.removeEventListener("scroll", queue);
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div ref={ref} className={`hm-field ${className}`} aria-hidden="true">
      {ITEMS.map((it, i) => (
        <span
          key={i}
          className={`hm-fl ${it.lime ? "is-lime" : ""} ${it.mobile ? "" : "is-wide"}`}
          style={
            {
              left: `${it.x}%`,
              top: `${it.y}%`,
              width: it.s,
              height: it.s,
              "--z": it.z,
              "--rot": `${it.r}deg`,
              "--t": `${it.t}s`,
              "--del": `${-i * 1.3}s`,
            } as CSSProperties
          }
        >
          <span className="hm-fl-bob">
            <svg viewBox="0 0 100 100" className="hm-fl-g">
              {GLYPHS[it.g]}
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
