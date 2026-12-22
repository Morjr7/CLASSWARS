import { useEffect, useRef, useState } from "react";
import type { PuzzleState } from "./mate-puzzle";
import { prefersReduced } from "./fx";

export type MascotMood = PuzzleState | "hint" | "wave";

const IDLE_ACTS = ["hop", "spin", "peek", "stretch"] as const;

/*
 * Peão-mascote. Os olhos seguem o cursor/dedo e o corpo reage ao desafio:
 * pula e dança no acerto, cobre os olhos no erro, aponta para o tabuleiro na dica
 * e, parado, faz uma graça de vez em quando (pulinho, giro, espiada, espreguiçada).
 */
export function Mascot({ mood, line }: { mood: MascotMood; line: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  const [act, setAct] = useState<string | null>(null);

  useEffect(() => {
    if (prefersReduced()) return;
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
  }, []);

  // Gracinhas aleatórias só quando está parado (idle/wave), com intervalo que varia.
  useEffect(() => {
    if (prefersReduced() || (mood !== "idle" && mood !== "wave")) {
      setAct(null);
      return;
    }
    let t1 = 0;
    let t2 = 0;
    const next = () => {
      t1 = window.setTimeout(
        () => {
          setAct(IDLE_ACTS[Math.floor(Math.random() * IDLE_ACTS.length)]!);
          t2 = window.setTimeout(() => {
            setAct(null);
            next();
          }, 1300);
        },
        3800 + Math.random() * 4200,
      );
    };
    next();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [mood]);

  const happy = mood === "won";
  return (
    <div className={`hm-mascot is-${mood}`} data-act={act ?? undefined}>
      <p className="hm-bubble" aria-live="polite" key={`${mood}-${line}`}>
        {line}
      </p>
      <svg ref={ref} viewBox="0 0 80 100" className="hm-mascot-svg" aria-hidden="true">
        <ellipse className="hm-mascot-shadow" cx="40" cy="97" rx="26" ry="3.5" />
        <g className="hm-mascot-jump">
          <g className="hm-mascot-sway">
            <g className="hm-mascot-body">
              <path d="M22 86 C22 66 30 56 40 52 C50 56 58 66 58 86 Z" />
              <circle cx="40" cy="34" r="20" />
              <rect x="12" y="84" width="56" height="12" rx="5" />
            </g>
            <path className="hm-band" d="M20 20 H60" />
            <g className="hm-face">
              <g className="hm-eyes" style={{ transform: `translate(${eye.x}px, ${eye.y}px)` }}>
                {happy ? (
                  <>
                    <path className="hm-eye-arc" d="M29 33 Q33 27 37 33" />
                    <path className="hm-eye-arc" d="M43 33 Q47 27 51 33" />
                  </>
                ) : (
                  <>
                    <ellipse className="hm-eye" cx="33" cy="32" rx="4.2" ry="5" />
                    <ellipse className="hm-eye" cx="47" cy="32" rx="4.2" ry="5" />
                  </>
                )}
              </g>
              <path
                className="hm-mouth"
                d={
                  happy
                    ? "M31 42 Q40 54 49 42 Z"
                    : mood === "miss"
                      ? "M33 46 Q40 41 47 46"
                      : mood === "hint"
                        ? "M37 44 Q40 49 43 44 Q40 41 37 44 Z"
                        : "M34 44 Q40 48 46 44"
                }
              />
              <circle className="hm-cheek" cx="27" cy="41" r="3" />
              <circle className="hm-cheek" cx="53" cy="41" r="3" />
            </g>
            <g className="hm-arm hm-arm-l">
              <g className="hm-arm-sw">
                <path className="hm-arm-out" d="M27 58 L17 78" />
                <path className="hm-arm-in" d="M27 58 L17 78" />
                <circle className="hm-hand" cx="17" cy="78" r="4.6" />
              </g>
            </g>
            <g className="hm-arm hm-arm-r">
              <g className="hm-arm-sw">
                <path className="hm-arm-out" d="M53 58 L63 78" />
                <path className="hm-arm-in" d="M53 58 L63 78" />
                <circle className="hm-hand" cx="63" cy="78" r="4.6" />
              </g>
            </g>
          </g>
        </g>
        <g className="hm-fx">
          <path className="hm-fx-bang" d="M70 2 L68 16 M68 22 L68 23" />
          <path className="hm-fx-drop" d="M64 22 C60 28 60 32 64 32 C68 32 68 28 64 22 Z" />
          <path className="hm-fx-star hm-fx-s1" d="M8 10 L10 15 L15 17 L10 19 L8 24 L6 19 L1 17 L6 15 Z" />
          <path className="hm-fx-star hm-fx-s2" d="M72 30 L73.5 34 L77 35.5 L73.5 37 L72 41 L70.5 37 L67 35.5 L70.5 34 Z" />
          <path className="hm-fx-star hm-fx-s3" d="M14 44 L15 47 L18 48 L15 49 L14 52 L13 49 L10 48 L13 47 Z" />
        </g>
      </svg>
    </div>
  );
}
