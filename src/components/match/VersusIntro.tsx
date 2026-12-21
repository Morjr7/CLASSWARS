import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "framer-motion";
import { FastForward } from "@phosphor-icons/react";
import type { PlayerInfo } from "./types";
import { shortName } from "./PlayerStrip";

const VS_MS = 1700;
const TICK_MS = 700;

/**
 * Entrada da partida: placar acendendo, os dois jogadores entrando de lados opostos,
 * "VS" batendo na tela e contagem 3-2-1-JÁ. Com movimento reduzido: só um quadro rápido.
 */
export function VersusIntro({
  me,
  opponent,
  gameName,
  modeLabel,
  countdown = true,
  onDone,
}: {
  me: PlayerInfo | null;
  opponent: PlayerInfo | null;
  gameName: string;
  modeLabel: string;
  countdown?: boolean;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const [step, setStep] = useState<"vs" | 3 | 2 | 1 | "go" | "out">("vs");
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    doneRef.current();
  };

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (reduced) {
      timers.push(setTimeout(finish, 700));
      return () => timers.forEach(clearTimeout);
    }
    let at = VS_MS;
    if (countdown) {
      for (const s of [3, 2, 1, "go"] as const) {
        timers.push(setTimeout(() => setStep(s), at));
        at += TICK_MS;
      }
    }
    timers.push(setTimeout(() => setStep("out"), at - (countdown ? 250 : 0)));
    timers.push(setTimeout(finish, at + 100));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, countdown]);

  const bulbs = useMemo(
    () => Array.from({ length: 18 * 12 }, (_, i) => ((i % 18) * 37 + Math.floor(i / 18) * 53) % 900),
    [],
  );

  const plate = (p: PlayerInfo | null) => {
    const name = p
      ? p.bot
        ? `${t("match.screen.computer")} · ${t(`match.levels.${p.botLevel ?? "medio"}`)}`
        : shortName(p.publicName)
      : "—";
    return (
      <div className="vs-plate">
        <span className="vs-name">{name}</span>
        {p?.schoolName && <span className="vs-school">{p.schoolName}</span>}
        <span className="vs-rating">{p?.rating ?? t("match.screen.noRating")}</span>
      </div>
    );
  };

  return (
    <div
      className={`vs-root ${reduced ? "" : "impact"}`}
      data-leaving={step === "out"}
      role="dialog"
      aria-modal="true"
      aria-label={`${gameName} · ${modeLabel}`}
    >
      {!reduced && (
        <div className="vs-bulbs" aria-hidden="true">
          {bulbs.map((d, i) => (
            <i key={i} style={{ ["--d" as string]: d }} />
          ))}
        </div>
      )}
      <div className="vs-side top">{plate(opponent)}</div>
      <div className="vs-mid">
        <span className="vs-word" aria-hidden="true">
          {t("match.screen.versus")}
        </span>
        <span className="vs-game">
          {gameName} · {modeLabel}
        </span>
      </div>
      <div className="vs-side bottom">{plate(me)}</div>
      {typeof step === "number" || step === "go" ? (
        <div className="vs-count" aria-live="assertive">
          <span key={String(step)} className={step === "go" ? "go" : ""}>
            {step === "go" ? t("match.screen.countdownGo") : step}
          </span>
        </div>
      ) : null}
      <button type="button" className="btn vs-skip cw-press" onClick={finish}>
        {t("match.screen.skip")}
        <FastForward size={16} weight="bold" />
      </button>
    </div>
  );
}
