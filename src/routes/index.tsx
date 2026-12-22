import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { GoogleSignIn } from "@/components/landing/google-sign-in";
import { pageHead } from "@/components/landing/seo";
import { MatePuzzle, type PuzzleState } from "@/components/landing/mate-puzzle";
import { Mascot } from "@/components/landing/mascot";
import { RankClimb } from "@/components/landing/rank-climb";
import { LiveTicker } from "@/components/landing/live-ticker";
import { Stickers } from "@/components/landing/stickers";
import "@/components/landing/home.css";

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
  const [mood, setMood] = useState<PuzzleState>("idle");
  const won = mood === "won";
  // A barra fixa só aparece depois que o botão do topo sai da tela.
  const [dock, setDock] = useState(false);
  useEffect(() => {
    const on = () => setDock(window.scrollY > 420);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={`cw-public hm ${won ? "is-won" : ""}`}>
      <PublicHeader />
      <main className="hm-main">
        <section className="hm-hero" aria-labelledby="hm-title">
          <div className="hm-copy">
            <p className="hm-kicker">{t("home.kicker")}</p>
            <h1 id="hm-title" className="hm-title">
              <span className="hm-w hm-w1">{t("home.title1")}</span>{" "}
              <span className="hm-w hm-w2">{t("home.title2")}</span>{" "}
              <span className="hm-w hm-w3">{t("home.title3")}</span>
            </h1>
            <p className="hm-lead">{t("home.lead")}</p>
            <div className="hm-cta hm-cta-top">
              <GoogleSignIn label={won ? t("home.ctaWon") : undefined} />
              <p className="hm-legal">
                {t("site.hero.legal1")} <Link to="/termos">{t("site.footer.terms")}</Link>{" "}
                {t("site.hero.legal2")} <Link to="/privacidade">{t("site.footer.privacy")}</Link>.
              </p>
            </div>
          </div>

          <div className="hm-play">
            <div className="hm-play-head">
              <p className="hm-play-title">
                <span className="hm-chip">{t("home.puzzle.chip")}</span>
                {t("home.puzzle.title")}
              </p>
            </div>
            <div className="hm-play-row">
              <MatePuzzle onState={setMood} />
              <Mascot mood={mood} line={t(`home.mascot.${mood}`)} />
            </div>
            <RankClimb active={won} />
          </div>
        </section>

        <LiveTicker />
        <Stickers />

        <section className="hm-facts" aria-label={t("site.trust.label")}>
          <ul>
            <li><b>13+</b><span>{t("site.trust.age")}</span></li>
            <li><b>R$ 0</b><span>{t("site.trust.free")}</span></li>
            <li><b>6</b><span>{t("home.facts.games")}</span></li>
            <li><b>{t("site.trust.noLinkTitle")}</b><span>{t("site.trust.noLink")}</span></li>
          </ul>
          <Link to="/faq" className="hm-more">
            {t("site.trust.more")} <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
      <div className="hm-dock" data-show={dock ? "1" : "0"} aria-hidden={!dock}>
        <GoogleSignIn label={won ? t("home.ctaWon") : undefined} />
      </div>
      <Footer />
    </div>
  );
}
