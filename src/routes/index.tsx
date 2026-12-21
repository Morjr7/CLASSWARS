import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import {
  ArrowRight,
  ShieldCheck,
  UserCircle,
  ChatCircleText,
  Flag,
  ArrowUpRight,
  Student,
} from "@phosphor-icons/react";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { SchoolCrest, GameIcon } from "@/components/brand/brand";
import { Tabs, RankPosition, GoogleMark } from "@/components/classwars/ui";
import { gameIds } from "@/lib/classwars-data";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/")({
  head: () => meta("Sua escola contra todas"),
  component: Landing,
});
function Landing() {
  const { t } = useTranslation();
  const [season, setSeason] = useState("day");
  const seasons = ["day", "week", "month", "bimester", "semester", "year"];
  const safetyIcons = [Student, UserCircle, ChatCircleText, Flag];
  return (
    <>
      <PublicHeader />
      <main>
        <section className="hero">
          <div className="court" />
          <div className="wrap hero-grid">
            <div>
              <div className="season-label">
                <span className="dot" />
                {t("landing.season")}
              </div>
              <h1>
                {t("landing.title1")} <span className="editorial">{t("landing.school")}</span>
                <br />
                {t("landing.title2")}
              </h1>
              <p className="hero-copy">{t("landing.description")}</p>
              <div className="hero-actions">
                <Link to="/entrar" className="btn primary">
                  {t("landing.choose")}
                  <ArrowRight size={19} weight="bold" />
                </Link>
                <Link to="/entrar" className="ghost">
                  {t("landing.account")}
                  <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="hero-tag">{t("landing.tagline")}</div>
            </div>
            <div className="scoreboard">
              <div className="board-top between">
                <span className="label">{t("landing.scoreLabel")}</span>
                <span className="badge">{t("common.example")}</span>
              </div>
              <div className="board-teams">
                <div className="board-team">
                  <SchoolCrest id="example-alpha" name={t("landing.exampleA")} size={87} />
                  <span className="board-team-name">{t("landing.exampleA")}</span>
                  <span className="board-number mono winner">128</span>
                </div>
                <span className="board-x">{t("common.vs")}</span>
                <div className="board-team">
                  <SchoolCrest id="example-beta" name={t("landing.exampleB")} size={87} />
                  <span className="board-team-name">{t("landing.exampleB")}</span>
                  <span className="board-number mono">096</span>
                </div>
              </div>
              <div className="board-bottom">
                <div className="score-bars">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} className={i < 7 ? "on" : ""} />
                  ))}
                </div>
                <span className="label" style={{ fontSize: 8 }}>
                  {t("landing.scoreFoot")}
                </span>
              </div>
            </div>
          </div>
        </section>
        <section className="games-section">
          <div className="wrap">
            <div className="between">
              <div>
                <p className="label">{t("landing.gamesLabel")}</p>
                <h2 className="section-heading">{t("landing.gamesTitle")}</h2>
              </div>
              <p className="label">{t("landing.format")}</p>
            </div>
            <div className="games-row">
              {gameIds.map((id, i) => (
                <Link to="/entrar" key={id} className="game-card">
                  <span className="mono game-number">0{i + 1}</span>
                  <ArrowUpRight className="game-arrow" size={16} />
                  <GameIcon game={id} size={46} />
                  <h3>{t(`games.${id}`)}</h3>
                  <p>{t(`gameDescriptions.${id}`)}</p>
                </Link>
              ))}
            </div>
            <p className="format">{t("landing.gamesCopy")}</p>
          </div>
        </section>
        <div className="wrap">
          <section className="how-section">
            <div>
              <p className="label">{t("landing.howLabel")}</p>
              <h2 className="section-heading">{t("landing.howTitle")}</h2>
            </div>
            <div className="bracket">
              {[0, 1, 2].map((i) => (
                <div className="bracket-item" key={i}>
                  <span className="mono">0{i + 1}</span>
                  <p>{t(`landing.steps.${i}`)}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="ranking-public">
            <div>
              <p className="label">{t("landing.rankLabel")}</p>
              <h2>{t("landing.rankTitle")}</h2>
              <p className="muted">{t("landing.rankCopy")}</p>
            </div>
            <div className="stack">
              <Tabs
                value={season}
                onChange={setSeason}
                label={t("common.season")}
                options={seasons.map((s) => ({ value: s, label: t(`ranking.seasons.${s}`) }))}
              />
              <div className="rank-table">
                <div className="rank-demo-top">
                  <span className="label">
                    {t("nav.ranking")} · {t(`ranking.seasons.${season}`)}
                  </span>
                  <span className="badge">{t("common.example")}</span>
                </div>
                {[0, 1, 2].map((i) => (
                  <div className="rank-row" key={i}>
                    <RankPosition value={i + 1} />
                    <div className="flex">
                      <SchoolCrest
                        id={`landing-${i}`}
                        name={t(`landing.demoSchools.${i}`)}
                        size={27}
                      />
                      <span style={{ fontSize: 12, fontWeight: 600 }}>
                        {t(`landing.demoSchools.${i}`)}
                      </span>
                    </div>
                    <span className="points mono">
                      {[128, 96, 72][i]! * (seasons.indexOf(season) + 1)}{" "}
                      <span className="label" style={{ fontSize: 8 }}>
                        {t("common.points")}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="safety-section">
            <div>
              <p className="label">{t("landing.securityLabel")}</p>
              <h2>{t("landing.securityTitle")}</h2>
            </div>
            <div className="safety-list">
              {safetyIcons.map((Icon, i) => (
                <div className="flex" key={i}>
                  <Icon size={20} weight="bold" />
                  <span>{t(`landing.security.${i}`)}</span>
                </div>
              ))}
              <p className="help">{t("landing.securityNote")}</p>
            </div>
          </section>
        </div>
        <section className="final-banner">
          <div className="wrap">
            <div>
              <h2>{t("landing.final")}</h2>
              <p>{t("landing.finalCopy")}</p>
            </div>
            <Link to="/entrar" className="btn">
              <GoogleMark />
              {t("auth.google")}
              <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
