/*
 * E5 · Foguinho de streak: chama "viva" em loop leve; quando `bumped`, dá um salto.
 * Um único loop por tela (não use vários foguinhos animando juntos).
 *
 *   import { Streak } from "@/components/fx";
 *   <Streak count={3} label="vitórias seguidas" />
 *   <Streak count={days} bumped={justIncreased} still />  // still: sem loop (listas)
 */
import { Fire } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "framer-motion";
import { Odometer } from "./CountUp";

export function Streak({
  count,
  bumped = false,
  still = false,
  label,
  size = 22,
}: {
  count: number;
  bumped?: boolean;
  still?: boolean;
  label?: string;
  size?: number;
}) {
  const reduce = useReducedMotion();
  const alive = count > 0;
  const loop = alive && !still && !reduce && !bumped;
  return (
    <span className="fx-streak" data-on={alive ? "" : undefined} aria-label={label ? `${count} ${label}` : String(count)}>
      <motion.span
        className="fx-streak-flame"
        key={bumped ? `b${count}` : "idle"}
        {...(reduce
          ? {}
          : bumped
            ? { animate: { scale: [1, 0.8, 1.45, 1], rotate: [0, -8, 6, 0], y: [0, 2, -6, 0] } }
            : loop
              ? { animate: { scaleY: [1, 1.08, 0.96, 1.04, 1], scaleX: [1, 0.96, 1.03, 0.98, 1] } }
              : {})}
        transition={bumped ? { duration: 0.6, ease: "easeOut" } : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <Fire weight="fill" size={size} />
      </motion.span>
      <Odometer value={count} />
      {label && <span className="fx-streak-label">{label}</span>}
    </span>
  );
}
