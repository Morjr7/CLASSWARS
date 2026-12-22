// Cartas do truco desenhadas do zero (SVG chapado). Naipes, figuras simplificadas e verso com espaço da marca.
import { useId, type CSSProperties } from "react";
import type { Card, Suit } from "./cards";
import { isRedSuit, rankOf, suitOf } from "./cards";

const PAPER = "#f4f2ec";
const INK = "#0a0a0a";
const RED = "#c9302c";

export function suitColor(s: Suit) {
  return isRedSuit(s) ? RED : INK;
}

/** Desenho de cada naipe numa caixa 100×100 (centro 50,50). */
export function SuitShape({ suit, fill }: { suit: Suit; fill: string }) {
  switch (suit) {
    case "o":
      return <path d="M50 4 Q61 39 94 50 Q61 61 50 96 Q39 61 6 50 Q39 39 50 4Z" fill={fill} />;
    case "c":
      return (
        <path
          d="M50 92 C22 70 6 52 6 32 C6 17 17 7 31 7 C40 7 46 12 50 20 C54 12 60 7 69 7 C83 7 94 17 94 32 C94 52 78 70 50 92Z"
          fill={fill}
        />
      );
    case "e":
      return (
        <path
          d="M50 5 C78 30 93 45 93 61 C93 74 83 81 72 81 C63 81 57 77 54 71 L59 95 L41 95 L46 71 C43 77 37 81 28 81 C17 81 7 74 7 61 C7 45 22 30 50 5Z"
          fill={fill}
        />
      );
    case "p":
      return (
        <g fill={fill}>
          <circle cx="50" cy="28" r="19" />
          <circle cx="27" cy="57" r="19" />
          <circle cx="73" cy="57" r="19" />
          <path d="M45 50 L39 95 L61 95 L55 50Z" />
        </g>
      );
  }
}

export function SuitIcon({
  suit,
  size = 16,
  className,
}: {
  suit: Suit;
  size?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <SuitShape suit={suit} fill={suitColor(suit)} />
    </svg>
  );
}

function Pip({
  x,
  y,
  s,
  suit,
  flip,
}: {
  x: number;
  y: number;
  s: number;
  suit: Suit;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})${flip ? " rotate(180 50 50)" : ""}`}
    >
      <SuitShape suit={suit} fill={suitColor(suit)} />
    </g>
  );
}

const PIPS: Record<string, [number, number][]> = {
  "2": [
    [50, 42],
    [50, 98],
  ],
  "3": [
    [50, 38],
    [50, 70],
    [50, 102],
  ],
  "4": [
    [33, 42],
    [67, 42],
    [33, 98],
    [67, 98],
  ],
  "5": [
    [33, 40],
    [67, 40],
    [50, 70],
    [33, 100],
    [67, 100],
  ],
  "6": [
    [33, 38],
    [67, 38],
    [33, 70],
    [67, 70],
    [33, 102],
    [67, 102],
  ],
  "7": [
    [33, 38],
    [67, 38],
    [50, 54],
    [33, 70],
    [67, 70],
    [33, 102],
    [67, 102],
  ],
};

/** Figura simplificada (rei, dama, valete): busto geométrico, duas cores. */
function Figure({ rank, suit }: { rank: "K" | "Q" | "J"; suit: Suit }) {
  const c = suitColor(suit);
  return (
    <g>
      <rect
        x="20"
        y="25"
        width="60"
        height="90"
        rx="3"
        fill="none"
        stroke={INK}
        strokeWidth="1.2"
      />
      {/* fundo hachurado + faixa */}
      <defs>
        <pattern id="cw-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth="0.6" opacity="0.18" />
        </pattern>
      </defs>
      <rect x="20" y="25" width="60" height="90" rx="3" fill="url(#cw-hatch)" />
      <circle cx="50" cy="58" r="22" fill="#c8f135" opacity="0.55" />
      <rect x="20" y="88" width="60" height="27" fill={c} opacity="0.12" />
      {/* ombros */}
      <path d="M27 115 L27 104 Q29 84 50 80 Q71 84 73 104 L73 115Z" fill={c} />
      <path
        d="M43 81 L50 95 L57 81"
        fill="none"
        stroke={PAPER}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* naipe no peito */}
      <g transform="translate(57 98) scale(0.11)">
        <SuitShape suit={suit} fill={PAPER} />
      </g>
      {/* pescoço e cabeça */}
      <rect x="46" y="70" width="8" height="10" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <circle cx="50" cy="61" r="12" fill={PAPER} stroke={INK} strokeWidth="2" />
      <circle cx="45.5" cy="60" r="1.6" fill={INK} />
      <circle cx="54.5" cy="60" r="1.6" fill={INK} />
      {rank === "K" && (
        <>
          <path d="M36 50 L36 36 L43 43 L50 32 L57 43 L64 36 L64 50Z" fill={INK} />
          <circle cx="50" cy="44" r="2.4" fill="#c8f135" stroke={PAPER} strokeWidth="0.8" />
          <rect x="35" y="48" width="30" height="3" fill={PAPER} stroke={INK} strokeWidth="0.8" />
          <path d="M42 67 Q50 76 58 67 L58 70 Q50 80 42 70Z" fill={INK} />
        </>
      )}
      {rank === "Q" && (
        <>
          <path
            d="M37 64 Q35 47 50 46 Q65 47 63 64 L66 76 L60 72 L60 58 Q50 54 40 58 L40 72 L34 76Z"
            fill={INK}
          />
          <path d="M39 47 Q50 38 61 47" fill="none" stroke={INK} strokeWidth="2.4" />
          <circle
            cx="50"
            cy="39.5"
            r="3"
            fill={c === INK ? PAPER : c}
            stroke={INK}
            strokeWidth="1.4"
          />
          <circle cx="41" cy="44" r="2" fill={INK} />
          <circle cx="59" cy="44" r="2" fill={INK} />
        </>
      )}
      {rank === "J" && (
        <>
          <path d="M37 54 Q37 40 51 40 Q63 40 65 49 L76 52 L64 54Z" fill={INK} />
          <path
            d="M60 41 Q70 30 76 34"
            fill="none"
            stroke={c}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M45 67 Q50 70 55 67"
            fill="none"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
}

function Corner({ rank, suit }: { rank: string; suit: Suit }) {
  const c = suitColor(suit);
  return (
    <g>
      <text
        x="11"
        y="22"
        textAnchor="middle"
        fontFamily="Archivo, sans-serif"
        fontWeight="900"
        fontSize="19"
        fill={c}
        style={{ fontStretch: "75%" }}
      >
        {rank}
      </text>
      <g transform="translate(5 26) scale(0.12)">
        <SuitShape suit={suit} fill={c} />
      </g>
    </g>
  );
}

export interface PlayingCardProps {
  card: Card;
  /** largura em px (altura = 1,4×) */
  width?: number;
  className?: string;
  style?: CSSProperties;
  /** rótulo acessível (traduzido) */
  label?: string;
}

/** Frente da carta. */
export function PlayingCard({ card, width = 72, className, style, label }: PlayingCardProps) {
  const rank = rankOf(card);
  const suit = suitOf(card);
  const pips = PIPS[rank];
  return (
    <svg
      viewBox="0 0 100 140"
      width={width}
      height={width * 1.4}
      className={className}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <pattern id="cw-grain" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.45" fill={INK} opacity="0.07" />
          <circle cx="5" cy="4.5" r="0.35" fill={INK} opacity="0.05" />
          <path d="M0 7 L7 0" stroke={INK} strokeWidth="0.25" opacity="0.04" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="98" height="138" rx="8" fill={PAPER} stroke={INK} strokeWidth="2" />
      <rect x="2" y="2" width="96" height="136" rx="7" fill="url(#cw-grain)" />
      <rect x="5" y="5" width="90" height="130" rx="5" fill="none" stroke={INK} strokeWidth="0.5" opacity="0.25" />
      <Corner rank={rank} suit={suit} />
      <g transform="rotate(180 50 70)">
        <Corner rank={rank} suit={suit} />
      </g>
      {rank === "A" && <Pip x={50} y={70} s={suit === "e" ? 50 : 42} suit={suit} />}
      {rank === "A" && suit === "e" && (
        <circle
          cx="50"
          cy="70"
          r="33"
          fill="none"
          stroke={INK}
          strokeWidth="1.2"
          strokeDasharray="2 3"
        />
      )}
      {(rank === "K" || rank === "Q" || rank === "J") && <Figure rank={rank} suit={suit} />}
      {pips?.map(([x, y], i) => (
        <Pip key={i} x={x} y={y} s={22} suit={suit} flip={y > 72} />
      ))}
    </svg>
  );
}

/** Verso da carta. O quadro central é o espaço reservado para a marca ClassWars (monograma provisório). */
export function CardBack({
  width = 72,
  className,
  style,
}: {
  width?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 100 140"
      width={width}
      height={width * 1.4}
      className={className}
      style={style}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={`h${id}`}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="7"
            stroke="#ffffff"
            strokeOpacity="0.09"
            strokeWidth="1.4"
          />
        </pattern>
      </defs>
      <rect
        x="1"
        y="1"
        width="98"
        height="138"
        rx="8"
        fill="#0d0d0d"
        stroke="#3a3a3a"
        strokeWidth="2"
      />
      <rect
        x="7"
        y="7"
        width="86"
        height="126"
        rx="4"
        fill={`url(#h${id})`}
        stroke="#ffffff"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* ESPAÇO DA MARCA: substituir este grupo pelo logo oficial ClassWars */}
      <g data-brand-slot="classwars">
        <rect
          x="24"
          y="46"
          width="52"
          height="48"
          rx="3"
          fill="#0d0d0d"
          stroke="#ffffff"
          strokeOpacity="0.8"
          strokeWidth="1.4"
        />
        <path
          d="M45 58 A13 13 0 1 0 45 82"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="square"
        />
        <path
          d="M47 60 L53 80 L58 68 L63 80 L69 60"
          fill="none"
          stroke="#c8f135"
          strokeWidth="4.2"
          strokeLinejoin="miter"
        />
      </g>
    </svg>
  );
}
