/*
 * C3 · Estouro de partículas chapadas (quadradinhos e tracinhos lime/branco, só transform).
 *
 * Imperativo (qualquer lugar, inclusive tabuleiro):
 *   import { burstAt } from "@/components/fx";
 *   onClick={(e) => burstAt(e)}                       // no ponto do clique
 *   burstAt(cellEl, { count: 14, radius: 56, trophy }) // centro de um elemento
 *
 * Declarativo (dentro de um pai com position: relative; troque a key para repetir):
 *   <Burst key={hits} count={10} radius={42} />
 */
import { motion } from "framer-motion";
import { pointOf, spawn, type FxTarget } from "./layer";

export type BurstOptions = {
  count?: number;
  radius?: number;
  /** inclui dourado (só troféu / 1º lugar) */
  trophy?: boolean;
  /** só branco/texto (eventos neutros) */
  mono?: boolean;
};

function colorFor(i: number, o: BurstOptions) {
  if (o.mono) return "var(--text)";
  if (o.trophy && i % 3 === 2) return "var(--gold)";
  return i % 3 === 0 ? "var(--text)" : "var(--lime)";
}

export function burstAt(target: FxTarget, options: BurstOptions = {}) {
  const { count = 10, radius = 44 } = options;
  const at = pointOf(target);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 2 ? 0.25 : 0) + Math.random() * 0.2;
    const r = radius * (i % 2 ? 0.65 : 1) * (0.85 + Math.random() * 0.3);
    const dash = i % 4 === 1;
    const deg = (a * 180) / Math.PI;
    spawn(
      "fx-bit",
      at,
      [
        { transform: `translate(-50%,-50%) rotate(${deg}deg) scale(1)`, opacity: 1 },
        { opacity: 1, offset: 0.6 },
        {
          transform: `translate(calc(-50% + ${(Math.cos(a) * r).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * r).toFixed(1)}px)) rotate(${deg}deg) scale(0)`,
          opacity: 0,
        },
      ],
      { duration: 520 + Math.random() * 120, easing: "cubic-bezier(.1,.7,.3,1)" },
      (el) => {
        el.style.background = colorFor(i, options);
        if (dash) {
          el.style.width = "10px";
          el.style.height = "3px";
        }
      },
    );
  }
}

export function Burst({ count = 10, radius = 42, trophy = false, mono = false }: BurstOptions) {
  return (
    <span className="fx-burst" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 2 ? 0.2 : 0);
        const r = radius * (i % 2 ? 0.7 : 1);
        return (
          <motion.span
            key={i}
            className={i % 4 === 1 ? "fx-burst-dash" : "fx-burst-bit"}
            style={{ background: colorFor(i, { trophy, mono }), rotate: (a * 180) / Math.PI }}
            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 0, opacity: [1, 1, 0] }}
            transition={{ duration: 0.55, ease: [0.1, 0.7, 0.3, 1] }}
          />
        );
      })}
    </span>
  );
}
