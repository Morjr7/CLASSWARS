import { classLabel, levelProgress } from "@/lib/classwars-rules";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ArrowRight,
  Trophy,
  UsersThree,
  Robot,
  Sword,
  ChartLineUp,
  Medal as MedalIcon,
  Sun,
  SunHorizon,
  MoonStars,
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
      <NextMoves />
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
/** Cartão de saudação: muda com a hora do dia, palavras sobem uma a uma, avatar quica. */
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
  const Icon = period === "morning" ? Sun : period === "afternoon" ? SunHorizon : MoonStars;
  const words = t("pages.heroLine", { name: "__N__" }).split(" ");
  return (
    <section className="pg-hero" aria-label={t("home.welcome")}>
      <span className="pg-hero-chevrons" aria-hidden="true">
        {[0, 1].map((i) => (
          <svg key={i} viewBox="0 0 70 120" fill="currentColor">
            <path d="M0 0h30l40 60-40 60H0l40-60Z" />
          </svg>
        ))}
      </span>
      <span className="pg-hero-avatar">{avatar}</span>
      <div className="pg-hero-text">
        <p className="label">
          <span className="pg-sun" aria-hidden="true">
            <Icon size={14} weight="fill" />
          </span>
          {t(`pages.${period}`)}
        </p>
        <h1>
          {words.map((w, i) => (
            <span
              key={i}
              className={`pg-word ${w.includes("__N__") ? "pg-name" : ""}`}
              style={{ ["--i" as string]: i }}
            >
              {w.replace("__N__", name)}
              {i < words.length - 1 ? "\u00a0" : ""}
            </span>
          ))}
        </h1>
        <p className="muted">{detail}</p>
      </div>
    </section>
  );
}
/** XP: barra enche e solta faíscas na ponta. */
function XpCard({ level, current, needed }: { level: number; current: number; needed: number }) {
  const { t } = useTranslation();
  const pct = Math.min(100, Math.max(0, (current / Math.max(1, needed)) * 100));
  return (
    <section className="pg-xp">
      <div className="pg-xp-top">
        <span className="pg-level">{level}</span>
        <div className="pg-xp-label">
          <strong>{t("pages.xpTitle", { level })}</strong>
          <span>
            {t("pages.xpLeft", { count: Math.max(0, needed - current), next: level + 1 })}
          </span>
        </div>
        <span className="pg-xp-num">
          <ScoreNumber value={current} />/{needed}
        </span>
      </div>
      <div className="pg-xp-track">
        <ProgressBar value={current} max={needed} />
        <span className="pg-sparks" style={{ left: `${pct}%` }} aria-hidden="true">
          {SPARKS.map(([dx, dy], i) => (
            <i
              key={i}
              style={{
                ["--i" as string]: i,
                ["--dx" as string]: `${dx}px`,
                ["--dy" as string]: `${dy}px`,
              }}
            />
          ))}
        </span>
      </div>
    </section>
  );
}
const SPARKS: [number, number][] = [
  [14, -18],
  [22, -6],
  [10, 14],
  [-6, -20],
  [26, 10],
  [4, -26],
  [18, 20],
  [-10, 16],
];
const MOVES = [
  { kind: "bot", to: "/jogar", icon: Robot },
  { kind: "friend", to: "/amigos", icon: Sword },
  { kind: "rank", to: "/ranking", icon: ChartLineUp },
  { kind: "medal", to: "/perfil", icon: MedalIcon },
] as const;
/** "Próximo movimento": quatro atalhos que entram em cascata, cada ícone com seu jeito. */
function NextMoves() {
  const { t } = useTranslation();
  return (
    <section aria-label={t("pages.movesTitle")}>
      <p className="label pg-moves-title">
        <i aria-hidden="true" />
        {t("pages.movesTitle")}
      </p>
      <div className="pg-moves">
        {MOVES.map((m, i) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.kind}
              to={m.to}
              className="pg-move"
              data-kind={m.kind}
              data-hot={i === 0 ? "1" : undefined}
              style={{ ["--i" as string]: i }}
            >
              <span className="pg-move-icon" aria-hidden="true">
                <Icon size={26} weight="bold" />
              </span>
              <ArrowUpRight className="pg-move-go" size={16} aria-hidden="true" />
              <strong>{t(`pages.moves.${m.kind}.title`)}</strong>
              <p>{t(`pages.moves.${m.kind}.copy`)}</p>
              <span className="pg-move-tag">{t(`pages.moves.${m.kind}.tag`)}</span>
            </Link>
          );
        })}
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
