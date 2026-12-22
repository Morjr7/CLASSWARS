/*
 * C1 · Número flutuante "+10" (sobe, cresce com overshoot e some em 900ms).
 *
 * Imperativo (mais simples, funciona dentro do tabuleiro):
 *   import { floatNumber } from "@/components/fx";
 *   floatNumber(10, cellEl);                        // "+10" lime no centro do elemento
 *   floatNumber(-3, e, { tone: "danger" });         // "-3" vermelho no ponto do clique
 *   floatNumber("+1 XP", el, { size: 18 });
 *
 * Declarativo:
 *   <FloatingNumber value={10} x={120} y={300} onDone={() => remove(id)} />
 */
import { motion } from "framer-motion";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { pointOf, spawn, type FxTarget } from "./layer";

export type FloatTone = "lime" | "text" | "danger" | "gold";
export type FloatOptions = { tone?: FloatTone; size?: number; jitter?: number; rise?: number };

const color: Record<FloatTone, string> = {
  lime: "var(--lime)",
  text: "var(--text)",
  danger: "var(--danger)",
  gold: "var(--gold)",
};

function label(value: number | string) {
  return typeof value === "number" ? (value > 0 ? `+${value}` : String(value)) : value;
}

export function floatNumber(value: number | string, target: FxTarget, options: FloatOptions = {}) {
  const { tone = typeof value === "number" && value < 0 ? "danger" : "lime", size = 26, jitter = 12, rise = 56 } =
    options;
  const at = pointOf(target);
  const dx = (Math.random() - 0.5) * 2 * jitter;
  spawn(
    "fx-float",
    { x: at.x + dx, y: at.y },
    [
      { transform: "translate(-50%,-50%) translateY(0) scale(.4)", opacity: 0 },
      { transform: `translate(-50%,-50%) translateY(${-rise * 0.3}px) scale(1.25)`, opacity: 1, offset: 0.18 },
      { transform: `translate(-50%,-50%) translateY(${-rise * 0.8}px) scale(1)`, opacity: 1, offset: 0.7 },
      { transform: `translate(-50%,-50%) translateY(${-rise}px) scale(.9)`, opacity: 0 },
    ],
    { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)" },
    (el) => {
      el.textContent = label(value);
      el.style.color = color[tone];
      el.style.fontSize = `${size}px`;
    },
  );
}

export function FloatingNumber({
  value,
  x,
  y,
  tone = "lime",
  onDone,
}: {
  value: number | string;
  x: number;
  y: number;
  tone?: FloatTone;
  onDone?: () => void;
}) {
  useEffect(() => {
    const t = window.setTimeout(() => onDone?.(), 950);
    return () => window.clearTimeout(t);
  }, [onDone]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <motion.span
      className="fx-float"
      aria-hidden="true"
      style={{ left: x, top: y, color: color[tone], x: "-50%" }}
      initial={{ opacity: 0, y: 0, scale: 0.4 }}
      animate={{ opacity: [0, 1, 1, 0], y: -56, scale: [0.4, 1.25, 1, 0.9] }}
      transition={{ duration: 0.9, times: [0, 0.18, 0.7, 1], ease: "easeOut" }}
    >
      {label(value)}
    </motion.span>,
    document.body,
  );
}
