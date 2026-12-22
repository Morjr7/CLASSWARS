// Navios vistos de cima, em SVG chapado. Cada tipo tem silhueta própria.
import type { Dir, ShipId } from "./engine";

const U = 20;

function Hull({ id, len, stroke, fill, deck }: { id: ShipId; len: number; stroke: string; fill: string; deck: string }) {
  const L = len * U;
  const sw = 1.6;
  switch (id) {
    case "porta-avioes":
      return (
        <g>
          <path d={`M3 4 H${L - 10} L${L - 2} 10 L${L - 10} 16 H3 Z`} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d={`M8 10 H${L - 14}`} stroke={deck} strokeWidth={1} strokeDasharray="5 4" />
          <path d={`M10 6.5 L${L * 0.45} 13.5`} stroke={deck} strokeWidth={0.8} opacity={0.7} />
          <rect x={L * 0.62} y={1.5} width={10} height={5} rx={1} fill={stroke} />
        </g>
      );
    case "encouracado":
      return (
        <g>
          <path d={`M4 10 Q8 3.5 18 3.5 H${L - 14} Q${L - 3} 5 ${L - 2} 10 Q${L - 3} 15 ${L - 14} 16.5 H18 Q8 16.5 4 10Z`} fill={fill} stroke={stroke} strokeWidth={sw} />
          {[0.22, 0.4, 0.72].map((f, i) => (
            <g key={i}>
              <circle cx={L * f} cy={10} r={3.4} fill={deck} stroke={stroke} strokeWidth={1} />
              <path d={`M${L * f} 10 H${L * f + (i === 2 ? -8 : 8)}`} stroke={stroke} strokeWidth={1.6} />
            </g>
          ))}
          <rect x={L * 0.52} y={6.5} width={7} height={7} rx={1} fill={stroke} />
        </g>
      );
    case "cruzador":
      return (
        <g>
          <path d={`M3 10 Q7 5 16 5 H${L - 12} L${L - 2} 10 L${L - 12} 15 H16 Q7 15 3 10Z`} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx={L * 0.25} cy={10} r={2.8} fill={deck} stroke={stroke} strokeWidth={1} />
          <circle cx={L * 0.75} cy={10} r={2.8} fill={deck} stroke={stroke} strokeWidth={1} />
          <rect x={L * 0.43} y={7} width={8} height={6} rx={1} fill={stroke} />
        </g>
      );
    case "submarino":
      return (
        <g>
          <rect x={3} y={6} width={L - 6} height={8} rx={4} fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x={L * 0.4} y={7.5} width={9} height={5} rx={2.5} fill={stroke} />
          <path d={`M3 10 H0.5 M${L - 3} 10 H${L - 0.5}`} stroke={stroke} strokeWidth={1.2} />
        </g>
      );
    default:
      return (
        <g>
          <path d={`M3 10 Q6 5.5 13 5.5 H${L - 10} L${L - 2} 10 L${L - 10} 14.5 H13 Q6 14.5 3 10Z`} fill={fill} stroke={stroke} strokeWidth={sw} />
          <circle cx={L * 0.68} cy={10} r={2.4} fill={deck} stroke={stroke} strokeWidth={1} />
          <rect x={L * 0.3} y={7.5} width={6} height={5} rx={1} fill={stroke} />
        </g>
      );
  }
}

export function ShipSvg({ id, len, dir, kind }: { id: ShipId; len: number; dir: Dir; kind: string }) {
  const L = len * U;
  const pal =
    kind === "bad"
      ? { stroke: "#e0453c", fill: "#2a1211", deck: "#e0453c" }
      : kind === "preview"
        ? { stroke: "#c8f135", fill: "rgba(200,241,53,.12)", deck: "#c8f135" }
        : kind === "sunk"
          ? { stroke: "#e0453c", fill: "#1a1a1a", deck: "#3a3a3a" }
          : kind === "sel"
            ? { stroke: "#c8f135", fill: "#262626", deck: "#c8f135" }
            : { stroke: "#f4f2ec", fill: "#262626", deck: "#8a8a8a" };
  const vw = dir === "h" ? L : U;
  const vh = dir === "h" ? U : L;
  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} width="100%" height="100%" aria-hidden="true" style={{ display: "block", overflow: "visible" }}>
      <g transform={dir === "v" ? `translate(${U} 0) rotate(90)` : undefined} strokeDasharray={kind === "preview" ? "3 2" : undefined}>
        <Hull id={id} len={len} {...pal} />
        {kind === "sunk" && (
          <path d={`M4 4 L${L - 4} 16 M4 16 L${L - 4} 4`} stroke="#e0453c" strokeWidth={1.2} opacity={0.6} />
        )}
      </g>
    </svg>
  );
}
