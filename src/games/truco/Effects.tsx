import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";

/** Mão espalmada que "bate" na mesa (entra grande e cinza, encolhe com impacto). */
export function HandSlam({ level, flip }: { level: number; flip: boolean }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  const k = Math.min(4, Math.max(1, level));
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className="pointer-events-none absolute"
      style={{ width: 72 + k * 8, height: 72 + k * 8, [flip ? "top" : "bottom"]: 6, left: "12%" }}
      initial={{ scale: 3, opacity: 0, rotate: flip ? 160 : -20 }}
      animate={{ scale: [3, 0.85, 1], opacity: [0, 0.9, 0.9, 0], rotate: flip ? 170 : -12 }}
      transition={{ duration: 1.1, times: [0, 0.18, 0.3, 1], ease: "easeOut" }}
    >
      <path
        d="M20 58c-6-4-12-14-14-22-1-3 3-5 5-2l5 8V12c0-3 5-3 5 0v18-24c0-3 5-3 5 0v24-22c0-3 5-3 5 0v22-18c0-3 5-3 5 0v26c0 12-4 20-10 22z"
        fill="#9a9a9a"
        stroke="#000"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* linhas de impacto */}
      <g stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
        <path d="M2 20l6 4M4 8l7 8M58 18l-5 5M62 32h-6" />
      </g>
    </motion.svg>
  );
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Vidro trincado: rachaduras radiais saindo do ponto de impacto, cobrindo a metade
 * (topo = adversário / base = você) do tabuleiro. Não bloqueia cliques.
 */
export function ZapCrack({
  half,
  impactX,
  seed,
  label,
  alert,
}: {
  half: "top" | "bottom";
  impactX: number;
  seed: number;
  label: string;
  alert: string;
}) {
  const reduce = useReducedMotion();
  const paths = useMemo(() => {
    const r = rng(seed);
    const cx = impactX;
    const cy = half === "top" ? 60 : 40;
    const out: string[] = [];
    const rings: string[] = [];
    const n = 11;
    const ends: [number, number][][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.4;
      let x = cx,
        y = cy;
      let d = `M${cx.toFixed(1)} ${cy.toFixed(1)}`;
      const pts: [number, number][] = [];
      const len = 55 + r() * 45;
      for (let s = 1; s <= 5; s++) {
        const dist = (len / 5) * s;
        const jit = (r() - 0.5) * 0.35;
        x = cx + Math.cos(a + jit) * dist * 1.6;
        y = cy + Math.sin(a + jit) * dist * 0.7;
        d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        pts.push([x, y]);
        if (r() < 0.25) {
          const b = a + (r() - 0.5) * 1.4;
          out.push(
            `M${x.toFixed(1)} ${y.toFixed(1)} L${(x + Math.cos(b) * 12).toFixed(1)} ${(y + Math.sin(b) * 6).toFixed(1)}`,
          );
        }
      }
      out.push(d);
      ends.push(pts);
    }
    // anéis concêntricos ligando raios vizinhos
    for (const ring of [0, 1, 2]) {
      for (let i = 0; i < n; i++) {
        const p = ends[i]![ring]!;
        const q = ends[(i + 1) % n]![ring]!;
        if (r() < 0.7) rings.push(`M${p[0].toFixed(1)} ${p[1].toFixed(1)} L${q[0].toFixed(1)} ${q[1].toFixed(1)}`);
      }
    }
    return { cracks: out, rings, cx, cy };
  }, [seed, impactX, half]);

  return (
    <motion.div
      className={`pointer-events-none absolute inset-x-0 z-40 ${half === "top" ? "top-0" : "bottom-0"} h-1/2 overflow-hidden`}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      role="alert"
      aria-label={alert}
    >
      {!reduce && (
        <>
          <motion.div
            className="absolute inset-0 bg-white"
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.06 }}
          />
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <g fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
              {[...paths.cracks, ...paths.rings].map((d, i) => (
                <g key={i}>
                  <motion.path
                    d={d}
                    stroke="#000"
                    strokeWidth={3}
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.18, delay: i < paths.cracks.length ? 0 : 0.12 }}
                  />
                  <motion.path
                    d={d}
                    stroke="#fff"
                    strokeWidth={1.2}
                    vectorEffect="non-scaling-stroke"
                    style={{ filter: "drop-shadow(0 0 2px #fff)" }}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.18, delay: i < paths.cracks.length ? 0 : 0.12 }}
                  />
                </g>
              ))}
              <circle cx={paths.cx} cy={paths.cy} r={2.2} fill="#fff" />
            </g>
          </svg>
        </>
      )}
      <motion.div
        className="absolute flex size-[84px] items-center justify-center rounded-full border-[3px] border-[var(--lime)] bg-black font-black italic text-white shadow-[4px_4px_0_#000]"
        style={{
          left: `calc(${paths.cx}% - 42px)`,
          top: `calc(${paths.cy}% - 42px)`,
          fontSize: 28,
          color: "#fff",
        }}
        initial={reduce ? { opacity: 0 } : { scale: 2.6, rotate: -20, opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { scale: [2.6, 0.9, 1], rotate: -8, opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        {label}
      </motion.div>
    </motion.div>
  );
}

/** Estouro de faíscas curto em volta da carta vencedora da rodada. */
export function WinSparks({ seed }: { seed: number }) {
  const reduce = useReducedMotion();
  const sparks = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + r() * 0.5;
      const d = 34 + r() * 22;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: 3 + r() * 4, lime: i % 3 === 0 };
    });
  }, [seed]);
  if (reduce) return null;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      <motion.span
        className="absolute inset-0 rounded-[7px] bg-white"
        initial={{ opacity: 0.7 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
      />
      {sparks.map((p, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 rotate-45"
          style={{
            width: p.s,
            height: p.s,
            background: p.lime ? "var(--lime)" : "#fff",
            marginLeft: -p.s / 2,
            marginTop: -p.s / 2,
          }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.3 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      ))}
    </span>
  );
}

/** Selo circular "CORREU!" com bonequinho correndo. */
export function RanStamp({ text }: { text: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      role="alert"
    >
      <motion.div
        className="flex size-[150px] flex-col items-center justify-center rounded-full border-[5px] border-[var(--lime)] bg-black shadow-[6px_6px_0_#000]"
        initial={reduce ? { opacity: 0 } : { scale: 3, rotate: 20, opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { scale: [3, 0.9, 1], rotate: -8, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <motion.svg
          viewBox="0 0 48 48"
          width={56}
          height={56}
          aria-hidden="true"
          animate={reduce ? {} : { x: [0, 6, 0], rotate: [0, -4, 0] }}
          transition={{ duration: 0.35, repeat: 3 }}
        >
          <g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="30" cy="8" r="4" fill="#fff" />
            <path d="M28 15l-6 12 8 6v11M22 27l-8 12M26 18l9 6 6-2M26 18l-10 2-4 7" />
            <path d="M2 22h6M0 30h8M4 38h6" stroke="var(--lime)" strokeWidth="3" />
          </g>
        </motion.svg>
        <span
          className="font-black italic leading-none"
          style={{ color: "#fff", fontSize: 30, fontStretch: "75%", letterSpacing: "-0.02em" }}
        >
          {text}
        </span>
      </motion.div>
    </motion.div>
  );
}
