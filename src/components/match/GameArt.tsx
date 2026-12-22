import type { GameId } from "@/games/types";

/** Dados fixos de cada jogo para o saguão (sem carregar o motor). Docs §2.8 e §3.5 (sorte). */
export const GAME_META: Record<GameId, { luck: 0 | 1 | 2 | 3 }> = {
  xadrez: { luck: 0 },
  damas: { luck: 0 },
  domino: { luck: 2 },
  "batalha-naval": { luck: 1 },
  "truco-paulista": { luck: 3 },
  "truco-mineiro": { luck: 3 },
};

/** Ilustração própria de cada jogo (traço branco + detalhe limão). Anima no hover do cartão. */
export function GameArt({ game, className = "" }: { game: GameId | string; className?: string }) {
  return (
    <svg
      className={`art lb-art ${className}`}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {game === "xadrez" ? (
        <>
          <path d="M10 58h44" strokeWidth="3" />
          <g className="art-hop">
            <path
              d="M20 54h26l-3-8c4-6 5-14 1-21-3-6-9-10-16-11l-2 5-5 3-6 9 3 4 7-3 4-2c-1 6-5 9-7 14Z"
              fill="currentColor"
              fillOpacity=".08"
            />
            <circle cx="27" cy="22" r="1.6" fill="currentColor" stroke="none" />
            <path className="acc" d="M31 15c5 2 9 7 10 13" />
          </g>
        </>
      ) : game === "damas" ? (
        <>
          <ellipse cx="32" cy="48" rx="20" ry="7" />
          <path d="M12 48v-6c0-4 9-7 20-7s20 3 20 7v6" />
          <g className="art-spin">
            <ellipse cx="32" cy="27" rx="20" ry="7" fill="currentColor" fillOpacity=".08" />
            <path d="M12 27v6c0 4 9 7 20 7s20-3 20-7v-6" />
            <path
              className="acc"
              d="m22 22 4-9 6 6 6-6 4 9Z"
              fill="currentColor"
              fillOpacity=".15"
            />
          </g>
        </>
      ) : game === "domino" ? (
        <>
          <rect x="6" y="16" width="18" height="36" rx="3" />
          <path d="M6 34h18" />
          <circle cx="15" cy="25" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="11" cy="41" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="19" cy="45" r="1.8" fill="currentColor" stroke="none" />
          <g className="art-fall">
            <rect
              x="34"
              y="8"
              width="18"
              height="36"
              rx="3"
              fill="currentColor"
              fillOpacity=".08"
            />
            <path d="M34 26h18" />
            <circle cx="39" cy="13" r="1.8" fill="currentColor" stroke="none" />
            <circle cx="47" cy="21" r="1.8" fill="currentColor" stroke="none" />
            <circle cx="43" cy="17" r="1.8" fill="currentColor" stroke="none" />
            <circle className="acc" cx="43" cy="35" r="2.2" fill="currentColor" stroke="none" />
          </g>
          <path d="M28 58h30" strokeWidth="3" />
        </>
      ) : game === "batalha-naval" ? (
        <>
          <path d="M6 8h52v52H6Z" strokeOpacity=".35" strokeWidth="1.6" />
          <path
            d="M6 21h52M6 34h52M6 47h52M19 8v52M32 8v52M45 8v52"
            strokeOpacity=".2"
            strokeWidth="1.2"
          />
          <path d="M10 50h24l-4 6H14Z" fill="currentColor" fillOpacity=".15" />
          <path d="M16 50v-6h10v6M21 44v-5" />
          <g className="acc">
            <circle cx="40" cy="24" r="8" />
            <path d="M40 12v6M40 30v6M28 24h6M46 24h6" />
          </g>
          <circle className="acc art-ping" cx="40" cy="24" r="4" />
        </>
      ) : (
        <>
          <g className="art-fan-l">
            <rect
              x="10"
              y="14"
              width="24"
              height="36"
              rx="3"
              transform="rotate(-14 22 32)"
              fill="currentColor"
              fillOpacity=".06"
            />
          </g>
          <g className="art-fan-r">
            <rect
              x="30"
              y="14"
              width="24"
              height="36"
              rx="3"
              transform="rotate(14 42 32)"
              fill="currentColor"
              fillOpacity=".06"
            />
          </g>
          <rect x="20" y="12" width="24" height="38" rx="3" fill="var(--surface-1)" />
          <text
            x="32"
            y="31"
            textAnchor="middle"
            fontFamily="Archivo, sans-serif"
            fontWeight="900"
            fontSize="12"
            stroke="none"
            fill="currentColor"
          >
            {game === "truco-mineiro" ? "4" : "3"}
          </text>
          <path className="acc" d="m32 36 4 4-4 4-4-4Z" fill="currentColor" stroke="none" />
          <text
            x="32"
            y="61"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="8"
            stroke="none"
            fill="currentColor"
            fillOpacity=".6"
          >
            {game === "truco-mineiro" ? "MG" : "SP"}
          </text>
        </>
      )}
    </svg>
  );
}

/** Medidor de sorte (0–3) em blocos. */
export function LuckMeter({ value }: { value: number }) {
  return (
    <span className="lb-luck" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <i key={i} className={i < value ? "on" : ""} />
      ))}
    </span>
  );
}
