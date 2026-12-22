// Embaralhar e distribuir no truco (docs/referencias/jogos.md §3.5): corte rápido, riffle e
// 3 cartas para cada um, ALTERNADAS, 90ms entre cartas e 260ms por voo. Tudo abaixo de 1,6s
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

const DECK = 16;
const CUT_MS = 180;
const RIFFLE_MS = 300;
const DEAL_GAP = 90;
const DEAL_FLY = 260;
type Phase = "cut" | "riffle" | "deal";

function Overlay({
  onDone,
  label,
  onArrive,
}: {
  onDone: () => void;
  label: string;
  onArrive: (slot: number) => void;
}) {
  const [phase, setPhase] = useState<Phase>("cut");
  useEffect(() => {
    const a = setTimeout(() => setPhase("riffle"), CUT_MS);
    const b = setTimeout(() => setPhase("deal"), CUT_MS + RIFFLE_MS);
    const c = setTimeout(onDone, CUT_MS + RIFFLE_MS + 5 * DEAL_GAP + DEAL_FLY + 40);
    return () => [a, b, c].forEach(clearTimeout);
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
          const left = i % 2 === 0; // metade do corte
          const lvl = Math.floor(i / 2);
          const dealt = i >= DECK - 6;
          const di = DECK - 1 - i; // ordem de distribuição (do topo)
          const mine = di % 2 === 0;
          let anim: TargetAndTransition;
          let tr: Transition;
          if (phase === "cut") {
            anim = { x: left ? -40 : 40, y: -lvl * 1.2, rotate: left ? -6 : 6, opacity: 1 };
            tr = { duration: 0.16, ease: [0.2, 0.8, 0.2, 1] };
          } else if (phase === "riffle") {
            anim = {
              x: [left ? -44 : 44, left ? -14 : 14, 0],
              y: [-lvl * 1.2, -i * 0.8 - 6, -i * 0.6],
              rotate: [left ? -6 : 6, left ? -14 : 14, 0],
              opacity: 1,
            };
            tr = { duration: 0.24, delay: i * 0.004, ease: [0.65, 0, 0.35, 1] };
          } else if (dealt) {
            const slot = Math.floor(di / 2);
            anim = {
              x: [0, (slot - 1) * 26, (slot - 1) * 52],
              y: [-i * 0.6, mine ? 70 : -70, mine ? 190 : -190],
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
            anim = { x: 0, y: -i * 0.6, rotate: 0, opacity: 1 };
            tr = { duration: 0.2 };
          }
          return (
            <motion.div
              key={i}
              className="absolute left-[-22px] top-[-31px] w-[44px] will-change-transform"
              style={{ filter: "drop-shadow(0 2px 0 #000)", zIndex: i }}
              initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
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
