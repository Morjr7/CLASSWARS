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

/** Meia figura (de cima). A carta mostra a metade e o espelho dela, como no baralho tradicional. */
function FigureHalf({ rank, suit }: { rank: "K" | "Q" | "J"; suit: Suit }) {
  const c = suitColor(suit);
  const trim = c === INK ? PAPER : INK;
  return (
    <g>
      {/* objeto na mão (atrás do corpo) */}
      {rank === "K" && (
        <g>
          <line x1="68" y1="70" x2="68" y2="30" stroke={INK} strokeWidth="2.4" />
          <path d="M68 22 L72 28 L68 34 L64 28Z" fill={c} stroke={INK} strokeWidth="1.2" />
        </g>
      )}
      {rank === "Q" && (
        <g>
          <path d="M32 70 Q30 54 32 40" fill="none" stroke={INK} strokeWidth="1.6" />
          <path d="M32 44 Q26 46 27 50 Q31 49 32 44Z" fill={INK} />
          <g transform="translate(26 31) scale(0.12)">
            <SuitShape suit="c" fill={c} />
          </g>
        </g>
      )}
      {rank === "J" && (
        <g>
          <line x1="69" y1="70" x2="69" y2="24" stroke={INK} strokeWidth="2" />
          <path d="M69 22 L76 30 L69 32Z" fill={c} stroke={INK} strokeWidth="1" />
          <path d="M69 22 L64 27 L69 29Z" fill={INK} />
        </g>
      )}
      {/* ombros com manto */}
      <path d="M27 70 L27 62 Q29 51 50 48 Q71 51 73 62 L73 70Z" fill={c} stroke={INK} strokeWidth="1.4" />
      <path d="M36 70 L38 58 M64 70 L62 58" stroke={trim} strokeWidth="1" opacity="0.7" />
      <path d="M41 49 L50 60 L59 49" fill={PAPER} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <g transform="translate(45.5 61) scale(0.09)">
        <SuitShape suit={suit} fill={trim} />
      </g>
      {/* pescoço e cabeça */}
      <rect x="46.5" y="44" width="7" height="6" fill={PAPER} stroke={INK} strokeWidth="1.2" />
      <circle cx="50" cy="38" r="8.5" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <circle cx="47" cy="38" r="1.15" fill={INK} />
      <circle cx="53" cy="38" r="1.15" fill={INK} />
      {rank === "K" && (
        <>
          <path d="M41 32 L41 22 L45.5 26.5 L50 19 L54.5 26.5 L59 22 L59 32Z" fill={INK} />
          <rect x="40" y="30" width="20" height="3" fill={PAPER} stroke={INK} strokeWidth="0.9" />
          <circle cx="50" cy="25" r="1.6" fill={PAPER} />
          <path d="M43 41 Q50 49 57 41 L57 43.5 Q50 52 43 43.5Z" fill={INK} />
        </>
      )}
      {rank === "Q" && (
        <>
          <path
            d="M40.5 46 Q38 29 50 28.5 Q62 29 59.5 46 L62 50 L57 48 L57.5 37 Q50 33 42.5 37 L43 48 L38 50Z"
            fill={INK}
          />
          <path d="M42 29.5 Q50 23 58 29.5" fill="none" stroke={INK} strokeWidth="2" />
          <circle cx="50" cy="25.5" r="2.2" fill={c === INK ? PAPER : c} stroke={INK} strokeWidth="1" />
          <path d="M47.5 42 Q50 43.6 52.5 42" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
        </>
      )}
      {rank === "J" && (
        <>
          <path d="M41 35 Q41 25.5 51 25.5 Q60 25.5 61.5 31 L70 33 L60.5 35Z" fill={INK} />
          <path d="M58 27 Q65 19 72 22" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M47 42.5 Q50 44.5 53 42.5" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M41.5 36 L41.5 44" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Rei, dama e valete: retrato de duas cabeças num quadro hachurado, duas cores. */
function Figure({ rank, suit, hatch }: { rank: "K" | "Q" | "J"; suit: Suit; hatch: string }) {
  return (
    <g>
      <rect x="22" y="20" width="56" height="100" rx="3" fill={PAPER} />
      <rect x="22" y="20" width="56" height="100" rx="3" fill={`url(#${hatch})`} />
      <svg x="22" y="20" width="56" height="100" viewBox="22 20 56 100" overflow="hidden">
        <FigureHalf rank={rank} suit={suit} />
        <g transform="rotate(180 50 70)">
          <FigureHalf rank={rank} suit={suit} />
        </g>
      </svg>
      <line x1="22" y1="70" x2="78" y2="70" stroke={INK} strokeWidth="0.8" />
      <rect x="22" y="20" width="56" height="100" rx="3" fill="none" stroke={INK} strokeWidth="1.4" />
    </g>
  );
}

function Corner({ rank, suit }: { rank: string; suit: Suit }) {
  const c = suitColor(suit);
  return (
    <g>
      <text
        x="12"
        y="23"
        textAnchor="middle"
        fontFamily="Archivo, sans-serif"
        fontWeight="900"
        fontSize="21"
        fill={c}
        style={{ fontStretch: "75%", letterSpacing: "-0.04em" }}
      >
        {rank}
      </text>
      <g transform="translate(5.5 27) scale(0.13)">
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

/** Frente da carta (5:7). Ids dos padrões são únicos por carta (useId). */
export function PlayingCard({ card, width = 72, className, style, label }: PlayingCardProps) {
  const rank = rankOf(card);
  const suit = suitOf(card);
  const pips = PIPS[rank];
  const uid = useId().replace(/:/g, "");
  const grain = `g${uid}`;
  const hatch = `h${uid}`;
  const figure = rank === "K" || rank === "Q" || rank === "J";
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
        <pattern id={grain} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.45" fill={INK} opacity="0.07" />
          <circle cx="5" cy="4.5" r="0.35" fill={INK} opacity="0.05" />
        </pattern>
        {figure && (
          <pattern
            id={hatch}
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="4" stroke={INK} strokeWidth="0.5" opacity="0.16" />
          </pattern>
        )}
      </defs>
      <rect x="1" y="1" width="98" height="138" rx="8" fill={PAPER} stroke={INK} strokeWidth="2" />
      <rect x="2" y="2" width="96" height="136" rx="7" fill={`url(#${grain})`} />
      <rect
        x="4.5"
        y="4.5"
        width="91"
        height="131"
        rx="5.5"
        fill="none"
        stroke={INK}
        strokeWidth="0.5"
        opacity="0.3"
      />
      <Corner rank={rank} suit={suit} />
      <g transform="rotate(180 50 70)">
        <Corner rank={rank} suit={suit} />
      </g>
      {rank === "A" && (
        <g>
          <circle cx="50" cy="70" r="30" fill="none" stroke={INK} strokeWidth="1" opacity="0.5" />
          <circle
            cx="50"
            cy="70"
            r="34"
            fill="none"
            stroke={INK}
            strokeWidth="1.2"
            strokeDasharray="1.5 3.2"
            opacity={suit === "e" ? 0.9 : 0.35}
          />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
            return (
              <line
                key={i}
                x1={50 + Math.cos(a) * 36}
                y1={70 + Math.sin(a) * 36}
                x2={50 + Math.cos(a) * 40}
                y2={70 + Math.sin(a) * 40}
                stroke={INK}
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.55"
              />
            );
          })}
          <Pip x={50} y={70} s={suit === "e" ? 46 : 40} suit={suit} />
        </g>
      )}
      {figure && <Figure rank={rank} suit={suit} hatch={hatch} />}
      {pips?.map(([x, y], i) => (
        <Pip key={i} x={x} y={y} s={23} suit={suit} flip={y > 72} />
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
        {/* padrão "CW" em linhas brancas a 15% (linhas alternadas deslocadas) */}
        <pattern id={`h${id}`} width="16" height="14" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="1.1">
            <path d="M6 3.2 A3 3 0 1 0 6 8.8" />
            <path d="M6.6 3.4 L8 8.6 L9.3 5.4 L10.6 8.6 L12 3.4" />
            <path d="M-2 10.2 A3 3 0 1 0 -2 15.8 M14 10.2 A3 3 0 1 0 14 15.8" />
          </g>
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
      {/* marca ClassWars: CLASS + W (lime) + ARS, girada no centro */}
      <g data-brand-slot="classwars" transform="rotate(-58 50 70)">
        <rect
          x="-4"
          y="60"
          width="108"
          height="20"
          rx="2"
          fill="#0d0d0d"
          stroke="#ffffff"
          strokeOpacity="0.8"
          strokeWidth="1.2"
        />
        <text
          x="50"
          y="75.2"
          textAnchor="middle"
          fontFamily="'Arial Black', 'Helvetica Neue', Arial, sans-serif"
          fontWeight="900"
          fontSize="13"
          letterSpacing="0.4"
          fill="#ffffff"
        >
          CLASS<tspan fill="#c6f432">W</tspan>ARS
        </text>
      </g>
    </svg>
  );
}
