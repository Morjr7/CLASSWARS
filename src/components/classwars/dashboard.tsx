import { classLabel, levelProgress } from "@/lib/classwars-rules";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ArrowRight,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { usePlayer } from "@/hooks/use-player";
import {
  gameIds,
  ratingsOptions,
  schoolOptions,
  friendsOptions,
  rankingOptions,
} from "@/lib/classwars-data";
import { Avatar, GameIcon, SchoolCrest } from "@/components/brand/brand";
import { Empty, ProgressBar, ScoreNumber, RankPosition } from "./ui";
import { GameArt } from "@/components/match/GameArt";
export function GameGrid({ large = false }: { large?: boolean }) {
  const p = usePlayer();
  const { t } = useTranslation();
  const ratings = useSuspenseQuery(ratingsOptions(p.id)).data;
  return (
    <div className="lobby-games" style={large ? { gridTemplateColumns: undefined } : undefined}>
      {gameIds.map((id, i) => {
        const rating = ratings.find((r) => r.game_id === id);
        return (
          <Link key={id} to="/jogar/$jogo" params={{ jogo: id }} className={`game-card home-game-card${large ? " home-game-card-large" : ""}`}>
            <span className="mono game-number">0{i + 1}</span>
            <ArrowUpRight className="game-arrow" size={17} />
            <GameArt game={id} className="home-game-art" />
            <h3>{t(`games.${id}`)}</h3>
            <span className="mono">
              {rating?.rating ?? 1000}{" "}
              <span className="label" style={{ fontSize: 8 }}>
                {t("common.rating")}
              </span>
            </span>
            {(rating?.placement_games_left ?? 10) > 0 && (
              <p className="label" style={{ fontSize: 8 }}>
                {t("common.classification", { count: 10 - (rating?.placement_games_left ?? 10) })}
              </p>
            )}
          </Link>
        );
      })}
    </div>
  );
}
export function Home() {
  const p = usePlayer();
  const { t } = useTranslation();
  const school = useSuspenseQuery(schoolOptions(p.school_id)).data;
  const friends = useSuspenseQuery(friendsOptions(p.id)).data;
  const quick = useSuspenseQuery(rankingOptions("student", "geral", "week", "class")).data;
  const schoolRank = useSuspenseQuery(rankingOptions("school", "geral", "day", "city")).data;
  const progress = levelProgress(p.xp ?? 0);
  const own = schoolRank.find((r) => r.entity_id === p.school_id);
  return (
    <main className="app-main home-dashboard">
      <div className="home-command">
      <GreetingHero
        name={p.public_name?.split(" ")[0] ?? ""}
        avatar={
          <Avatar
            id={p.avatar_id}
            name={p.public_name ?? ""}
            size={64}
            schoolId={p.school_id}
            schoolName={school?.name ?? null}
          />
        }
        detail={`${school?.short_name ?? ""} · ${classLabel(p.grade, p.class_letter)} · ${t(`onboarding.shifts.${p.shift}`)}`}
      />
      <XpCard level={progress.level} current={progress.current} needed={progress.needed} />
      </div>
      <div className="home-dashboard-grid app-grid">
        <div className="stack home-main-column">
          <section className="card home-school-card">
            <div className="home-section-heading">
              <div>
                <p className="label">{t("home.schoolToday")}</p>
                <h2>{t("home.schoolRank")}</h2>
              </div>
              <span className="home-live-mark" aria-hidden="true" />
            </div>
            {own ? (
              <div className="between" style={{ marginTop: 24 }}>
                <div className="flex">
                  <RankPosition value={Number(own.position)} />
                  <span className="muted">{t("home.schoolRank")}</span>
                </div>
                <ScoreNumber value={Number(own.points)} />
              </div>
            ) : (
              <Empty
                icon={<SchoolCrest id={p.school_id ?? ""} name={school?.name ?? ""} size={48} />}
              >
                {t("home.schoolEmpty")}
              </Empty>
            )}
          </section>
          <section className="home-games-section">
            <div className="home-section-heading home-games-heading">
              <div>
                <p className="label">{t("pages.pickGame")}</p>
                <h2>{t("nav.play")}</h2>
              </div>
              <Link to="/jogar" className="ghost" aria-label={t("nav.play")}><ArrowUpRight size={16} /></Link>
            </div>
            <GameGrid />
          </section>
        </div>
        <aside className="stack home-side-column">
          <section className="card home-leaderboard-card">
            <div className="between">
              <p className="label">{t("home.quick")}</p>
              <Trophy size={18} />
            </div>
            {quick.length ? (
              <div>
                {quick.slice(0, 5).map((r) => (
                  <div className="between friend-row" key={r.entity_id}>
                    <div className="flex">
                      <RankPosition value={Number(r.position)} />
                      <span>{r.name}</span>
                    </div>
                    <span className="mono">{r.points}</span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty icon={<Trophy size={32} />}>{t("ranking.empty")}</Empty>
            )}
            <Link to="/ranking" className="ghost">
              {t("home.rankLink")}
              <ArrowRight size={14} />
            </Link>
          </section>
          <section className="card home-friends-card">
            <div className="home-section-heading">
              <div>
                <p className="label">{t("nav.friends")}</p>
                <h2>{t("home.friends")}</h2>
              </div>
              <UsersThree size={19} />
            </div>
            {friends.friendships.some((f) => f.status === "accepted") ? (
              <div className="flex" style={{ marginTop: 20, flexWrap: "wrap" }}>
                {friends.profiles
                  .filter(
                    (f) =>
                      f.last_seen_at && Date.now() - new Date(f.last_seen_at).getTime() < 300000,
                  )
                  .map((f) => (
                    <Link key={f.id} to="/u/$codigo" params={{ codigo: f.user_code_slug ?? "" }}>
                      <Avatar id={f.avatar_id} name={f.public_name ?? ""} size={48} />
                    </Link>
                  ))}
              </div>
            ) : (
              <Empty
                icon={<UsersThree size={32} />}
                action={
                  <Link to="/amigos" className="ghost">
                    {t("friends.add")}
                  </Link>
                }
              >
                {t("friends.empty")}
              </Empty>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}
/** Cabeçalho simples: boas-vindas e contexto do jogador. */
function GreetingHero({
  name,
  avatar,
  detail,
}: {
  name: string;
  avatar: ReactNode;
  detail: string;
}) {
  const { t } = useTranslation();
  const hour = new Date().getHours();
  const period = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return (
    <section className="pg-hero" aria-label={t("home.welcome")}>
      <span className="pg-hero-avatar">{avatar}</span>
      <div className="pg-hero-text">
        <p className="label">{t(`pages.${period}`)}</p>
        <h1>{t("pages.heroLine", { name })}</h1>
        <p className="muted">{detail}</p>
      </div>
    </section>
  );
}

/** Progresso de nível sem efeitos decorativos. */
function XpCard({ level, current, needed }: { level: number; current: number; needed: number }) {
  const { t } = useTranslation();
  return (
    <section className="pg-xp">
      <div className="pg-xp-top">
        <span className="pg-level">{level}</span>
        <div className="pg-xp-label">
          <strong>{t("pages.xpTitle", { level })}</strong>
          <span>{t("pages.xpLeft", { count: Math.max(0, needed - current), next: level + 1 })}</span>
        </div>
        <span className="pg-xp-num">
          <ScoreNumber value={current} />/{needed}
        </span>
      </div>
      <div className="pg-xp-track">
        <ProgressBar value={current} max={needed} />
      </div>
    </section>
  );
}

export function Play() {
  const { t } = useTranslation();
  return (
    <main className="app-main">
      <div className="page-title">
        <h1>{t("play.title")}</h1>
        <p>{t("play.subtitle")}</p>
      </div>
      <GameGrid large />
    </main>
  );
}
