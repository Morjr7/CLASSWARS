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
import { HeroTitle } from "@/components/landing/hero-title";
import { FloatField } from "@/components/landing/float-field";
import { Facts } from "@/components/landing/facts";
import { GamesStrip } from "@/components/landing/games-strip";
import { useInView } from "@/components/landing/fx";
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
  const [hint, setHint] = useState(false);
  const won = mood === "won";
  const face = hint && (mood === "idle" || mood === "picked") ? "hint" : mood;
  const [tickRef, tickIn] = useInView<HTMLDivElement>("0px");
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
      <FloatField />
      <main className="hm-main">
        <section className="hm-hero" aria-labelledby="hm-title">
          <div className="hm-copy">
            <p className="hm-kicker">{t("home.kicker")}</p>
            <HeroTitle
              id="hm-title"
              words={[t("home.title1"), t("home.title2"), t("home.title3")]}
              stamp={1}
            />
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
              <MatePuzzle onState={setMood} onHint={setHint} />
              <Mascot mood={face} line={t(`home.mascot.${face}`)} />
            </div>
            <RankClimb active={won} />
          </div>
        </section>

        <div ref={tickRef} className={`hm-wipe ${tickIn ? "is-in" : ""}`}>
          <LiveTicker />
        </div>
        <GamesStrip />
        <Stickers />
        <Facts />
      </main>
      <div className="hm-dock" data-show={dock ? "1" : "0"} aria-hidden={!dock}>
        <GoogleSignIn label={won ? t("home.ctaWon") : undefined} />
      </div>
      <Footer />
    </div>
  );
}
