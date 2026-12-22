/*
 * E1 · Carimbo que bate com rotação ("VITÓRIA!", "EMPATE", "DERROTA", "TRUCO!").
 *
 *   import { Stamp } from "@/components/fx";
 *   <Stamp tone="win" onLand={() => shake.add(0.45)}>Vitória!</Stamp>
 *   <Stamp tone="draw">Empate</Stamp>     // borda branca, quique menor
 *   <Stamp tone="loss">Derrota</Stamp>    // cinza, sem overshoot
 *   <Stamp tone="danger" size="md">Truco!</Stamp>
 * Troque a `key` para bater de novo. Com movimento reduzido aparece com fade.
 */
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export type StampTone = "win" | "draw" | "loss" | "danger";

export function Stamp({
  children,
  tone = "win",
  size = "lg",
  rotate = -6,
  delay = 0,
  onLand,
  className = "",
}: {
  children: ReactNode;
  tone?: StampTone;
  size?: "md" | "lg";
  rotate?: number;
  delay?: number;
  onLand?: () => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const soft = tone === "loss";
  return (
    <motion.div
      role="status"
      className={`fx-stamp ${className}`}
      data-tone={tone}
      data-size={size}
      initial={reduce ? { opacity: 0, rotate } : { scale: 3.2, opacity: 0, rotate: rotate - 12 }}
      animate={{ scale: 1, opacity: 1, rotate }}
      transition={
        reduce
          ? { duration: 0.15 }
          : { type: "spring", stiffness: 520, damping: soft ? 30 : tone === "draw" ? 22 : 16, mass: 1.1, delay }
      }
      onAnimationComplete={() => onLand?.()}
    >
      {children}
    </motion.div>
  );
}
