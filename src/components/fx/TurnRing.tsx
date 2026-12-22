/*
 * F3 · Anel do tempo da jogada: esvazia; nos últimos `warnAt` segundos fica vermelho e o número dá um tique.
 * (pathLength anima stroke-dashoffset num SVG pequeno: exceção controlada à regra transform/opacity.)
 *
 *   import { TurnRing } from "@/components/fx";
 *   <TurnRing left={secondsLeft} total={30} />
 *   <TurnRing left={8} total={60} size={48} warnAt={10} />
 */
import { motion, useReducedMotion } from "framer-motion";

export function TurnRing({ left, total, size = 40, warnAt = 5 }: { left: number; total: number; size?: number; warnAt?: number }) {
  const reduce = useReducedMotion();
  const warn = left <= warnAt;
  const shown = Math.max(0, Math.ceil(left));
  return (
    <span className="fx-turn" data-warn={warn ? "" : undefined} style={{ width: size, height: size }} role="timer" aria-label={`${shown}s`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" fill="none" stroke="var(--surface-3)" strokeWidth="4" />
        <motion.circle
          cx="18"
          cy="18"
          r="15"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          stroke={warn ? "var(--danger)" : "var(--lime)"}
          initial={false}
          animate={{ pathLength: Math.max(0, Math.min(1, left / total)) }}
          transition={reduce ? { duration: 0 } : { duration: 1, ease: "linear" }}
        />
      </svg>
      <motion.b key={shown} {...(warn && !reduce ? { animate: { scale: [1.35, 1] } } : {})} transition={{ duration: 0.25 }}>
        {shown}
      </motion.b>
    </span>
  );
}
