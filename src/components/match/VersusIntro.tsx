import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "framer-motion";
import { FastForward } from "@phosphor-icons/react";
import { sfx } from "@/lib/sfx";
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
  hideLevel = false,
}: {
  hideLevel?: boolean | undefined;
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
    if (step === "vs") sfx.play("match-found");
    else if (step === "go") {
      sfx.play("check");
      sfx.buzz(40);
    } else if (typeof step === "number") sfx.play("tick");
  }, [step]);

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

  const grid = useMemo(() => {
    const w = typeof window === "undefined" ? 360 : window.innerWidth;
    const h = typeof window === "undefined" ? 760 : window.innerHeight;
    const cols = w >= 760 ? 34 : 18;
    const rows = Math.ceil(h / (w / cols)) + 1;
    const d = Array.from(
      { length: cols * rows },
      (_, i) => ((i % cols) * 37 + Math.floor(i / cols) * 53) % 900,
    );
    return { cols, d };
  }, []);

  const plate = (p: PlayerInfo | null) => {
    const name = p
      ? p.bot
        ? hideLevel
          ? t("match.screen.computer")
          : `${t("match.screen.computer")} · ${t(`match.levels.${p.botLevel ?? "medio"}`)}`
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
        <div className="vs-bulbs" aria-hidden="true" style={{ ["--cols" as string]: grid.cols }}>
          {grid.d.map((d, i) => (
            <i key={i} style={{ ["--d" as string]: d }} />
          ))}
        </div>
      )}
      <div className="vs-side top">{plate(opponent)}</div>
      <div className="vs-mid">
        <span className="vs-word" aria-hidden="true">
          {t("match.screen.versus")}
          {!reduced && (
            <span className="vs-shards">
              {Array.from({ length: 18 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    ["--a" as string]: `${i * 20}deg`,
                    ["--dist" as string]: `${90 + ((i * 37) % 70)}px`,
                  }}
                />
              ))}
            </span>
          )}
        </span>
        {!reduced && <span className="vs-flash" aria-hidden="true" />}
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
