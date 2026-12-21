import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { Reveal } from "@/components/layout/motion";
import { Scoreboard } from "@/components/landing/scoreboard";
import { GAME_IDS, PixelGameIcon } from "@/components/landing/pixel-icons";
import { GoogleSignIn } from "@/components/landing/google-sign-in";
import { pageHead } from "@/components/landing/seo";
import "@/components/landing/landing.css";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      title: "ClassWars — Sua escola contra todas",
      description:
        "Xadrez, damas, dominó, batalha naval e truco valendo ponto pra sua turma e pra sua escola. Grátis, a partir de 13 anos.",
      path: "/",
      rawTitle: true,
    }),
  component: Landing,
});

function Landing() {
  const { t } = useTranslation();
  return (
    <div className="cw-public cw-landing">
      <PublicHeader />
      <main className="cw-landing-main">
        <section className="cw-hero" aria-labelledby="cw-hero-title">
          <div className="cw-hero-copy">
            <p className="cw-kicker">
              <span className="cw-kicker-dot" aria-hidden="true" />
              {t("site.hero.kicker")}
            </p>
            <h1 id="cw-hero-title" className="cw-hero-title">
              <span className="cw-line">
                <span>{t("site.hero.line1")}</span>
              </span>
              <span className="cw-line">
                <span>{t("site.hero.line2")}</span>
              </span>
              <span className="cw-line">
                <span>
                  {t("site.hero.line3")}
                  <span className="cw-hero-dot">.</span>
                </span>
              </span>
            </h1>
            <p className="cw-hero-text">{t("site.hero.text")}</p>
            <div className="cw-hero-actions">
              <GoogleSignIn />
              <p className="cw-hero-legal">
                {t("site.hero.legal1")} <Link to="/termos">{t("site.footer.terms")}</Link>{" "}
                {t("site.hero.legal2")} <Link to="/privacidade">{t("site.footer.privacy")}</Link>.
              </p>
            </div>
          </div>
          <div className="cw-hero-board">
            <Scoreboard />
          </div>
        </section>

        <section className="cw-games" aria-labelledby="cw-games-title">
          <h2 id="cw-games-title" className="cw-section-label">
            {t("site.gamesTitle")}
            <span>06</span>
          </h2>
          <ul className="cw-games-grid">
            {GAME_IDS.map((id, i) => (
              <Reveal as="li" key={id} delay={i * 70} className="cw-game-cell">
                <span className="cw-game-num">{String(i + 1).padStart(2, "0")}</span>
                <PixelGameIcon game={id} size={40} />
                <span className="cw-game-name">{t(`site.games.${id}`)}</span>
                <span className="cw-game-note">{t(`site.gameNotes.${id}`)}</span>
              </Reveal>
            ))}
          </ul>
        </section>

        <Reveal as="section" className="cw-trust" aria-label={t("site.trust.label")}>
          <ul>
            <li>
              <b>13+</b>
              <span>{t("site.trust.age")}</span>
            </li>
            <li>
              <b>R$ 0</b>
              <span>{t("site.trust.free")}</span>
            </li>
            <li>
              <b>{t("site.trust.nameExample")}</b>
              <span>{t("site.trust.name")}</span>
            </li>
            <li>
              <b>{t("site.trust.noLinkTitle")}</b>
              <span>{t("site.trust.noLink")}</span>
            </li>
          </ul>
          <Link to="/faq" className="cw-trust-more">
            {t("site.trust.more")}
            <span aria-hidden="true">→</span>
          </Link>
        </Reveal>
      </main>
      <Footer />
    </div>
  );
}
