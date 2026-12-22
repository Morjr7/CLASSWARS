/*
 * C2 · Contadores que rolam.
 *
 *   import { CountUp, Odometer } from "@/components/fx";
 *   <CountUp to={xp} />                       // interpola (barato; XP, pontos)
 *   <CountUp from={1200} to={1234} pop />     // ao terminar, "pop" e fica lime por 400ms
 *   <Odometer value={score} />                // cada dígito é uma coluna 0-9 que desliza
 * Com movimento reduzido, mostra o valor final direto.
 */
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ease } from "@/lib/motion";

export function CountUp({
  to,
  from = 0,
  duration = 0.9,
  locale = "pt-BR",
  pop = true,
  className = "",
}: {
  to: number;
  from?: number;
  duration?: number;
  locale?: string;
  pop?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? to : from);
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString(locale));
  const [done, setDone] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (reduce) {
      mv.set(to);
      return;
    }
    const start = first.current ? from : mv.get();
    first.current = false;
    if (start === to) {
      mv.set(to);
      return;
    }
    const c = animate(mv, to, {
      duration,
      ease: ease.out,
      onComplete: () => pop && setDone((n) => n + 1),
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, reduce]);
  return (
    <motion.span
      key={done}
      className={`fx-count ${className}`}
      data-pop={done > 0 ? "" : undefined}
      aria-label={to.toLocaleString(locale)}
    >
      <motion.span aria-hidden="true">{text}</motion.span>
    </motion.span>
  );
}

const DIGITS = "0123456789".split("");

export function Odometer({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const chars = Math.round(value).toLocaleString("pt-BR").split("");
  let digitIndex = 0;
  return (
    <span className={`fx-odometer ${className}`} aria-label={String(value)} role="img">
      {chars.map((ch, i) => {
        // chave a partir da direita: as unidades continuam sendo a mesma coluna quando o número cresce
        const key = chars.length - i;
        if (!/\d/.test(ch))
          return (
            <span key={`s${key}`} className="fx-odometer-sep" aria-hidden="true">
              {ch}
            </span>
          );
        const d = Number(ch);
        const delay = (digitIndex++ % 6) * 0.03;
        return (
          <span key={key} className="fx-odometer-col" aria-hidden="true">
            <motion.span
              className="fx-odometer-strip"
              initial={false}
              animate={{ y: `-${d * 10}%` }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 18, delay }}
            >
              {DIGITS.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
