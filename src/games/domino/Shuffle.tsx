// Embaralhar e distribuir: 28 pedras viradas giram no centro, se esbarram e voam
// 7 para cada jogador; o resto forma o monte. Toque pula. Só transform/opacity.
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TileSvg } from "./Tile";

const N = 28;
const PER = 7;

function rand(seed: number) {
  let x = seed * 9301 + 49297;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

export function DominoShuffle({
  handNo,
  onDone,
  skipLabel,
}: {
  handNo: number;
  onDone: () => void;
  skipLabel: string;
}) {
  const [phase, setPhase] = useState<"mix" | "deal">("mix");
  const paths = useMemo(() => {
    const r = rand(handNo + 7);
    return Array.from({ length: N }, (_, i) => {
      const a0 = r() * Math.PI * 2;
      const rad = 18 + r() * 46;
      const turns = (r() > 0.5 ? 1 : -1) * (0.8 + r() * 0.9);
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = a0 + turns * Math.PI * 2 * (k / 5);
        const rr = rad * (0.6 + 0.4 * Math.sin(k * 1.7 + i));
        return { x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.6, rot: (a * 180) / Math.PI + r() * 40 };
      });
      return pts;
    });
  }, [handNo]);

  useEffect(() => {
    const a = setTimeout(() => setPhase("deal"), 1500);
    const b = setTimeout(onDone, 1500 + N * 45 + 650);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [onDone]);

  return (
    <motion.div
      className="dm-shuffle"
      role="button"
      tabIndex={0}
      aria-label={skipLabel}
      onClick={onDone}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onDone()}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
    >
      <div className="dm-shuffle-c">
        {paths.map((pts, i) => {
          // ordem da distribuição: alterna eu / adversário, depois monte
          const dealt = i < PER * 2;
          const mine = dealt && i % 2 === 0;
          const slot = Math.floor(i / 2);
          const target = dealt
            ? { x: (slot - 3) * 26, y: mine ? 190 : -190, rotate: 0, scale: mine ? 1.1 : 0.7 }
            : { x: 120 + ((i - 14) % 3) * 3, y: -150 - ((i - 14) % 7) * 2, rotate: 0, scale: 0.6 };
          return (
            <motion.div
              key={i}
              className="dm-shuffle-t"
              initial={{ x: 0, y: 0, rotate: 90, opacity: 0, scale: 0.8 }}
              animate={
                phase === "mix"
                  ? {
                      x: pts.map((p) => p.x),
                      y: pts.map((p) => p.y),
                      rotate: pts.map((p) => p.rot),
                      opacity: 1,
                      scale: 1,
                    }
                  : { ...target, opacity: dealt ? 0 : 0.0 }
              }
              transition={
                phase === "mix"
                  ? { duration: 1.5, ease: "easeInOut", times: [0, 0.2, 0.4, 0.6, 0.8, 1] }
                  : {
                      delay: i * 0.045,
                      duration: 0.42,
                      ease: [0.2, 0.8, 0.3, 1],
                      opacity: { delay: i * 0.045 + 0.32, duration: 0.15 },
                    }
              }
            >
              <TileSvg first={0} second={0} orient="v" faceDown />
            </motion.div>
          );
        })}
      </div>
      <span className="dm-shuffle-skip">{skipLabel}</span>
    </motion.div>
  );
}
