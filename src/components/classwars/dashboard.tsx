import { classLabel, levelProgress } from "@/lib/classwars-rules";
import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ArrowRight,
  Trophy,
  UsersThree,
  GameController,
  Sword,
  LinkSimple,
  Robot,
} from "@phosphor-icons/react";
import { usePlayer } from "@/hooks/use-player";
import {
  gameIds,
  ratingsOptions,
  schoolOptions,
  friendsOptions,
  rankingOptions,
} from "@/lib/classwars-data";
import { Avatar, GameIcon, SchoolCrest } from "@/components/brand/brand";
import { Empty, ProgressBar, Sheet, ScoreNumber, RankPosition } from "./ui";
export function GameGrid({ large = false }: { large?: boolean }) {
  const p = usePlayer();
  const { t } = useTranslation();
  const ratings = useSuspenseQuery(ratingsOptions(p.id)).data;
  return (
    <div className="lobby-games" style={large ? { gridTemplateColumns: undefined } : undefined}>
      {gameIds.map((id, i) => {
        const rating = ratings.find((r) => r.game_id === id);
        return (
          <Link key={id} to="/jogar/$jogo" params={{ jogo: id }} className="game-card">
            <span className="mono game-number">0{i + 1}</span>
            <ArrowUpRight className="game-arrow" size={17} />
            <GameIcon game={id} size={40} />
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
    <main className="app-main">
      <div className="page-title player-top">
        <Avatar
          id={p.avatar_id}
          name={p.public_name ?? ""}
          size={60}
          schoolId={p.school_id}
          schoolName={school?.name ?? null}
        />
        <div>
          <p className="label">{t("home.welcome")}</p>
          <h1 style={{ fontSize: 34, textTransform: "none" }}>
            {t("home.hello", { name: p.public_name?.split(" ")[0] ?? "" })}
          </h1>
          <p className="muted">
            {school?.short_name} · {classLabel(p.grade, p.class_letter)} ·{" "}
            {t(`onboarding.shifts.${p.shift}`)}
          </p>
        </div>
      </div>
      <div style={{ maxWidth: 440, marginBottom: 30 }}>
        <div className="progress-labels">
          <span>{t("common.level", { level: progress.level })}</span>
          <span>{t("common.xp", { xp: progress.current, max: progress.needed })}</span>
        </div>
        <ProgressBar value={progress.current} max={progress.needed} />
      </div>
      <div className="app-grid">
        <div className="stack">
          <section className="card">
            <p className="label">{t("home.schoolToday")}</p>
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
          <section>
            <p className="label" style={{ marginBottom: 14 }}>
              {t("home.games")}
            </p>
            <GameGrid />
          </section>
          <section className="card">
            <div className="between">
              <p className="label">{t("home.tournament")}</p>
              <span className="badge">{t("common.example")}</span>
            </div>
            <h2 style={{ marginTop: 22, fontSize: 27 }}>{t("home.tournamentName")}</h2>
            <p className="mono muted" style={{ marginTop: 12 }}>
              {t("home.tournamentDate")}
            </p>
          </section>
        </div>
        <aside className="stack">
          <section className="card">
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
          <section className="card">
            <p className="label">{t("home.friends")}</p>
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
export function Game() {
  const { jogo } = useParams({ from: "/_authenticated/jogar/$jogo" });
  const { t } = useTranslation();
  const p = usePlayer();
  const ratings = useSuspenseQuery(ratingsOptions(p.id)).data;
  const [mode, setMode] = useState("");
  if (!gameIds.some((id) => id === jogo))
    return (
      <main className="app-main">
        <Empty
          icon={<GameController size={44} />}
          action={
            <Link className="btn" to="/jogar">
              {t("nav.play")}
            </Link>
          }
        >
          {t("common.noResults")}
        </Empty>
      </main>
    );
  const rating = ratings.find((r) => r.game_id === jogo);
  return (
    <main className="app-main" style={{ maxWidth: 780 }}>
      <Link to="/jogar" className="ghost">
        {t("common.back")}
      </Link>
      <div className="page-title flex" style={{ marginTop: 22 }}>
        <GameIcon game={jogo} size={60} />
        <div>
          <h1>{t(`games.${jogo}`)}</h1>
          <p>{t(`gameDescriptions.${jogo}`)}</p>
        </div>
      </div>
      <div className="between card" style={{ marginBottom: 24 }}>
        <span className="mono">
          {rating?.rating ?? 1000} {t("common.rating")}
        </span>
        <span className="help">{t("play.schoolPosition")}</span>
      </div>
      <div className="stack">
        {[
          { key: "ranked", Icon: Sword },
          { key: "friend", Icon: LinkSimple },
          { key: "bot", Icon: Robot },
        ].map(({ key, Icon }) => (
          <button
            key={key}
            className="card between"
            style={{ textAlign: "left" }}
            onClick={() => setMode(key)}
          >
            <div className="flex">
              <Icon size={28} weight="bold" />
              <div>
                <h3>{t(`play.${key}`)}</h3>
                <p className="muted" style={{ marginTop: 6 }}>
                  {t(`play.${key}Copy`)}
                </p>
              </div>
            </div>
            <ArrowRight size={24} />
          </button>
        ))}
      </div>
      <Sheet
        open={!!mode}
        onClose={() => setMode("")}
        title={t("play.soon")}
        description={t("play.soonCopy")}
      >
        <div className="stack">
          <p className="muted">{t("play.demo")}</p>
          <ProgressBar variant="indeterminate" />
          <div className="between">
            <span>{t("play.searching")}</span>
            <span className="mono">00:12</span>
          </div>
        </div>
      </Sheet>
    </main>
  );
}
