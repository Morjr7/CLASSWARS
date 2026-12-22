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
      viewBox="0 0 120 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 89h92" stroke="var(--border-strong)" />
      {game === "xadrez" ? (
        <>
          <path d="m12 70 42-22 54 24-41 22Z" fill="var(--surface-2)" />
          <path
            d="m24 64 54 24m-40-32 54 24m-65 2 42-23m-28 30 41-24"
            stroke="var(--text-3)"
            strokeWidth="2"
          />
          <g className="art-hop">
            <path
              d="M44 71h35l-4-8H48Zm7-9 5-17-9-17 15 5 15-5-8 17 5 17Z"
              fill="var(--surface-1)"
            />
            <path d="M61 13v17m-7-10h14" />
            <path className="acc" d="M54 46h15M44 75h35" />
          </g>
        </>
      ) : game === "damas" ? (
        <>
          <path d="M24 70v8c0 8 17 13 36 13s36-5 36-13v-8" fill="var(--surface-2)" />
          <ellipse cx="60" cy="70" rx="36" ry="13" />
          <g className="art-hop">
            <path d="M26 54v9c0 8 16 13 34 13s34-5 34-13v-9" fill="var(--surface-1)" />
            <ellipse cx="60" cy="54" rx="34" ry="13" fill="var(--surface-1)" />
            <path className="acc" d="m43 49-4-21 13 9 8-17 8 17 13-9-4 21Z" fill="var(--lime)" />
            <path d="M45 57h30" />
          </g>
        </>
      ) : game === "domino" ? (
        <>
          {[
            { x: 12, y: 55, r: -12 },
            { x: 41, y: 43, r: 12 },
            { x: 69, y: 30, r: -12 },
          ].map(({ x, y, r }, i) => (
            <g key={i} transform={`rotate(${r} ${x + 16} ${y + 11})`}>
              <path
                d={`M${x + 3} ${y + 5}h32v23h-32Z`}
                fill="var(--surface-3)"
                stroke="var(--border-strong)"
              />
              <rect x={x} y={y} width="32" height="22" rx="3" fill="var(--surface-1)" />
              <path d={`M${x + 16} ${y}v22`} />
              <circle cx={x + 8} cy={y + 11} r="2" fill="currentColor" stroke="none" />
              <circle cx={x + 24} cy={y + 6} r="2" fill="currentColor" stroke="none" />
              <circle
                className="acc"
                cx={x + 24}
                cy={y + 16}
                r="2"
                fill="currentColor"
                stroke="none"
              />
            </g>
          ))}
        </>
      ) : game === "batalha-naval" ? (
        <>
          <path d="m14 32 67-5 25 50-80 11Z" fill="var(--surface-2)" />
          <path
            d="m18 45 70-5m-65 20 73-7m-69 21 74-8M34 31l10 55m11-57 12 54m6-55 17 51"
            stroke="var(--text-3)"
            strokeWidth="1.5"
          />
          <path d="m24 58 55-6-9 17-31 3Z" fill="var(--surface-1)" />
          <path d="m41 56-2-15 22-2 3 15m-14-15-2-12" />
          <path className="acc" d="m89 45 6-6m-6 0 6 6M82 68l6-6m-6 0 6 6" />
          <path className="acc" d="m37 76 34-4" />
        </>
      ) : (
        <>
          <g className="art-fan-l" transform="rotate(-18 40 54)">
            <rect x="20" y="23" width="35" height="57" rx="4" fill="var(--surface-2)" />
            <path d="m29 40 5-7 5 7-5 7Z" />
          </g>
          <g className="art-fan-r" transform="rotate(18 79 54)">
            <rect x="65" y="23" width="35" height="57" rx="4" fill="var(--surface-2)" />
            <path d="M77 37c-7-6-9 5 3 11 12-6 10-17 3-11" />
          </g>
          <rect x="42" y="17" width="36" height="63" rx="4" fill="var(--surface-1)" />
          <text
            x="60"
            y="44"
            textAnchor="middle"
            fontFamily="var(--font-sans)"
            fontWeight="900"
            fontSize="21"
            stroke="none"
            fill="currentColor"
          >
            {game === "truco-mineiro" ? "4" : "3"}
          </text>
          {game === "truco-mineiro" ? (
            <path
              className="acc"
              d="M56 55c-5-6-12 5-3 7-6 7 7 10 7 2 0 8 13 5 7-2 9-2 2-13-3-7 4-10-12-10-8 0Zm4 9v7"
              fill="var(--lime)"
              strokeWidth="1.5"
            />
          ) : (
            <path className="acc" d="m60 50 9 9-9 9-9-9Z" fill="var(--lime)" />
          )}
          <path className="acc" d="M46 85h30" />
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
