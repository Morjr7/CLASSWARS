// Pedra de dominó em SVG chapado (desenho original). Sem texto: rótulo vem de quem usa.
const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[0.5, 0.5]],
  2: [
    [0.27, 0.27],
    [0.73, 0.73],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.27, 0.24],
    [0.73, 0.24],
    [0.27, 0.5],
    [0.73, 0.5],
    [0.27, 0.76],
    [0.73, 0.76],
  ],
};

function Half({
  n,
  ox,
  oy,
  s,
  rotate,
}: {
  n: number;
  ox: number;
  oy: number;
  s: number;
  rotate: boolean;
}) {
  return (
    <>
      {(PIPS[n] ?? []).map(([px, py], i) => {
        const x = rotate ? py : px;
        const y = rotate ? px : py;
        return <circle key={i} cx={ox + x * s} cy={oy + y * s} r={s * 0.095} fill="#0a0a0a" />;
      })}
    </>
  );
}

export function TileSvg({
  first,
  second,
  orient,
  faceDown = false,
  className,
}: {
  first: number;
  second: number;
  orient: "h" | "v";
  faceDown?: boolean;
  className?: string;
}) {
  const s = 40;
  const w = orient === "h" ? 2 * s : s;
  const h = orient === "h" ? s : 2 * s;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      {faceDown ? (
        <>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={6}
            fill="#1c1c1c"
            stroke="#3a3a3a"
            strokeWidth={2}
          />
          {/* duas divisas (marca W) */}
          <g
            transform={`translate(${w / 2} ${h / 2}) scale(${Math.min(w, h) / 40})`}
            fill="none"
            stroke="#c8f135"
            strokeWidth={3}
            strokeLinejoin="miter"
          >
            <path d="M-11 -5 -5.5 5 0 -5 5.5 5 11 -5" opacity={0.85} />
          </g>
        </>
      ) : (
        <>
          <rect
            x={1}
            y={1}
            width={w - 2}
            height={h - 2}
            rx={6}
            fill="#f2f1ee"
            stroke="#0a0a0a"
            strokeWidth={2}
          />
          <rect x={3} y={h - 6} width={w - 6} height={3} rx={1.5} fill="#d8d6cf" />
          {orient === "h" ? (
            <line x1={s} y1={6} x2={s} y2={h - 6} stroke="#0a0a0a" strokeWidth={2} />
          ) : (
            <line x1={6} y1={s} x2={w - 6} y2={s} stroke="#0a0a0a" strokeWidth={2} />
          )}
          <Half n={first} ox={0} oy={0} s={s} rotate={orient === "h"} />
          <Half
            n={second}
            ox={orient === "h" ? s : 0}
            oy={orient === "h" ? 0 : s}
            s={s}
            rotate={orient === "h"}
          />
        </>
      )}
    </svg>
  );
}
