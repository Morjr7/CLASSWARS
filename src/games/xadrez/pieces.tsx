// Peças de xadrez ORIGINAIS do ClassWars: formas chapadas, simples, contorno grosso (estilo uniforme de time).
import type { ChessColor, ChessPieceType } from "./engine";

const FILL: Record<ChessColor, string> = { w: "#f7f7f2", b: "#141414" };
const STROKE: Record<ChessColor, string> = { w: "#141414", b: "#f2f2ee" };

function Shapes({ type, ink }: { type: ChessPieceType; ink: string }) {
  switch (type) {
    case "p":
      return (
        <>
          <path d="M38 80 C38 64 43 56 50 52 C57 56 62 64 62 80 Z" />
          <circle cx="50" cy="36" r="13" />
          <rect x="24" y="78" width="52" height="12" rx="4" />
        </>
      );
    case "r":
      return (
        <>
          <path d="M31 78 L34 44 H66 L69 78 Z" />
          <path d="M26 44 V20 H37 V28 H45 V20 H55 V28 H63 V20 H74 V44 Z" />
          <rect x="22" y="78" width="56" height="12" rx="4" />
        </>
      );
    case "n":
      return (
        <>
          <path d="M30 80 H74 C75 62 72 48 66 38 C60 26 52 18 42 16 L39 8 L33 17 C27 22 21 32 19 42 C18 49 22 53 28 52 C33 51 37 47 43 46 C41 56 33 64 30 80 Z" />
          <circle cx="37" cy="30" r="3.5" fill={ink} stroke="none" />
          <rect x="24" y="78" width="54" height="12" rx="4" />
        </>
      );
    case "b":
      return (
        <>
          <path d="M37 80 C39 72 42 67 44 63 H56 C58 67 61 72 63 80 Z" />
          <path d="M50 19 C62 29 67 41 63 53 C61 59 56 63 50 63 C44 63 39 59 37 53 C33 41 38 29 50 19 Z" />
          <path d="M57 32 L47 44" fill="none" />
          <circle cx="50" cy="14" r="5" />
          <rect x="24" y="78" width="52" height="12" rx="4" />
        </>
      );
    case "q":
      return (
        <>
          <path d="M27 78 L20 36 L35 54 L40 27 L50 50 L60 27 L65 54 L80 36 L73 78 Z" />
          <circle cx="20" cy="31" r="5" />
          <circle cx="40" cy="22" r="5" />
          <circle cx="60" cy="22" r="5" />
          <circle cx="80" cy="31" r="5" />
          <rect x="22" y="78" width="56" height="12" rx="4" />
        </>
      );
    case "k":
      return (
        <>
          <path d="M28 78 C26 64 21 53 25 45 C29 37 42 38 50 49 C58 38 71 37 75 45 C79 53 74 64 72 78 Z" />
          <path d="M45 8 H55 V17 H63 V26 H55 V40 H45 V26 H37 V17 H45 Z" />
          <path d="M31 66 H69" fill="none" />
          <rect x="22" y="78" width="56" height="12" rx="4" />
        </>
      );
  }
}

export function PieceSvg({
  type,
  color,
  className,
}: {
  type: ChessPieceType;
  color: ChessColor;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill={FILL[color]}
      stroke={STROKE[color]}
      strokeWidth={4.5}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Shapes type={type} ink={STROKE[color]} />
    </svg>
  );
}
