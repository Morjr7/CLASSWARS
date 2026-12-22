import { useEffect, useRef, useState } from "react";
import type { PuzzleState } from "./mate-puzzle";
import { useReducedMotion } from "framer-motion";

/** Peão-mascote: os olhos seguem o cursor/dedo e a cara muda com o desafio. */
export function Mascot({ mood, line }: { mood: PuzzleState; line: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.35);
        const d = Math.max(1, Math.hypot(dx, dy));
        const k = Math.min(1, d / 200);
        setEye({ x: (dx / d) * 4 * k, y: (dy / d) * 4 * k });
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);
  return (
    <div className={`hm-mascot is-${mood}`}>
      <p className="hm-bubble" aria-live="polite">
        {line}
      </p>
      <svg ref={ref} viewBox="0 0 80 100" className="hm-mascot-svg" aria-hidden="true">
        <g className="hm-mascot-body">
          <path d="M22 86 C22 66 30 56 40 52 C50 56 58 66 58 86 Z" />
          <circle cx="40" cy="34" r="20" />
          <rect x="12" y="84" width="56" height="12" rx="5" />
          <path className="hm-band" d="M20 34 H60" />
        </g>
        <g className="hm-eyes" style={{ transform: `translate(${eye.x}px, ${eye.y}px)` }}>
          <ellipse className="hm-eye" cx="33" cy="32" rx="4.2" ry={mood === "miss" ? 1.4 : 5} />
          <ellipse className="hm-eye" cx="47" cy="32" rx="4.2" ry={mood === "miss" ? 1.4 : 5} />
        </g>
        <path
          className="hm-mouth"
          d={
            mood === "won"
              ? "M31 42 Q40 54 49 42 Z"
              : mood === "miss"
                ? "M33 46 Q40 41 47 46"
                : "M34 44 Q40 48 46 44"
          }
        />
      </svg>
    </div>
  );
}
