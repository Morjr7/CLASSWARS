import { classLabel, levelProgress } from "@/lib/classwars-rules";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import {
  Copy,
  ClockCounterClockwise,
  UserCircle,
  ArrowRight,
  ArrowsClockwise,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { usePlayer } from "@/hooks/use-player";
import { useAuth } from "@/hooks/use-auth";
import {
  schoolOptions,
  adminOptions,
  ratingsOptions,
  medalsOptions,
  historyOptions,
  publicProfileOptions,
  gameIds,
  type Profile,
  type PublicProfile,
} from "@/lib/classwars-data";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, SchoolCrest, GameIcon, Medal, StaffBadge } from "@/components/brand/brand";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { Button, Tabs, ProgressBar, Sheet, Empty, ScoreNumber, copyCode } from "./ui";
export function PlayerCard({
  player,
  own = false,
}: {
  player: Profile | PublicProfile;
  own?: boolean;
}) {
  const { t } = useTranslation();
  const school = useSuspenseQuery(schoolOptions(player.school_id)).data;
  const xp = "xp" in player ? player.xp : 0;
  const progress = levelProgress(xp ?? 0);
  const [flipped, setFlipped] = useState(false);
  const admin = useQuery({ ...adminOptions(player.id ?? ""), enabled: own }).data;
  const staff =
    (school as { network?: string | null } | null)?.network === "equipe" || (own && admin === true);
  const ref = useRef<HTMLDivElement>(null);
  const [tilting, setTilting] = useState(false);
  // Inclina a figurinha seguindo o dedo/mouse; as faixas do brilho correm junto.
  function tilt(e: ReactPointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    const y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
    el.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * 12}deg`);
    el.style.setProperty("--hx", String(Math.round(-120 + x * 160)));
    if (!tilting) setTilting(true);
  }
  function reset() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--hx", "-60");
    setTilting(false);
  }
  return (
    <div
      ref={ref}
      className="sticker"
      data-flipped={flipped ? "1" : undefined}
      data-staff={staff ? "1" : undefined}
      data-tilting={tilting ? "1" : undefined}
      onPointerMove={tilt}
      onPointerLeave={reset}
      onPointerUp={reset}
      onPointerCancel={reset}
    >
      <button
        type="button"
        className="sticker-flip"
        aria-pressed={flipped}
        onClick={() => setFlipped(!flipped)}
      >
        <ArrowsClockwise size={16} weight="bold" />
        {t(flipped ? "design.front" : "design.back")}
      </button>
      <div className="pg-tilt">
        <div className="sticker-inner">
          <section className="card player-card sticker-front" aria-hidden={flipped} inert={flipped}>
            <span className="pg-holo" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <p className="label" style={{ marginBottom: 20 }}>
              {t("profile.codeTitle")}
            </p>
            <Avatar
              id={player.avatar_id}
              name={player.public_name ?? ""}
              size={96}
              schoolId={player.school_id}
              schoolName={school?.name ?? null}
            />
            <h2>{player.public_name}</h2>
            <div className="player-code">
              {player.user_code}
              <button
                className="ghost"
                aria-label={t("common.copy")}
                onClick={() => void copyCode(player.user_code ?? "", t)}
              >
                <Copy size={18} />
              </button>
            </div>
            {staff && (
              <div className="player-team">
                <StaffBadge size={30} />
              </div>
            )}
            <div className="flex" style={{ justifyContent: "center", margin: "20px 0" }}>
              <SchoolCrest id={player.school_id ?? ""} name={school?.name ?? ""} size={38} />
              <div style={{ textAlign: "left" }}>
                <strong>{school?.short_name ?? school?.name}</strong>
                <p className="help">
                  {classLabel(player.grade, player.class_letter)} ·{" "}
                  {t(`onboarding.shifts.${player.shift}`)}
                </p>
                {school && !school.approved && <span className="badge">{t("common.pending")}</span>}
              </div>
            </div>
            <div className="progress-labels">
              <span>{t("common.level", { level: own ? progress.level : player.level })}</span>
              {own && <span>{t("common.xp", { xp: progress.current, max: progress.needed })}</span>}
            </div>
            {own && <ProgressBar value={progress.current} max={progress.needed} />}
          </section>
          <section
            className="card player-card sticker-back"
            aria-hidden={!flipped}
            inert={!flipped}
          >
            <p className="label">{t("design.playerSheet")}</p>
            <h2>{player.public_name}</h2>
            <dl className="sticker-stats">
              <div>
                <dt>{t("design.level")}</dt>
                <dd>
                  <ScoreNumber value={own ? progress.level : (player.level ?? 1)} />
                </dd>
              </div>
              <div>
                <dt>{t("design.totalXp")}</dt>
                <dd>
                  <ScoreNumber value={xp ?? 0} />
                </dd>
              </div>
              <div>
                <dt>{t("design.school")}</dt>
                <dd>{school?.short_name ?? school?.name ?? "—"}</dd>
              </div>
              <div>
                <dt>{t("design.class")}</dt>
                <dd>{classLabel(player.grade, player.class_letter)}</dd>
              </div>
            </dl>
            <p className="mono help">{player.user_code}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
/** Medalha que gira ao tocar (as bloqueadas só tremem). */
function SpinMedal({ rarity, locked }: { rarity: string; locked: boolean }) {
  const { t } = useTranslation();
  const [spin, setSpin] = useState(false);
  const state = spin ? (locked ? "locked" : "ok") : undefined;
  return (
    <span className="pg-medal-wrap" data-spin={state}>
      <button
        type="button"
        className="pg-medal"
        data-spin={state}
        aria-label={t("pages.tapMedal")}
        onClick={() => setSpin(true)}
        onAnimationEnd={() => setSpin(false)}
      >
        <Medal rarity={rarity} locked={locked} />
      </button>
      {!locked && (
        <>
          <b />
          <b />
          <b />
        </>
      )}
    </span>
  );
}
function ProfileBody({ player, own = false }: { player: Profile | PublicProfile; own?: boolean }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState("stats");
  const [qr, setQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const { user } = useAuth();
  const id = player.id ?? "";
  const ratings = useSuspenseQuery(ratingsOptions(id, own)).data;
  const medals = useSuspenseQuery(medalsOptions(id, own)).data;
  const history = useSuspenseQuery(historyOptions(id, own)).data;
  return (
    <>
      <PlayerCard player={player} own={own} />
      <div className="profile-actions">
        <Button onClick={() => setQr(true)}>{t("profile.qr")}</Button>
        {own ? (
          <Link to="/configuracoes" className="btn">
            {t("profile.edit")}
          </Link>
        ) : (
          user && (
            <Button
              loading={busy}
              onClick={async () => {
                setBusy(true);
                const { data, error } = await supabase.rpc("send_friend_request", {
                  code: player.user_code ?? "",
                });
                setBusy(false);
                const ok =
                  !error && data && typeof data === "object" && !Array.isArray(data) && data["ok"];
                if (ok) toast.success(t("friends.sent"));
                else toast.error(t("friends.failed"));
              }}
            >
              {t("profile.add")}
            </Button>
          )
        )}
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        label={t("nav.profile")}
        options={["stats", "medals", ...(own ? ["history"] : [])].map((v) => ({
          value: v,
          label: t(`profile.${v}`),
        }))}
      />
      <div style={{ marginTop: 24 }}>
        {tab === "stats" && (
          <div className="statistics">
            {gameIds.map((game, gi) => {
              const r = ratings.find((r) => r.game_id === game);
              const played = r?.games_played ?? 0;
              const wins = r?.wins ?? 0;
              const losses = r?.losses ?? 0;
              const winRate = played ? Math.round((wins / played) * 100) : 0;
              return (
                <div className="card pg-in" key={game} style={{ ["--i" as string]: gi }}>
                  <div className="between">
                    <div className="flex">
                      <GameIcon game={game} size={28} />
                      <h3>{t(`games.${game}`)}</h3>
                    </div>
                    <span className="mono lime">{r?.rating ?? 1000}</span>
                  </div>
                  <div className="stat-grid">
                    {[
                      { key: "games", value: played },
                      { key: "wins", value: wins },
                      { key: "losses", value: losses },
                      { key: "winRate", value: winRate },
                      { key: "best", value: r?.peak_rating ?? 1000 },
                    ].map((s) => (
                      <div key={s.key}>
                        <span className="label">{t(`profile.${s.key}`)}</span>
                        <p>{s.key === "best" ? s.value : <ScoreNumber value={s.value} />}</p>
                      </div>
                    ))}
                  </div>
                  <div className="pg-bars" aria-hidden="true">
                    <div className="pg-bar-row">
                      <span>{t("pages.winRate")}</span>
                      <span className="pg-bar">
                        <i style={{ ["--v" as string]: winRate / 100, ["--i" as string]: gi }} />
                      </span>
                      <b>{winRate}%</b>
                    </div>
                    <div className="pg-bar-row">
                      <span>{t("pages.record")}</span>
                      <span className="pg-bar split">
                        {wins + losses > 0 && (
                          <>
                            <i style={{ ["--w" as string]: wins, ["--i" as string]: gi }} />
                            <i style={{ ["--w" as string]: losses, ["--i" as string]: gi + 1 }} />
                          </>
                        )}
                      </span>
                      <b>
                        {wins}×{losses}
                      </b>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tab === "medals" && (
          <div className="medal-grid">
            {medals.all.map((m, mi) => {
              const locked = !medals.own.some((o) => o.medal_id === m.id);
              return (
                <div className="card medal-card pg-in" key={m.id} style={{ ["--i" as string]: mi }}>
                  <SpinMedal rarity={m.rarity ?? "bronze"} locked={locked} />
                  <strong>{t(m.name_key ?? "")}</strong>
                  <p>{t(m.description_key ?? "")}</p>
                  {locked && <span className="badge">{t("profile.locked")}</span>}
                </div>
              );
            })}
          </div>
        )}
        {tab === "history" &&
          (history.length ? (
            <div className="card">
              {history.map((m) => (
                <div className="friend-row between" key={m.id}>
                  <span>{t(`games.${m.game_id}`)}</span>
                  <span className="mono">{m.result}</span>
                  <span className="help">
                    {m.ended_at ? new Date(m.ended_at).toLocaleDateString("pt-BR") : ""}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty pose="sleep" icon={<ClockCounterClockwise size={40} />}>
                {t("profile.historyEmpty")}
              </Empty>
            </div>
          ))}
      </div>
      <Sheet open={qr} onClose={() => setQr(false)} title={t("profile.qr")}>
        <div className="qr">
          <QRCodeSVG value={`https://classwarsapp.com/u/${player.user_code_slug}`} size={230} />
        </div>
        <p className="mono" style={{ textAlign: "center" }}>
          {player.user_code}
        </p>
        <p className="help" style={{ textAlign: "center", marginTop: 12 }}>
          {t("onboarding.codeHelp")}
        </p>
      </Sheet>
    </>
  );
}
export function ProfilePage() {
  const p = usePlayer();
  return (
    <main className="app-main profile-page">
      <ProfileBody player={p} own />
    </main>
  );
}
export function PublicProfilePage() {
  const { codigo } = useParams({ from: "/u/$codigo" });
  const { t } = useTranslation();
  const player = useSuspenseQuery(publicProfileOptions(codigo)).data;
  return (
    <>
      <PublicHeader />
      <main className="app-main">
        {player ? (
          <ProfileBody player={player} />
        ) : (
          <Empty
            icon={<UserCircle size={52} />}
            action={
              <Link to="/" className="btn">
                {t("nav.home")}
              </Link>
            }
          >
            {t("profile.unavailable")}
          </Empty>
        )}
      </main>
      <Footer />
    </>
  );
}
