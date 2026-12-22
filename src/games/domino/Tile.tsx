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
  ink,
}: {
  n: number;
  ox: number;
  oy: number;
  s: number;
  rotate: boolean;
  ink: string;
}) {
  return (
    <>
      {(PIPS[n] ?? []).map(([px, py], i) => {
        const x = ox + (rotate ? py : px) * s;
        const y = oy + (rotate ? px : py) * s;
        const r = s * 0.088;
        // baixo-relevo: borda clara embaixo, sombra em cima, miolo
        return (
          <g key={i}>
            <circle cx={x} cy={y + 0.7} r={r + 0.5} fill="rgba(255,255,255,.55)" />
            <circle cx={x} cy={y} r={r} fill={ink} />
            <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.35} fill="rgba(0,0,0,.35)" />
          </g>
        );
      })}
    </>
  );
}

// Pedra marfim com espessura chapada (lateral inferior/direita), cantos arredondados,
// linha central gravada e pino metálico. Verso preto com divisa limão.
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
  const d = 3.5; // espessura visível
  const w = orient === "h" ? 2 * s : s;
  const h = orient === "h" ? s : 2 * s;
  const fw = w - d - 1;
  const fh = h - d - 1;
  const ink = "#121212";
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      aria-hidden="true"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      {/* corpo / lateral */}
      <rect
        x={1 + d * 0.6}
        y={1 + d}
        width={fw}
        height={fh}
        rx={7}
        fill={faceDown ? "#000" : "#b9b2a0"}
        stroke="#0a0a0a"
        strokeWidth={1.5}
      />
      {faceDown ? (
        <>
          <rect x={1} y={1} width={fw} height={fh} rx={7} fill="#161616" stroke="#0a0a0a" strokeWidth={1.5} />
          <rect x={3.5} y={3.5} width={fw - 5} height={fh - 5} rx={5} fill="none" stroke="#2c2c2c" strokeWidth={1} />
          <g
            transform={`translate(${1 + fw / 2} ${1 + fh / 2}) scale(${Math.min(fw, fh) / 40})`}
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
          <rect x={1} y={1} width={fw} height={fh} rx={7} fill="#f4efe2" stroke="#0a0a0a" strokeWidth={1.5} />
          {/* brilho chapado na borda superior */}
          <rect x={4} y={3} width={fw - 6} height={2} rx={1} fill="#fffdf6" />
          {/* sombra interna inferior */}
          <rect x={4} y={fh - 3} width={fw - 6} height={2} rx={1} fill="#e2dac6" />
          {orient === "h" ? (
            <>
              <line x1={1 + fw / 2} y1={6} x2={1 + fw / 2} y2={fh - 4} stroke="#8d8676" strokeWidth={1.6} />
              <line x1={1.9 + fw / 2} y1={6} x2={1.9 + fw / 2} y2={fh - 4} stroke="#fffdf6" strokeWidth={0.8} />
            </>
          ) : (
            <>
              <line x1={6} y1={1 + fh / 2} x2={fw - 4} y2={1 + fh / 2} stroke="#8d8676" strokeWidth={1.6} />
              <line x1={6} y1={1.9 + fh / 2} x2={fw - 4} y2={1.9 + fh / 2} stroke="#fffdf6" strokeWidth={0.8} />
            </>
          )}
          {/* pino metálico */}
          <circle cx={1 + fw / 2} cy={1 + fh / 2} r={3.2} fill="#5b5b5b" stroke="#0a0a0a" strokeWidth={1} />
          <circle cx={0.3 + fw / 2} cy={0.3 + fh / 2} r={1.3} fill="#d9d9d9" />
          <Half n={first} ox={1} oy={1} s={orient === "h" ? fw / 2 : fw} rotate={orient === "h"} ink={ink} />
          <Half
            n={second}
            ox={orient === "h" ? 1 + fw / 2 : 1}
            oy={orient === "h" ? 1 : 1 + fh / 2}
            s={orient === "h" ? fw / 2 : fw}
            rotate={orient === "h"}
            ink={ink}
          />
        </>
      )}
    </svg>
  );
}
