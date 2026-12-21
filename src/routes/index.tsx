import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState, type CSSProperties } from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { Logo } from "@/components/brand/brand";
import { GoogleMark } from "@/components/classwars/ui";
import { OptionalImage } from "@/components/landing/optional-image";
import "@/components/landing/landing.css";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ClassWars — Sua escola contra todas" },
      {
        name: "description",
        content:
          "Competições de tabuleiro e cartas entre alunos, turmas e escolas. Sua escola contra todas.",
      },
      { property: "og:title", content: "ClassWars — Sua escola contra todas" },
      {
        property: "og:description",
        content:
          "Competições de tabuleiro e cartas entre alunos, turmas e escolas. Sua escola contra todas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "preload",
        as: "font",
        type: "font/ttf",
        crossOrigin: "anonymous",
        href: "https://fonts.gstatic.com/s/archivo/v25/k3k6o8UDI-1M0wlSV9XAw6lQkqWY8Q9osJaRE-NWIDdgffTTnTRp8A.ttf",
      },
    ],
  }),
  component: Landing,
});
const games = [
  "xadrez",
  "damas",
  "domino",
  "batalha-naval",
  "truco-paulista",
  "truco-mineiro",
] as const;
function Landing() {
  const { t, i18n } = useTranslation();
  const [hoveredGame, setHoveredGame] = useState<string | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  return (
    <div className="cw-landing">
      <header className="cw-public-header cw-page-width">
        <Link to="/" aria-label={t("brand")}>
          <Logo />
        </Link>
        <nav aria-label={t("landing.headerNav")}>
          <Link to="/entrar" className="cw-text-link">
            {t("common.enter")}
          </Link>
          <Link to="/entrar" className="btn primary cw-small-button">
            {t("common.create")}
          </Link>
        </nav>
      </header>
      <main>
        <section className="cw-opening cw-page-width" aria-labelledby="cw-opening-title">
          <OptionalImage
            src="/images/landing/hero.webp"
            mobileSrc="/images/landing/hero-mobile.webp"
            alt=""
            className="cw-hero-photo"
            sizes="(max-width: 767px) 100vw, 50vw"
            priority
          />
          <div className="cw-opening-content">
            <p className="cw-eyebrow cw-season">
              <span aria-hidden="true" />
              {t("landing.season")}
            </p>
            <h1 id="cw-opening-title" className="cw-poster-title">
              <span>{t("landing.opening1")}</span>
              <span>{t("landing.opening2")}</span>
              <span>
                {t("landing.opening3")}
                <span className="cw-title-period">.</span>
              </span>
            </h1>
            <div className="cw-opening-bottom">
              <p>{t("landing.description")}</p>
              <div className="cw-opening-actions">
                <Link to="/entrar" className="btn primary cw-school-button">
                  {t("landing.choose")}
                  <ArrowRight size={20} weight="bold" aria-hidden="true" />
                </Link>
                <Link to="/entrar" className="cw-text-link">
                  {t("landing.account")}
                </Link>
              </div>
            </div>
          </div>
        </section>
        <section className="cw-modalities cw-page-width" aria-labelledby="cw-modalities-title">
          <h2 id="cw-modalities-title" className="cw-eyebrow">
            {t("landing.gamesLabel")} — 06
          </h2>
          <ol className="cw-game-list">
            {games.map((id, index) => (
              <li
                key={id}
                className="cw-game-line"
                onPointerMove={(event) => {
                  if (event.pointerType !== "mouse") return;
                  const bounds = event.currentTarget.getBoundingClientRect();
                  setHoveredGame(id);
                  setCursor({
                    x: Math.max(0, Math.min(bounds.width - 160, event.clientX - bounds.left + 20)),
                    y: event.clientY - bounds.top - 100,
                  });
                }}
                onPointerLeave={() => setHoveredGame(null)}
              >
                <span className="cw-game-number">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="cw-game-name">{t(`landing.gameNames.${id}`)}</h3>
                <p className="cw-game-description">{t(`landing.gameDescriptions.${id}`)}</p>
                <span className="cw-game-format">1×1</span>
                {hoveredGame === id && (
                  <div
                    className="cw-game-preview"
                    style={
                      {
                        "--cursor-x": `${cursor.x}px`,
                        "--cursor-y": `${cursor.y}px`,
                      } as CSSProperties
                    }
                  >
                    <OptionalImage
                      src={`/images/landing/game-${id}.webp`}
                      alt=""
                      sizes="160px"
                      className="cw-game-photo"
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
        <section className="cw-closing" aria-labelledby="cw-closing-title">
          <OptionalImage
            src="/images/landing/closing.webp"
            alt=""
            className="cw-closing-photo"
            sizes="40vw"
          />
          <div className="cw-page-width cw-closing-content">
            <h2 id="cw-closing-title">
              <span>{t("landing.closing1")}</span>
              <span>{t("landing.closing2")}</span>
            </h2>
            <div className="cw-closing-actions">
              <Link to="/entrar" className="btn google cw-google-button">
                <GoogleMark />
                {t("auth.google")}
              </Link>
              <p>{t("landing.safety")}</p>
            </div>
          </div>
        </section>
      </main>
      <footer className="cw-public-footer cw-page-width">
        <div className="cw-footer-line">
          <div className="cw-footer-brand">
            <Link to="/" aria-label={t("brand")}>
              <Logo />
            </Link>
            <span>{t("landing.rights", { year: 2026 })}</span>
          </div>
          <nav aria-label={t("landing.footerNav")}>
            <Link to="/termos">{t("landing.terms")}</Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacidade">{t("landing.privacy")}</Link>
            <span aria-hidden="true">·</span>
            <Link to="/suporte">{t("landing.support")}</Link>
          </nav>
          <button
            className="cw-language"
            aria-label={t("landing.changeLanguage")}
            onClick={() =>
              void i18n.changeLanguage(i18n.language.startsWith("en") ? "pt-BR" : "en")
            }
          >
            {i18n.language.startsWith("en") ? t("settings.en") : t("settings.pt")}
          </button>
        </div>
        <p className="cw-disclaimer">{t("landing.pageDisclaimer")}</p>
      </footer>
    </div>
  );
}
