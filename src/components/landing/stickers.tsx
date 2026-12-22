import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Reveal } from "@/components/layout/motion";
import { PieceSvg } from "@/games/xadrez/pieces";

/** Figurinhas de jogadores fictícios, uma por modalidade, estilo álbum. */
const CARDS = [
  { game: "xadrez", name: "Lucas M.", school: "E.E. Vila Nova", n: 7, shirt: "var(--uniform-red)", skin: "var(--skin-1)" },
  { game: "damas", name: "Júlia C.", school: "Col. Horizonte", n: 12, shirt: "var(--uniform-green)", skin: "var(--skin-3)" },
  { game: "domino", name: "Caio P.", school: "ETEC Ribeirão", n: 3, shirt: "var(--uniform-orange)", skin: "var(--skin-2)" },
  { game: "batalha-naval", name: "Ana L.", school: "E.M. Jardim Sul", n: 21, shirt: "var(--uniform-black)", skin: "var(--skin-2)" },
  { game: "truco-paulista", name: "Davi S.", school: "ETEC Ribeirão", n: 10, shirt: "var(--uniform-wine)", skin: "var(--skin-3)" },
  { game: "truco-mineiro", name: "Gabi O.", school: "Col. Horizonte", n: 5, shirt: "var(--uniform-yellow)", skin: "var(--skin-1)" },
] as const;

function GameMark({ game }: { game: string }) {
  if (game === "xadrez") return <PieceSvg type="n" color="b" className="hm-mark" />;
  if (game === "damas")
    return (
      <svg viewBox="0 0 40 40" className="hm-mark" aria-hidden="true">
        <circle cx="20" cy="22" r="14" fill="#141414" />
        <circle cx="20" cy="18" r="14" fill="#f7f7f2" stroke="#141414" strokeWidth="3" />
        <circle cx="20" cy="18" r="7" fill="none" stroke="#141414" strokeWidth="2.5" />
      </svg>
    );
  if (game === "domino")
    return (
      <svg viewBox="0 0 40 40" className="hm-mark" aria-hidden="true">
        <rect x="11" y="3" width="18" height="34" rx="4" fill="#f7f7f2" stroke="#141414" strokeWidth="3" />
        <path d="M13 20 H27" stroke="#141414" strokeWidth="2.5" />
        <circle cx="20" cy="11.5" r="2.4" fill="#141414" />
        <circle cx="16" cy="25" r="2.2" fill="#141414" />
        <circle cx="24" cy="31" r="2.2" fill="#141414" />
      </svg>
    );
  if (game === "batalha-naval")
    return (
      <svg viewBox="0 0 40 40" className="hm-mark" aria-hidden="true">
        <path d="M4 24 H36 L31 32 H9 Z" fill="#141414" />
        <rect x="14" y="15" width="10" height="9" fill="#141414" />
        <path d="M27 6 L33 12 M33 6 L27 12" stroke="#141414" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 40" className="hm-mark" aria-hidden="true">
      <rect x="9" y="4" width="22" height="32" rx="3" fill="#f7f7f2" stroke="#141414" strokeWidth="3" transform="rotate(-10 20 20)" />
      <text x="20" y="25" textAnchor="middle" fontSize="13" fontWeight="900" fill="#141414" transform="rotate(-10 20 20)">
        {game === "truco-mineiro" ? "4♣" : "7♦"}
      </text>
    </svg>
  );
}

export function Stickers() {
  const { t } = useTranslation();
  return (
    <section className="hm-album" aria-labelledby="hm-album-title">
      <div className="hm-album-head">
        <h2 id="hm-album-title">{t("home.album.title")}</h2>
        <p>
          {t("home.album.text")} <span className="hm-tag">{t("home.example")}</span>
        </p>
      </div>
      <ul className="hm-album-grid">
        {CARDS.map((c, i) => (
          <Reveal
            as="li"
            key={c.game}
            delay={i * 60}
            className="hm-sticker"
            style={{ "--tilt": `${[-3, 2, -1.5, 3, -2.5, 1.5][i]}deg`, "--shirt": c.shirt, "--skin": c.skin } as CSSProperties}
          >
            <span className="hm-sticker-n">{String(c.n).padStart(2, "0")}</span>
            <svg viewBox="0 0 100 90" className="hm-player" aria-hidden="true">
              <path className="hm-shirt" d="M14 90 C16 68 30 60 50 60 C70 60 84 68 86 90 Z" />
              <rect className="hm-skin" x="43" y="50" width="14" height="14" rx="4" />
              <circle className="hm-skin" cx="50" cy="36" r="18" />
              <path className="hm-hair" d={i % 2 ? "M31 36 C30 18 42 13 52 14 C63 15 71 24 69 38 C66 28 58 24 50 25 C42 25 35 30 31 36 Z" : "M32 32 C33 20 42 16 50 16 C60 16 68 22 68 32 C60 26 42 26 32 32 Z"} />
              <circle cx="44" cy="38" r="2" fill="#141414" />
              <circle cx="56" cy="38" r="2" fill="#141414" />
              <path d="M44 45 Q50 49 56 45" fill="none" stroke="#141414" strokeWidth="2" strokeLinecap="round" />
              <text x="50" y="84" textAnchor="middle" className="hm-shirt-n">{c.n}</text>
            </svg>
            <span className="hm-sticker-mark">
              <GameMark game={c.game} />
            </span>
            <span className="hm-sticker-name">{c.name}</span>
            <span className="hm-sticker-school">{c.school}</span>
            <span className="hm-sticker-game">{t(`site.games.${c.game}`)}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
