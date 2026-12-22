import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useInView } from "./fx";

/*
 * As 6 modalidades, cada uma com uma mini-cena em loop (SVG + CSS):
 * cavalo pulando em L, pedra de damas comendo outra, dominós caindo em fila,
 * tiro de canhão em parábola, carta batendo na mesa com "TRUCO!" e leque do
 * truco mineiro virando o zap. Os cartões entram "levantando" como dominós.
 */

const KNIGHT =
  "M30 76 C30 64 36 58 44 52 C40 52 34 54 28 58 C22 61 15 57 16 50 C17 42 26 34 32 26 C34 20 36 14 40 9 L45 17 C50 15 56 15 61 18 C72 24 78 38 78 54 C78 62 77 70 76 76 Z M18 90 C18 80 22 76 30 76 H72 C79 76 83 80 83 90 Z";

function Board({ cols, rows, size, x0 = 0, y0 = 0 }: { cols: number; rows: number; size: number; x0?: number; y0?: number }) {
  const out: ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push(
        <rect
          key={`${r}-${c}`}
          x={x0 + c * size}
          y={y0 + r * size}
          width={size}
          height={size}
          fill={(r + c) % 2 ? "#8f8f88" : "#ecebe4"}
        />,
      );
  return <g>{out}</g>;
}

function Card({ label, x, y, dark }: { label: string; x: number; y: number; dark?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="26" height="38" rx="3" fill={dark ? "#0a0a0a" : "#f7f7f2"} stroke="#0a0a0a" strokeWidth="2" />
      {dark ? (
        <path d="M5 5 H21 V33 H5 Z M5 5 L21 33 M21 5 L5 33" stroke="#c8f135" strokeWidth="1.2" fill="none" />
      ) : (
        <text x="13" y="24" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0a0a0a">
          {label}
        </text>
      )}
    </g>
  );
}

const SCENES: Record<string, ReactNode> = {
  xadrez: (
    <>
      <Board cols={5} rows={3} size={20} x0={10} y0={14} />
      <rect className="gs-k-dst" x="30" y="14" width="20" height="20" fill="#c8f135" />
      <rect className="gs-k-dst2" x="70" y="34" width="20" height="20" fill="#c8f135" />
      <g className="gs-knight">
        <g transform="translate(11 55) scale(.18)">
          <path d={KNIGHT} fill="#fbfaf3" stroke="#111" strokeWidth="7" strokeLinejoin="round" />
        </g>
      </g>
    </>
  ),
  damas: (
    <>
      <Board cols={5} rows={2} size={20} x0={10} y0={34} />
      <g className="gs-victim">
        <ellipse cx="60" cy="46" rx="8" ry="5" fill="#0a0a0a" />
        <ellipse cx="60" cy="43" rx="8" ry="5" fill="#f7f7f2" stroke="#0a0a0a" strokeWidth="2" />
      </g>
      <g className="gs-jumper">
        <g className="gs-jumper-y">
          <ellipse cx="40" cy="46" rx="8" ry="5" fill="#f7f7f2" />
          <ellipse cx="40" cy="43" rx="8" ry="5" fill="#0a0a0a" stroke="#c8f135" strokeWidth="2" />
        </g>
      </g>
      <g className="gs-pop">
        <path d="M60 30 L60 24 M52 33 L48 29 M68 33 L72 29" stroke="#0a0a0a" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </>
  ),
  domino: (
    <>
      <rect x="6" y="62" width="108" height="4" fill="#0a0a0a" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} className="gs-tile" style={{ "--d": i } as CSSProperties}>
          <rect x={14 + i * 16} y="30" width="10" height="32" rx="2" fill="#f7f7f2" stroke="#0a0a0a" strokeWidth="2" />
          <path d={`M${15 + i * 16} 46 H${23 + i * 16}`} stroke="#0a0a0a" strokeWidth="1.4" />
          <circle cx={19 + i * 16} cy="38" r="1.6" fill="#0a0a0a" />
          <circle cx={19 + i * 16} cy={i % 2 ? 54 : 52} r="1.6" fill="#0a0a0a" />
        </g>
      ))}
    </>
  ),
  "batalha-naval": (
    <>
      <g stroke="#0a0a0a" strokeWidth="1" opacity=".35">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={`v${i}`} d={`M${50 + i * 12} 16 V64`} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={`h${i}`} d={`M50 ${16 + i * 12} H110`} />
        ))}
      </g>
      <path d="M6 58 H34 L30 66 H10 Z M14 58 V52 H24 V58 M24 54 L34 48" fill="#0a0a0a" stroke="#0a0a0a" strokeWidth="2" strokeLinejoin="round" />
      <g className="gs-shot-x">
        <g className="gs-shot-y">
          <circle cx="34" cy="48" r="3.4" fill="#0a0a0a" />
        </g>
      </g>
      <circle className="gs-boom" cx="86" cy="34" r="9" fill="#c8f135" stroke="#0a0a0a" strokeWidth="2" />
      <path className="gs-hitx" d="M81 29 L91 39 M91 29 L81 39" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  "truco-paulista": (
    <>
      <Card label="7♦" x={16} y={30} />
      <g className="gs-slap">
        <Card label="A♠" x={50} y={26} />
      </g>
      <g className="gs-truco">
        <rect x="70" y="6" width="44" height="18" rx="4" fill="#c8f135" stroke="#0a0a0a" strokeWidth="2" />
        <text x="92" y="19" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0a0a0a">
          TRUCO!
        </text>
      </g>
    </>
  ),
  "truco-mineiro": (
    <>
      <g className="gs-fan gs-fan-l">
        <Card label="7♥" x={47} y={30} />
      </g>
      <g className="gs-fan gs-fan-r">
        <Card label="A♠" x={47} y={30} />
      </g>
      <g className="gs-zap">
        <g className="gs-zap-back">
          <Card label="" x={47} y={30} dark />
        </g>
        <g className="gs-zap-face">
          <Card label="4♣" x={47} y={30} />
        </g>
      </g>
    </>
  ),
};

const GAMES = ["xadrez", "damas", "domino", "batalha-naval", "truco-paulista", "truco-mineiro"] as const;

export function GamesStrip() {
  const { t } = useTranslation();
  const [ref, seen, armed] = useInView<HTMLElement>();
  return (
    <section
      ref={ref}
      className={`hm-games ${seen ? "is-in" : ""} ${armed ? "is-wait" : ""}`}
      aria-labelledby="hm-games-title"
    >
      <h2 id="hm-games-title" className="hm-games-title">
        <span>{t("home.games.title1")}</span> <span className="hm-games-hl">{t("home.games.title2")}</span>
      </h2>
      <ul className="hm-games-grid">
        {GAMES.map((g, i) => (
          <li key={g} className="hm-game" style={{ "--k": i } as CSSProperties}>
            <svg viewBox="0 0 120 80" className={`hm-scene gs-${g}`} aria-hidden="true">
              {SCENES[g]}
            </svg>
            <span className="hm-game-n">{String(i + 1).padStart(2, "0")}</span>
            <b className="hm-game-name">{t(`site.games.${g}`)}</b>
            <span className="hm-game-tag">{t(`home.games.tag.${g}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
