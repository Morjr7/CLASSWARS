// Embaralhar e distribuir no truco, estilo Megajogos (docs/referencias/jogos.md §3.5): o MAÇO
// inteiro aparece empilhado, faz 2 riffles (metades que se intercalam) e um corte, depois
// 3 cartas para cada um, ALTERNADAS (90ms entre cartas, 260ms por voo). Total ~1,6s
// (a vira gira depois, na mesa). Toque pula. Só transform/opacity.
import { useCallback, useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type TargetAndTransition,
  type Transition,
} from "framer-motion";
import { CardBack } from "./CardArt";

const DECK = 18;
const STACK_MS = 160;
const RIFFLE_MS = 260;
const CUT_MS = 200;
const DEAL_GAP = 90;
const DEAL_FLY = 260;
type Phase = "stack" | "riffle1" | "riffle2" | "cut" | "deal";

const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];
const stackY = (i: number) => -i * 0.6;

function Overlay({
  onDone,
  label,
  onArrive,
}: {
  onDone: () => void;
  label: string;
  onArrive: (slot: number) => void;
}) {
  const [phase, setPhase] = useState<Phase>("stack");
  useEffect(() => {
    const t1 = STACK_MS;
    const t2 = t1 + RIFFLE_MS;
    const t3 = t2 + RIFFLE_MS;
    const t4 = t3 + CUT_MS;
    const ids = [
      setTimeout(() => setPhase("riffle1"), t1),
      setTimeout(() => setPhase("riffle2"), t2),
      setTimeout(() => setPhase("cut"), t3),
      setTimeout(() => setPhase("deal"), t4),
      setTimeout(onDone, t4 + 5 * DEAL_GAP + DEAL_FLY + 40),
    ];
    return () => ids.forEach(clearTimeout);
  }, [onDone]);
  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onDone}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onDone()}
      className="absolute inset-0 z-40 flex cursor-pointer items-center justify-center bg-background/55"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.14 } }}
    >
      <div className="relative h-0 w-0">
        {Array.from({ length: DECK }, (_, i) => {
          const dealt = i >= DECK - 6;
          const di = DECK - 1 - i; // ordem de distribuição (do topo)
          const mine = di % 2 === 0;
          let anim: TargetAndTransition;
          let tr: Transition;
          if (phase === "stack") {
            // maço inteiro empilhado, entrando de cima
            anim = { x: 0, y: stackY(i), rotate: 0, opacity: 1 };
            tr = { duration: 0.14, delay: i * 0.003, ease: [0.2, 0.8, 0.2, 1] };
          } else if (phase === "riffle1" || phase === "riffle2") {
            // metades abrem para os lados e se intercalam de volta no meio
            const second = phase === "riffle2";
            const left = second ? i % 4 < 2 : i % 2 === 0;
            const side = left ? -1 : 1;
            const lvl = Math.floor(i / 2);
            anim = {
              x: [0, side * (second ? 40 : 46), side * 10, 0],
              y: [stackY(i), -lvl * 1.1 - (second ? 4 : 6), -i * 0.8 - 4, stackY(i)],
              rotate: [0, side * (second ? 10 : 12), side * 4, 0],
              opacity: 1,
            };
            tr = {
              duration: (RIFFLE_MS - 20) / 1000,
              delay: (left ? i : DECK - i) * 0.0035,
              ease: EASE,
              times: [0, 0.4, 0.8, 1],
            };
          } else if (phase === "cut") {
            // corte: metade de cima sai para a direita e volta por baixo
            const top = i >= DECK / 2;
            anim = {
              x: top ? [0, 42, 0] : [0, -10, 0],
              y: top ? [stackY(i), -16, stackY(i)] : [stackY(i), 4, stackY(i)],
              rotate: top ? [0, 7, 0] : [0, -3, 0],
              opacity: 1,
            };
            tr = { duration: (CUT_MS - 20) / 1000, ease: EASE, times: [0, 0.5, 1] };
          } else if (dealt) {
            const slot = Math.floor(di / 2);
            anim = {
              x: [0, (slot - 1) * 26, (slot - 1) * 52],
              y: [stackY(i), mine ? 70 : -70, mine ? 190 : -190],
              rotate: [0, mine ? 8 : -8, (slot - 1) * 8],
              opacity: [1, 1, 0],
            };
            tr = {
              duration: DEAL_FLY / 1000,
              delay: (di * DEAL_GAP) / 1000,
              ease: [0.2, 0.8, 0.2, 1],
              times: [0, 0.6, 1],
            };
          } else {
            anim = { x: 0, y: stackY(i), rotate: 0, opacity: 1 };
            tr = { duration: 0.2 };
          }
      return (
            <motion.div
              key={i}
              className="absolute left-[-22px] top-[-31px] w-[44px] will-change-transform"
              style={{ filter: "drop-shadow(0 2px 0 #000)", zIndex: i }}
              initial={{ x: 0, y: -24, opacity: 0, rotate: 0 }}
              animate={anim}
              onAnimationComplete={() => {
                if (phase === "deal" && dealt && mine) onArrive(Math.floor(di / 2));
              }}
              transition={tr}
            >
              <CardBack className="block h-auto w-full" />
            </motion.div>
          );
        })}
      </div>
      <span className="absolute inset-x-0 bottom-3 text-center text-[11px] font-extrabold uppercase tracking-[0.12em] text-[color:var(--lime)]">
        {label}
      </span>
    </motion.div>
  );
}

export function TrucoShuffle({
  handKey,
  enabled,
  label,
  onArrive,
  onDone,
}: {
  handKey: string;
  enabled: boolean;
  label: string;
  onArrive: (slot: number) => void;
  onDone: () => void;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<string | null>(enabled ? handKey : null);
  const [last, setLast] = useState(handKey);
  if (last !== handKey && enabled) {
    setLast(handKey);
    if (enabled) setOpen(handKey);
  }
  const finish = useCallback(() => {
    setOpen(null);
    onDone();
  }, [onDone]);
  return (
    <AnimatePresence>
      {open && enabled && !reduce && (
        <Overlay key={open} label={label} onArrive={onArrive} onDone={finish} />
      )}
    </AnimatePresence>
  );
}
