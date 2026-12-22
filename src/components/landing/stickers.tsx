import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { PieceSvg } from "@/games/xadrez/pieces";
import { sfx } from "@/lib/sfx";
import { prefersReduced, useInView } from "./fx";

/*
 * Figurinhas de jogadores fictícios, uma por modalidade, estilo álbum.
 * Entram como cartas sendo distribuídas; tocar vira a figurinha (frente/verso).
 * As "raras" têm brilho que percorre a superfície e estrelinhas piscando.
 */
const CARDS = [
  { game: "xadrez", name: "Lucas M.", school: "E.E. Vila Nova", n: 7, shirt: "var(--uniform-red)", skin: "var(--skin-1)", rare: true, rating: 1482, wins: 41, streak: 6 },
  { game: "damas", name: "Júlia C.", school: "Col. Horizonte", n: 12, shirt: "var(--uniform-green)", skin: "var(--skin-3)", rare: false, rating: 1310, wins: 27, streak: 3 },
  { game: "domino", name: "Caio P.", school: "ETEC Ribeirão", n: 3, shirt: "var(--uniform-orange)", skin: "var(--skin-2)", rare: false, rating: 1255, wins: 33, streak: 2 },
  { game: "batalha-naval", name: "Ana L.", school: "E.M. Jardim Sul", n: 21, shirt: "var(--uniform-black)", skin: "var(--skin-2)", rare: true, rating: 1529, wins: 58, streak: 9 },
  { game: "truco-paulista", name: "Davi S.", school: "ETEC Ribeirão", n: 10, shirt: "var(--uniform-wine)", skin: "var(--skin-3)", rare: false, rating: 1290, wins: 36, streak: 4 },
  { game: "truco-mineiro", name: "Gabi O.", school: "Col. Horizonte", n: 5, shirt: "var(--uniform-yellow)", skin: "var(--skin-1)", rare: false, rating: 1344, wins: 30, streak: 5 },
] as const;

const STAR = "M10 0 L12.4 7.6 L20 10 L12.4 12.4 L10 20 L7.6 12.4 L0 10 L7.6 7.6 Z";

export function GameMark({ game }: { game: string }) {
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

function Crest({ school }: { school: string }) {
  const initials = school
    .replace(/^(E\.E\.|E\.M\.|Col\.)\s*/, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <svg viewBox="0 0 60 70" className="hm-crest" aria-hidden="true">
      <path d="M30 3 L56 12 V34 C56 52 44 62 30 67 C16 62 4 52 4 34 V12 Z" />
      <path className="hm-crest-band" d="M4 26 H56" />
      <text x="30" y="50" textAnchor="middle">
        {initials}
      </text>
    </svg>
  );
}

type Card = (typeof CARDS)[number];

function Sticker({ c, i, dealt }: { c: Card; i: number; dealt: boolean }) {
  const { t } = useTranslation();
  const [flip, setFlip] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  // Inclinação seguindo o mouse (só mouse; no toque a figurinha só vira).
  const tilt = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || prefersReduced() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty("--ax", `${(-y * 14).toFixed(1)}deg`);
    ref.current.style.setProperty("--ay", `${(x * 16).toFixed(1)}deg`);
  };
  const untilt = () => {
    ref.current?.style.setProperty("--ax", "0deg");
    ref.current?.style.setProperty("--ay", "0deg");
  };
  return (
    <li
      className={`hm-sticker ${c.rare ? "is-rare" : ""} ${dealt ? "is-dealt" : ""}`}
      style={
        {
          "--tilt": `${[-3, 2, -1.5, 3, -2.5, 1.5][i]}deg`,
          "--shirt": c.shirt,
          "--skin": c.skin,
          "--k": i,
          "--from": `${(2.5 - i) * 60}px`,
        } as CSSProperties
      }
    >
      <button
        ref={ref}
        type="button"
        className={`hm-sticker-btn ${flip ? "is-flipped" : ""}`}
        aria-pressed={flip}
        aria-label={t("home.album.flip", { name: c.name, game: t(`site.games.${c.game}`) })}
        onClick={() => {
          setFlip((f) => !f);
          sfx.play("card");
        }}
        onPointerMove={tilt}
        onPointerLeave={untilt}
      >
        <span className="hm-sticker-inner">
          <span className="hm-face hm-front">
            <span className="hm-sticker-n">{String(c.n).padStart(2, "0")}</span>
            <svg viewBox="0 0 100 90" className="hm-player" aria-hidden="true">
              <path className="hm-shirt" d="M14 90 C16 68 30 60 50 60 C70 60 84 68 86 90 Z" />
              <rect className="hm-skin" x="43" y="50" width="14" height="14" rx="4" />
              <circle className="hm-skin" cx="50" cy="36" r="18" />
              <path className="hm-hair" d={i % 2 ? "M31 36 C30 18 42 13 52 14 C63 15 71 24 69 38 C66 28 58 24 50 25 C42 25 35 30 31 36 Z" : "M32 32 C33 20 42 16 50 16 C60 16 68 22 68 32 C60 26 42 26 32 32 Z"} />
              <g className="hm-player-eyes">
                <circle cx="44" cy="38" r="2" fill="#141414" />
                <circle cx="56" cy="38" r="2" fill="#141414" />
              </g>
              <path d="M44 45 Q50 49 56 45" fill="none" stroke="#141414" strokeWidth="2" strokeLinecap="round" />
              <text x="50" y="84" textAnchor="middle" className="hm-shirt-n">{c.n}</text>
            </svg>
            <span className="hm-sticker-mark">
              <GameMark game={c.game} />
            </span>
            <span className="hm-sticker-name">{c.name}</span>
            <span className="hm-sticker-school">{c.school}</span>
            <span className="hm-sticker-game">{t(`site.games.${c.game}`)}</span>
            {c.rare && (
              <>
                <span className="hm-rare-tag">{t("home.album.rare")}</span>
                <span className="hm-shine" aria-hidden="true" />
                <svg className="hm-sparks" viewBox="0 0 100 140" aria-hidden="true">
                  <g transform="translate(4 30) scale(.6)"><path d={STAR} /></g>
                  <g transform="translate(80 14) scale(.45)"><path d={STAR} /></g>
                  <g transform="translate(76 88) scale(.55)"><path d={STAR} /></g>
                </svg>
              </>
            )}
          </span>
          <span className="hm-face hm-back" aria-hidden={!flip}>
            <Crest school={c.school} />
            <span className="hm-back-name">{c.name}</span>
            <dl className="hm-back-stats">
              <div>
                <dt>{t("home.album.rating")}</dt>
                <dd>{c.rating}</dd>
              </div>
              <div>
                <dt>{t("home.album.wins")}</dt>
                <dd>{c.wins}</dd>
              </div>
              <div>
                <dt>{t("home.album.streak")}</dt>
                <dd>{c.streak}</dd>
              </div>
            </dl>
            <span className="hm-back-foot">{t("home.album.backFoot")}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

export function Stickers() {
  const { t } = useTranslation();
  const [ref, seen, armed] = useInView<HTMLElement>();
  return (
    <section
      ref={ref}
      className={`hm-album ${seen ? "is-in" : ""} ${armed ? "is-wait" : ""}`} aria-labelledby="hm-album-title">
      <div className="hm-album-head">
        <h2 id="hm-album-title" className="hm-slide-title">
          {t("home.album.title")}
        </h2>
        <p>
          {t("home.album.text")} <span className="hm-tag">{t("home.example")}</span>
        </p>
        <p className="hm-album-hint">{t("home.album.hint")}</p>
      </div>
      <ul className="hm-album-grid">
        {CARDS.map((c, i) => (
          <Sticker key={c.game} c={c} i={i} dealt={seen} />
        ))}
      </ul>
    </section>
  );
}
