// Peças de xadrez ORIGINAIS do ClassWars, estilo "figurinha de time": silhueta cheia e larga,
// contorno grosso, sombra sólida curta (deslocada, sem desfoque) e detalhe limão no rei e na dama.
// Legibilidade: a branca usa contorno quase preto + miolo marfim; a preta usa miolo preto + um filete
// interno claro, então as duas se destacam em casa clara e escura (inclusive no tema claro).
import type { ChessColor, ChessPieceType } from "./engine";

const FILL: Record<ChessColor, string> = { w: "#fbfaf3", b: "#151515" };
const STROKE: Record<ChessColor, string> = { w: "#111111", b: "#0a0a0a" };
const DETAIL: Record<ChessColor, string> = { w: "#111111", b: "#f1f1ea" };
const LIME = "#c8f135";

/** Corpo (silhueta) de cada peça. Desenhado 3x: sombra, corpo, e detalhes por cima. */
function Body({ type }: { type: ChessPieceType }) {
  switch (type) {
    case "p":
      return (
        <>
          <circle cx="50" cy="31" r="14" />
          <path d="M36 50 C36 45 42 43 50 43 C58 43 64 45 64 50 L61 54 C64 62 67 70 70 76 H30 C33 70 36 62 39 54 Z" />
          <path d="M22 88 C22 80 27 76 34 76 H66 C73 76 78 80 78 88 Z" />
        </>
      );
    case "r":
      return (
        <>
          <path d="M24 14 H36 V22 H44 V14 H56 V22 H64 V14 H76 V36 L70 40 V68 L76 74 H24 L30 68 V40 L24 36 Z" />
          <path d="M18 90 C18 80 22 74 30 74 H70 C78 74 82 80 82 90 Z" />
        </>
      );
    case "n":
      return (
        <>
          <path d="M30 76 C30 64 36 58 44 52 C40 52 34 54 28 58 C22 61 15 57 16 50 C17 42 26 34 32 26 C34 20 36 14 40 9 L45 17 C50 15 56 15 61 18 C72 24 78 38 78 54 C78 62 77 70 76 76 Z" />
          <path d="M18 90 C18 80 22 76 30 76 H72 C79 76 83 80 83 90 Z" />
        </>
      );
    case "b":
      return (
        <>
          <circle cx="50" cy="11" r="6" />
          <path d="M50 17 C64 26 70 38 68 50 C67 57 61 62 50 62 C39 62 33 57 32 50 C30 38 36 26 50 17 Z" />
          <path d="M36 62 H64 L62 68 C64 70 66 72 67 76 H33 C34 72 36 70 38 68 Z" />
          <path d="M18 90 C18 80 23 76 31 76 H69 C77 76 82 80 82 90 Z" />
        </>
      );
    case "q":
      return (
        <>
          <circle cx="15" cy="30" r="6" />
          <circle cx="32" cy="19" r="6" />
          <circle cx="50" cy="14" r="6.5" />
          <circle cx="68" cy="19" r="6" />
          <circle cx="85" cy="30" r="6" />
          <path d="M26 74 L17 34 L33 52 L34 24 L46 48 L50 20 L54 48 L66 24 L67 52 L83 34 L74 74 Z" />
          <path d="M16 90 C16 80 21 74 29 74 H71 C79 74 84 80 84 90 Z" />
        </>
      );
    case "k":
      return (
        <>
          <path d="M45 4 H55 V12 H63 V21 H55 V30 H45 V21 H37 V12 H45 Z" />
          <path d="M26 74 C22 64 14 56 16 46 C18 36 32 32 42 38 L50 44 L58 38 C68 32 82 36 84 46 C86 56 78 64 74 74 Z" />
          <path d="M16 90 C16 80 21 74 29 74 H71 C79 74 84 80 84 90 Z" />
        </>
      );
  }
}

/** Detalhes internos: linhas finas que dão volume e "costuras" de uniforme. */
function Details({ type, color }: { type: ChessPieceType; color: ChessColor }) {
  const ink = DETAIL[color];
  const line = { fill: "none", stroke: ink, strokeWidth: 3, strokeLinecap: "round" as const };
  switch (type) {
    case "p":
      return <path d="M30 82 H70" {...line} opacity={0.5} />;
    case "r":
      return (
        <>
          <path d="M31 40 H69" {...line} />
          <path d="M31 68 H69" {...line} />
          <path d="M26 82 H74" {...line} opacity={0.5} />
        </>
      );
    case "n":
      return (
        <>
          <circle cx="44" cy="30" r="3.6" fill={ink} />
          <path d="M22 50 L26 49" {...line} />
          <path d="M60 22 C68 30 71 42 70 56" {...line} opacity={0.55} />
          <path d="M26 82 H75" {...line} opacity={0.5} />
        </>
      );
    case "b":
      return (
        <>
          <path d="M57 32 L46 44" {...line} strokeWidth={4} />
          <path d="M38 68 H62" {...line} />
          <path d="M26 82 H74" {...line} opacity={0.5} />
        </>
      );
    case "q":
      return (
        <>
          <path d="M27 66 H73" fill="none" stroke={LIME} strokeWidth={6} strokeLinecap="round" />
          <path d="M27 66 H73" {...line} strokeWidth={1.6} opacity={0.7} />
          <circle cx="50" cy="14" r="3" fill={LIME} />
          <path d="M24 82 H76" {...line} opacity={0.5} />
        </>
      );
    case "k":
      return (
        <>
          <path d="M47 14 H53 V19 H47 Z" fill={LIME} />
          <path d="M28 64 H72" fill="none" stroke={LIME} strokeWidth={6} strokeLinecap="round" />
          <path d="M28 64 H72" {...line} strokeWidth={1.6} opacity={0.7} />
          <path d="M50 44 V58" {...line} />
          <path d="M24 82 H76" {...line} opacity={0.5} />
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
      viewBox="-4 -4 108 108"
      className={className}
      aria-hidden="true"
      focusable="false"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {/* sombra sólida curta */}
      <g transform="translate(3.5 4)" fill="#000" stroke="#000" strokeWidth={7} opacity={0.32}>
        <Body type={type} />
      </g>
      {/* contorno grosso externo (preto) */}
      <g fill={FILL[color]} stroke={STROKE[color]} strokeWidth={7}>
        <Body type={type} />
      </g>
      {/* filete interno: na preta é claro, separa a peça da casa escura */}
      {color === "b" && (
        <g fill="none" stroke="#e9e9e2" strokeWidth={1.6} opacity={0.55}>
          <Body type={type} />
        </g>
      )}
      <Details type={type} color={color} />
    </svg>
  );
}
