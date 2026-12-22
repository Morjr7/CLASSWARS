/*
 * Tokens de movimento do ClassWars (espelham as variáveis --t-* e --ease-* de src/styles.css).
 *
 * Uso:
 *   import { spring, ease, dur } from "@/lib/motion";
 *   <motion.div whileTap={{ y: 2, transition: spring.press }} transition={spring.release} />
 *
 * Regras: anime só transform e opacity; entrada com ease.out, saída com ease.in (≈65% do tempo),
 * deslocamento com ease.inOut, mola para o que é tocado. Tudo respeita prefers-reduced-motion
 * (MotionConfig reducedMotion="user" na raiz + reducedMotion() nos efeitos imperativos).
 */
import type { Transition } from "framer-motion";

export const spring = {
  /** afundar: seco, sem quique */
  press: { type: "spring", stiffness: 700, damping: 30, mass: 0.6 },
  /** soltar: um quique pequeno */
  release: { type: "spring", stiffness: 500, damping: 18, mass: 0.7 },
  /** badge, número, toast */
  pop: { type: "spring", stiffness: 420, damping: 14 },
  /** indicador de aba, reordenar lista */
  layout: { type: "spring", stiffness: 380, damping: 32 },
  /** carimbo, medalha, troféu */
  heavy: { type: "spring", stiffness: 220, damping: 20, mass: 1.2 },
  /** cartas e peças */
  card: { type: "spring", stiffness: 260, damping: 24 },
} as const satisfies Record<string, Transition>;

export const ease = {
  out: [0.2, 0.8, 0.2, 1],
  in: [0.5, 0, 0.75, 0],
  inOut: [0.65, 0, 0.35, 1],
  back: [0.34, 1.56, 0.64, 1],
  backStrong: [0.2, 1.8, 0.4, 1],
  snap: [0.3, 0.7, 0.4, 1],
} as const satisfies Record<string, [number, number, number, number]>;

/** Durações em segundos (framer-motion). Em CSS: var(--t-press) etc. */
export const dur = {
  press: 0.08,
  hover: 0.14,
  fast: 0.18,
  base: 0.26,
  slow: 0.42,
  reward: 0.7,
} as const;

/** Cascata: 40ms por item, com teto de 8 itens (os seguintes entram juntos). */
export function staggerDelay(index: number, step = 0.04, cap = 8) {
  return Math.min(index, cap) * step;
}

/** true quando o usuário pediu menos movimento (seguro no SSR). */
export function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}

/** Vibração curta no celular (ignorada onde não existe ou com movimento reduzido). */
export function buzz(ms = 15) {
  if (typeof navigator === "undefined" || reducedMotion()) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* navegador sem suporte */
  }
}

/** Escalona camadas de feedback (0 / 40 / 80ms) sem bloquear o input. */
export function layered(steps: Array<() => void>, gapMs = 40) {
  steps.forEach((step, i) => {
    if (i === 0) step();
    else window.setTimeout(step, i * gapMs);
  });
}
