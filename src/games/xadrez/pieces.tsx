// Peças de xadrez ORIGINAIS do ClassWars em dois conjuntos (desenhados aqui, sem copiar nenhum site):
//  · "clube"    — silhueta clássica de torneio (inspirada no formato Staunton), traço fino e elegante,
//                 peças empilhadas em camadas (base, anel, corpo, cabeça) para ler bem em 40px.
//  · "figurinha" — o conjunto antigo, descrito abaixo.
// Conjunto "figurinha": silhueta cheia e larga,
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

function StickerPiece({
  type,
  color,
  className,
}: {
  type: ChessPieceType;
  color: ChessColor;
  className?: string | undefined;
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

// ---------------------------------------------------------------------------------------------
// Conjunto "clube": camadas desenhadas de baixo para cima; cada camada tem contorno próprio, o que
// cria os "anéis" típicos do conjunto de torneio sem gradiente nem sombra borrada.

const C_FILL: Record<ChessColor, string> = { w: "#fbfaf4", b: "#1d1d1d" };
const C_STROKE: Record<ChessColor, string> = { w: "#121212", b: "#050505" };
const C_INK: Record<ChessColor, string> = { w: "#121212", b: "#ecece4" };

const FOOT = "M20 90 Q20 82.5 28 82.5 H72 Q80 82.5 80 90 Z";
const PLINTH = "M27 82.5 Q27 76.5 33 76.5 H67 Q73 76.5 73 82.5 Z";

function ClubLayers({ type }: { type: ChessPieceType }) {
  switch (type) {
    case "p":
      return (
        <>
          <path d="M42 47 C42 58 37 68 31 76.5 H69 C63 68 58 58 58 47 Z" />
          <path d="M35 44.5 Q35 40 41 40 H59 Q65 40 65 44.5 Q65 49 59 49 H41 Q35 49 35 44.5 Z" />
          <circle cx="50" cy="26.5" r="12.5" />
        </>
      );
    case "r":
      return (
        <>
          <path d="M35 37 H65 L63 66 H37 Z" />
          <path d="M27 13 H37 V19.5 H45 V13 H55 V19.5 H63 V13 H73 V30 H27 Z" />
          <path d="M28.5 30 H71.5 L67 37 H33 Z" />
          <path d="M33 66 H67 Q71 66 71 70 V76.5 H29 V70 Q29 66 33 66 Z" />
        </>
      );
    case "n":
      return (
        <>
          <path d="M70 76.5 C73 62 75 48 70 36 C67 27 61 19 55 15 L51 5.5 L44.5 14.5 C36 17.5 26 27 20 39 C16 45 15.5 51.5 19.5 55 C23.5 58.5 30 57.5 34.5 54 C38 52 41.5 52 44 53.5 C40 61 34.5 68 31.5 76.5 Z" />
        </>
      );
    case "b":
      return (
        <>
          <path d="M42 64 C42 70 38 73.5 33.5 76.5 H66.5 C62 73.5 58 70 58 64 Z" />
          <path d="M50 18.5 C62.5 26.5 68 38 65.5 48 C64 54.5 58 58 50 58 C42 58 36 54.5 34.5 48 C32 38 37.5 26.5 50 18.5 Z" />
          <path d="M37.5 57 H62.5 Q66 57 66 60.5 Q66 64 62.5 64 H37.5 Q34 64 34 60.5 Q34 57 37.5 57 Z" />
          <circle cx="50" cy="12.5" r="5.2" />
        </>
      );
    case "q":
      return (
        <>
          <path d="M33 70 H67 L70.5 76.5 H29.5 Z" />
          <path d="M22 29 L34 57 L37 24.5 L46 54 L50 20 L54 54 L63 24.5 L66 57 L78 29 L69 64 H31 Z" />
          <path d="M31 63 H69 Q72.5 63 72.5 66.5 Q72.5 70 69 70 H31 Q27.5 70 27.5 66.5 Q27.5 63 31 63 Z" />
          <circle cx="22" cy="26" r="4.6" />
          <circle cx="37" cy="21.5" r="4.6" />
          <circle cx="50" cy="16.5" r="5.2" />
          <circle cx="63" cy="21.5" r="4.6" />
          <circle cx="78" cy="26" r="4.6" />
        </>
      );
    case "k":
      return (
        <>
          <path d="M33 70 H67 L70.5 76.5 H29.5 Z" />
          <path d="M28 40 C28 31 36 27.5 43 31.5 C46 29 54 29 57 31.5 C64 27.5 72 31 72 40 C72 49 66.5 56 64.5 63 H35.5 C33.5 56 28 49 28 40 Z" />
          <path d="M31 63 H69 Q72.5 63 72.5 66.5 Q72.5 70 69 70 H31 Q27.5 70 27.5 66.5 Q27.5 63 31 63 Z" />
          <path d="M47 5 H53 V11.5 H59.5 V17.5 H53 V29.5 H47 V17.5 H40.5 V11.5 H47 Z" />
        </>
      );
  }
}

function ClubDetails({ type, color }: { type: ChessPieceType; color: ChessColor }) {
  const ink = C_INK[color];
  const line = {
    fill: "none",
    stroke: ink,
    strokeWidth: 2.2,
    strokeLinecap: "round" as const,
    opacity: color === "w" ? 0.85 : 0.75,
  };
  switch (type) {
    case "p":
      return <path d="M44 22 Q46 18.5 50 18" {...line} opacity={0.35} />;
    case "r":
      return <path d="M40 51 H60" {...line} opacity={0.45} />;
    case "n":
      return (
        <>
          <ellipse cx="43" cy="29.5" rx="2.9" ry="2.3" fill={ink} transform="rotate(-25 43 29.5)" />
          <circle cx="23" cy="46.5" r="1.9" fill={ink} />
          <path d="M19 52 Q23 51 27 52.5" {...line} />
          <path d="M56 17 C64 25 68.5 37 68 50 C67.8 58 66.5 66 65 74" {...line} />
          <path d="M60 25 L65.5 27 M63.5 34 L69 35.5 M65.5 43 L70.5 43.5" {...line} opacity={0.5} />
        </>
      );
    case "b":
      return (
        <>
          <path d="M56.5 30 L46 43" {...line} strokeWidth={3} />
          <path d="M40 50.5 Q50 53.5 60 50.5" {...line} opacity={0.5} />
        </>
      );
    case "q":
      return <path d="M33.5 58 Q50 54 66.5 58" {...line} opacity={0.6} />;
    case "k":
      return (
        <>
          <path d="M50 32 V62" {...line} opacity={0.6} />
          <path d="M34 50 Q50 45 66 50" {...line} opacity={0.6} />
        </>
      );
  }
}

function ClubPiece({
  type,
  color,
  className,
}: {
  type: ChessPieceType;
  color: ChessColor;
  className?: string | undefined;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {/* sombra sólida curta, sem desfoque */}
      <g transform="translate(0 2.6)" fill="#000" stroke="#000" strokeWidth={3.4} opacity={0.22}>
        <ClubLayers type={type} />
        <path d={PLINTH} />
        <path d={FOOT} />
      </g>
      <g fill={C_FILL[color]} stroke={C_STROKE[color]} strokeWidth={3.2}>
        <ClubLayers type={type} />
        <path d={PLINTH} />
        <path d={FOOT} />
      </g>
      {/* filete claro por dentro da preta: separa a peça da casa escura */}
      {color === "b" && (
        <g fill="none" stroke="#f4f4ec" strokeWidth={1.1} opacity={0.3}>
          <ClubLayers type={type} />
        </g>
      )}
      <ClubDetails type={type} color={color} />
    </svg>
  );
}

export type PieceSet = "clube" | "figurinha";
export const PIECE_SETS: PieceSet[] = ["clube", "figurinha"];

export function PieceSvg({
  type,
  color,
  className,
  set = "figurinha",
}: {
  type: ChessPieceType;
  color: ChessColor;
  className?: string | undefined;
  /** conjunto de peças; o padrão "figurinha" mantém as telas antigas (landing) iguais */
  set?: PieceSet;
}) {
  return set === "clube" ? (
    <ClubPiece type={type} color={color} className={className} />
  ) : (
    <StickerPiece type={type} color={color} className={className} />
  );
}
