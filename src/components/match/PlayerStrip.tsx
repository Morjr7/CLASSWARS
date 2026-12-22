import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sfx";
import { useTranslation } from "react-i18next";
import { StaffBadge, Avatar } from "@/components/brand/brand";
import { clockAlert, formatClock, type ClockConfig } from "@/games/clock";
import type { Seat } from "@/games/types";
import type { ClockReading, PlayerInfo } from "./types";

/** "Lucas Martins Oliveira" → "Lucas M. Oliveira" (o nome público já vem assim do banco; isto é só garantia). */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return parts.join(" ");
  const first = parts[0] as string;
  const last = parts[parts.length - 1] as string;
  const middle = parts
    .slice(1, -1)
    .map((p) => (p.endsWith(".") ? p : `${p.charAt(0).toUpperCase()}.`));
  return [first, ...middle, last].join(" ");
}

/** Re-renderiza a cada `ms` enquanto `active`. */
export function useTicker(active: boolean, ms = 100): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) {
      setNow(Date.now());
      return;
    }
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}

export function MatchClock({
  seat,
  readClock,
  config,
  name,
  me = false,
}: {
  me?: boolean;
  seat: Seat;
  readClock: (now: number) => ClockReading;
  config: ClockConfig;
  name: string;
}) {
  const { t } = useTranslation();
  const probe = readClock(Date.now());
  const running = probe.running.includes(seat);
  const now = useTicker(running, 100);
  const reading = readClock(now);
  const ms = reading.ms[seat];
  const alert = ms === null ? "ok" : clockAlert(ms, config);
  const sec = ms === null ? -1 : Math.ceil(ms / 1000);
  const lastSec = useRef(sec);
  useEffect(() => {
    if (me && running && alert === "critical" && sec !== lastSec.current && sec > 0)
      sfx.play("tick");
    lastSec.current = sec;
  }, [me, running, alert, sec]);
  if (ms === null) return <span className="ms-clock ms-clock-none" />;
  const text = formatClock(ms, config.kind === "fischer" && running);
  return (
    <span
      className="ms-clock"
      data-running={running}
      data-alert={alert}
      role="timer"
      aria-label={t("match.screen.clock", { name, time: formatClock(ms) })}
      aria-live={alert === "critical" && running ? "polite" : "off"}
    >
      {text}
    </span>
  );
}

/** Rosto do computador: robô em pixels, sem emoji. */
export function BotFace({ size = 40 }: { size?: number }) {
  return (
    <span className="ms-bot-avatar" style={{ width: size, height: size }}>
      <svg viewBox="0 0 16 16" width={size * 0.66} height={size * 0.66} aria-hidden="true">
        <path
          fill="currentColor"
          d="M7 1h2v2H7zM3 3h10v1H3zM2 4h1v8H2zM13 4h1v8h-1zM3 12h10v1H3zM5 6h2v2H5zM9 6h2v2H9zM5 10h6v1H5zM0 7h2v2H0zM14 7h2v2h-2zM5 13h2v2H5zM9 13h2v2H9z"
        />
        <path fill="var(--lime)" d="M5 6h2v2H5zM9 6h2v2H9z" />
      </svg>
    </span>
  );
}

export function PlayerStrip({
  player,
  seat,
  me,
  active,
  thinking,
  readClock,
  config,
  hideLevel = false,
}: {
  hideLevel?: boolean | undefined;
  player: PlayerInfo | null;
  seat: Seat;
  me: boolean;
  active: boolean;
  thinking: boolean;
  readClock: (now: number) => ClockReading;
  config: ClockConfig;
}) {
  const { t } = useTranslation();
  const name = player
    ? player.bot
      ? hideLevel
        ? t("match.screen.computer")
        : `${t("match.screen.computer")} · ${t(`match.levels.${player.botLevel ?? "medio"}`)}`
      : shortName(player.publicName)
    : t("match.screen.loading");
  return (
    <div className="ms-strip" data-active={active} data-me={me}>
      {player?.bot ? (
        <BotFace />
      ) : (
        <Avatar
          id={player?.avatarId ?? "avatar-01"}
          name={name}
          size={40}
          schoolId={player?.schoolId ?? null}
          schoolName={player?.schoolName ?? null}
        />
      )}
      <div className="ms-who">
        <span className="ms-name">
          {name}
        </span>
        <span className="ms-sub">
          {thinking ? (
            <span className="ms-thinking">
              {t("match.screen.thinking")}
              <span className="loading-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </span>
          ) : (
            <>
              {me && <span className="lime">{t("match.screen.you")}</span>}
              {player?.schoolName &&
                ((player as { schoolNetwork?: string | null }).schoolNetwork === "equipe" ||
                /^administrador$/i.test(player.schoolName.trim()) ? (
                  <StaffBadge size={16} />
                ) : (
                  <span>{player.schoolName}</span>
                ))}
              <span className="mono">
                {player?.rating != null ? player.rating : t("match.screen.noRating")}
              </span>
            </>
          )}
        </span>
      </div>
      <MatchClock seat={seat} readClock={readClock} config={config} name={name} me={me} />
    </div>
  );
}
