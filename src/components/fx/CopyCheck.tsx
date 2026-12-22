/*
 * A4 · Ícone que vira check (copiar código, convite enviado, "Pronto!").
 *
 *   import { SwapIcon, useFlag } from "@/components/fx";
 *   const [copied, flash] = useFlag(1600);
 *   <button onClick={() => { copy(); flash(); }}>
 *     <SwapIcon done={copied} idle={<Copy weight="bold" />} />  // check lime por padrão
 *     {copied ? "Copiado" : "Copiar"}
 *   </button>
 */
import { Check } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export function SwapIcon({ done, idle, check, size = 18 }: { done: boolean; idle: ReactNode; check?: ReactNode; size?: number }) {
  return (
    <span className="fx-swap" style={{ width: size, height: size }} aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        {done ? (
          <motion.span
            key="ok"
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
          >
            {check ?? <Check weight="bold" size={size} color="var(--lime-text)" />}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            {idle}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** Liga um estado por `ms` e desliga sozinho (feedback de "copiado", "enviado"). */
export function useFlag(ms = 1600): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = useCallback(() => {
    setOn(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOn(false), ms);
  }, [ms]);
  return [on, flash];
}
