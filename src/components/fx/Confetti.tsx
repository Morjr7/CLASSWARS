/*
 * E2 · Confete chapado sem dependência (24 peças DOM, só transform/opacity). Máximo 1 vez por tela.
 * Cores: lime + texto; dourado só com `trophy`. Desligado com movimento reduzido.
 *
 *   import { Confetti } from "@/components/fx";
 *   {won && <Confetti key={matchId} />}
 *   <Confetti trophy pieces={32} origin={{ x: 0.5, y: 0.3 }} onDone={() => setParty(false)} />
 */
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";

type Piece = { x: number; up: number; fall: number; rot: number; d: number; delay: number; c: string; w: number; h: number };

export function Confetti({
  pieces = 24,
  trophy = false,
  origin = { x: 0.5, y: 0.35 },
  onDone,
}: {
  pieces?: number;
  trophy?: boolean;
  /** fração da tela (0..1) de onde o confete sai */
  origin?: { x: number; y: number };
  onDone?: () => void;
}) {
  const reduce = useReducedMotion();
  const list = useMemo<Piece[]>(() => {
    const colors = trophy ? ["var(--lime)", "var(--text)", "var(--gold)"] : ["var(--lime)", "var(--text)"];
    return Array.from({ length: Math.min(pieces, 48) }, (_, i) => {
      const shape = i % 3;
      return {
        x: (Math.random() - 0.5) * Math.min(720, (typeof window !== "undefined" ? window.innerWidth : 720) * 0.95),
        up: -180 - Math.random() * 160,
        fall: 420 + Math.random() * 260,
        rot: (Math.random() - 0.5) * 1080,
        d: 1.5 + Math.random() * 0.7,
        delay: (i % 6) * 0.025,
        c: colors[i % colors.length]!,
        w: shape === 0 ? 6 : shape === 1 ? 10 : 8,
        h: shape === 0 ? 12 : shape === 1 ? 3 : 8,
      };
    });
  }, [pieces, trophy]);
  useEffect(() => {
    const t = window.setTimeout(() => onDone?.(), reduce ? 0 : 2400);
    return () => window.clearTimeout(t);
  }, [onDone, reduce]);
  if (reduce || typeof document === "undefined") return null;
  return createPortal(
    <div className="fx-confetti" aria-hidden="true" style={{ left: `${origin.x * 100}%`, top: `${origin.y * 100}%` }}>
      {list.map((p, i) => (
        <motion.i
          key={i}
          style={{ background: p.c, width: p.w, height: p.h }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: p.x, y: [0, p.up, p.fall], rotate: p.rot, opacity: [1, 1, 0] }}
          transition={{ duration: p.d, delay: p.delay, ease: [0.2, 0.6, 0.4, 1], times: [0, 0.3, 1] }}
        />
      ))}
    </div>,
    document.body,
  );
}
