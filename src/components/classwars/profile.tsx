import { classLabel, levelProgress } from "@/lib/classwars-rules";
import { useState } from "react";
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
  return (
    <div
      className="sticker"
      data-flipped={flipped ? "1" : undefined}
      data-staff={staff ? "1" : undefined}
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
      <div className="sticker-inner">
        <section className="card player-card sticker-front" aria-hidden={flipped} inert={flipped}>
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
        <section className="card player-card sticker-back" aria-hidden={!flipped} inert={!flipped}>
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
            {gameIds.map((game) => {
              const r = ratings.find((r) => r.game_id === game);
              return (
                <div className="card" key={game}>
                  <div className="between">
                    <div className="flex">
                      <GameIcon game={game} size={28} />
                      <h3>{t(`games.${game}`)}</h3>
                    </div>
                    <span className="mono lime">{r?.rating ?? 1000}</span>
                  </div>
                  <div className="stat-grid">
                    {[
                      { key: "games", value: r?.games_played ?? 0 },
                      { key: "wins", value: r?.wins ?? 0 },
                      { key: "losses", value: r?.losses ?? 0 },
                      {
                        key: "winRate",
                        value: r?.games_played
                          ? Math.round(((r.wins ?? 0) / r.games_played) * 100)
                          : 0,
                      },
                      { key: "best", value: r?.peak_rating ?? 1000 },
                    ].map((s) => (
                      <div key={s.key}>
                        <span className="label">{t(`profile.${s.key}`)}</span>
                        <p>{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tab === "medals" && (
          <div className="medal-grid">
            {medals.all.map((m) => {
              const locked = !medals.own.some((o) => o.medal_id === m.id);
              return (
                <div className="card medal-card" key={m.id}>
                  <Medal rarity={m.rarity ?? "bronze"} locked={locked} />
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
    <main className="app-main">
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
