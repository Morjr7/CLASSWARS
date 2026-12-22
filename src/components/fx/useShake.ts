/*
 * C5 · Sacudida com decaimento (modelo de trauma: intensidade = trauma²).
 * SÓ no tabuleiro / mesa, nunca na página inteira com texto. Desligada com movimento reduzido.
 *
 *   import { useShake } from "@/components/fx";
 *   const shake = useShake();
 *   <motion.div style={shake.style}>…tabuleiro…</motion.div>
 *   shake.add(0.3) // leve | 0.5 acerto | 0.8 xeque-mate / afundou navio
 * Opções: useShake({ maxOffset: 6, maxAngle: 1.5, decayPerSec: 2.6 })
 */
import { useMotionValue, useReducedMotion, type MotionValue } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";

export type Shake = {
  style: { x: MotionValue<number>; y: MotionValue<number>; rotate: MotionValue<number> };
  add: (amount: number) => void;
  stop: () => void;
};

export function useShake({ maxOffset = 6, maxAngle = 1.5, decayPerSec = 2.6 } = {}): Shake {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const trauma = useRef(0);
  const frame = useRef(0);
  const last = useRef(0);
  const seed = useRef(Math.random() * 1000);
  const reduce = useReducedMotion();

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    trauma.current = 0;
    x.set(0);
    y.set(0);
    rotate.set(0);
  }, [x, y, rotate]);

  const tick = useCallback(
    (t: number) => {
      const dt = last.current ? t - last.current : 16;
      last.current = t;
      trauma.current = Math.max(0, trauma.current - (decayPerSec * dt) / 1000);
      if (trauma.current <= 0) {
        stop();
        return;
      }
      const s = trauma.current ** 2;
      const n = (k: number) => Math.sin(t * 0.045 + seed.current * k) * Math.cos(t * 0.031 * k);
      x.set(maxOffset * s * n(1));
      y.set(maxOffset * s * n(2.3));
      rotate.set(maxAngle * s * n(3.7));
      frame.current = requestAnimationFrame(tick);
    },
    [decayPerSec, maxAngle, maxOffset, rotate, stop, x, y],
  );

  const add = useCallback(
    (amount: number) => {
      if (reduce) return;
      trauma.current = Math.min(1, trauma.current + amount);
      if (!frame.current) {
        last.current = 0;
        frame.current = requestAnimationFrame(tick);
      }
    },
    [reduce, tick],
  );

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { style: { x, y, rotate }, add, stop };
}
