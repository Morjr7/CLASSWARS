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
  sx,
  sy,
  rotate,
}: {
  n: number;
  ox: number;
  oy: number;
  sx: number;
  sy: number;
  rotate: boolean;
}) {
  return (
    <>
      {(PIPS[n] ?? []).map(([px, py], i) => {
        const x = ox + (rotate ? py : px) * sx;
        const y = oy + (rotate ? px : py) * sy;
        const r = Math.min(sx, sy) * 0.1;
        // ponto em baixo-relevo: aro claro embaixo, miolo preto e brilho branco de 1px no topo
        return (
          <g key={i}>
            <circle cx={x} cy={y + 0.8} r={r + 0.4} fill="#ffffff" />
            <circle cx={x} cy={y} r={r} fill="#0a0a0a" />
            <ellipse cx={x} cy={y - r * 0.52} rx={r * 0.42} ry={r * 0.2} fill="#ffffff" opacity={0.85} />
          </g>
        );
      })}
    </>
  );
}

// Pedra marfim (#f6f5ef) com borda preta de 2px, cantos de 14% da largura, espessura chapada
// embaixo (forma, não gradiente), linha central preta com pino e pontos em relevo.
// Verso preto com divisa limão. Proporção 1:2.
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
  const d = 3.2; // espessura visível (lateral de baixo)
  const w = orient === "h" ? 2 * s : s;
  const h = orient === "h" ? s : 2 * s;
  const fw = w - 2;
  const fh = h - d - 2;
  const rx = s * 0.14;
  const cx = 1 + fw / 2;
  const cy = 1 + fh / 2;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      {/* espessura */}
      <rect
        x={1}
        y={1 + d}
        width={fw}
        height={fh}
        rx={rx}
        fill={faceDown ? "#000" : "#c9c1aa"}
        stroke="#0a0a0a"
        strokeWidth={2}
      />
      {faceDown ? (
        <>
          <rect x={1} y={1} width={fw} height={fh} rx={rx} fill="#141414" stroke="#0a0a0a" strokeWidth={2} />
          <rect x={4} y={4} width={fw - 6} height={fh - 6} rx={rx - 2} fill="none" stroke="#2e2e2e" strokeWidth={1} />
          <rect x={5} y={2.6} width={fw - 8} height={1.4} rx={0.7} fill="#3a3a3a" />
          <g
            transform={`translate(${cx} ${cy}) scale(${Math.min(fw, fh) / 40})`}
            fill="none"
            stroke="#c8f135"
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M-11 -5 -5.5 5 0 -5 5.5 5 11 -5" />
          </g>
        </>
      ) : (
        <>
          <rect x={1} y={1} width={fw} height={fh} rx={rx} fill="#f6f5ef" stroke="#0a0a0a" strokeWidth={2} />
          {/* brilho chapado no topo e sombra interna embaixo */}
          <rect x={1 + rx} y={2.6} width={fw - 2 * rx} height={1.6} rx={0.8} fill="#ffffff" />
          <rect x={1 + rx} y={fh - 1.8} width={fw - 2 * rx} height={1.4} rx={0.7} fill="#e4dfd0" />
          {orient === "h" ? (
            <>
              <line x1={cx} y1={6} x2={cx} y2={fh - 4} stroke="#0a0a0a" strokeWidth={2} strokeLinecap="round" />
              <line x1={cx + 1.6} y1={7} x2={cx + 1.6} y2={fh - 5} stroke="#ffffff" strokeWidth={0.8} />
            </>
          ) : (
            <>
              <line x1={6} y1={cy} x2={fw - 4} y2={cy} stroke="#0a0a0a" strokeWidth={2} strokeLinecap="round" />
              <line x1={7} y1={cy + 1.6} x2={fw - 5} y2={cy + 1.6} stroke="#ffffff" strokeWidth={0.8} />
            </>
          )}
          {/* pino */}
          <circle cx={cx} cy={cy} r={3} fill="#0a0a0a" />
          <circle cx={cx - 0.7} cy={cy - 0.9} r={1} fill="#ffffff" opacity={0.9} />
          <Half
            n={first}
            ox={1}
            oy={1}
            sx={orient === "h" ? fw / 2 : fw}
            sy={orient === "h" ? fh : fh / 2}
            rotate={orient === "h"}
          />
          <Half
            n={second}
            ox={orient === "h" ? 1 + fw / 2 : 1}
            oy={orient === "h" ? 1 : 1 + fh / 2}
            sx={orient === "h" ? fw / 2 : fw}
            sy={orient === "h" ? fh : fh / 2}
            rotate={orient === "h"}
          />
        </>
      )}
    </svg>
  );
}
