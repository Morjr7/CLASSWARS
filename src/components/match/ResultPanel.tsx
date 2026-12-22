import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "framer-motion";
import {
  ArrowCounterClockwise,
  ArrowLeft,
  Trophy,
  Handshake,
  Flag,
  ShieldCheck,
} from "@phosphor-icons/react";
import type { GameResult, Seat } from "@/games/types";
import { sfx } from "@/lib/sfx";

export type Outcome = "win" | "loss" | "draw";

export function outcomeFor(result: GameResult, seat: Seat): Outcome {
  if (result.winner === null) return "draw";
  return result.winner === seat ? "win" : "loss";
}

/** Confete de pixels monocromático (branco/cinza + limão). Nada de arco-íris. */
export function PixelConfetti({ run }: { run: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!run || reduced) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext?.("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const style = getComputedStyle(document.documentElement);
    const colors = [
      style.getPropertyValue("--text").trim() || "#fff",
      style.getPropertyValue("--text-2").trim() || "#a6a6a6",
      style.getPropertyValue("--lime").trim() || "#c8f135",
    ];
    const parts = Array.from({ length: 140 }, (_, i) => {
      const fromLeft = i % 2 === 0;
      return {
        x: fromLeft ? -10 : w + 10,
        y: h * (0.55 + Math.random() * 0.3),
        vx: (fromLeft ? 1 : -1) * (4 + Math.random() * 7),
        vy: -(9 + Math.random() * 9),
        s: [4, 6, 8][i % 3] as number,
        c: colors[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0] as string,
        flip: Math.random() * Math.PI,
      };
    });
    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.vy += 0.32;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.flip += 0.18;
        const sx = Math.max(1, Math.abs(Math.cos(p.flip)) * p.s);
        // pixels "encaixados" em grade de 2 px: cara de placar
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, sx, p.s);
      }
      if (frame < 200) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, reduced]);
  return <canvas ref={ref} className="rs-confetti" aria-hidden="true" />;
}

function CountUp({ value, signed = true }: { value: number; signed?: boolean }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {
      setN(value);
      return;
    }
    let raf = 0;
    let start: number | undefined;
    const delay = 900;
    const tick = (time: number) => {
      start ??= time;
      const p = Math.min(1, Math.max(0, (time - start - delay) / 700));
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);
  return <>{signed && n > 0 ? `+${n}` : n}</>;
}

export function ResultPanel({
  result,
  seat,
  ratingDelta,
  rated,
  schoolName,
  onRematch,
  onBack,
  backLabel,
  verifyHref,
}: {
  result: GameResult;
  seat: Seat;
  ratingDelta: number | null;
  rated: boolean;
  schoolName: string | null;
  onRematch?: (() => void) | undefined;
  onBack: () => void;
  backLabel?: string | undefined;
  verifyHref?: string | null | undefined;
}) {
  const { t } = useTranslation();
  const outcome = outcomeFor(result, seat);
  const word = t(`match.result.${outcome}`);
  const line =
    outcome === "win"
      ? rated && schoolName
        ? t("match.result.winLine", { school: schoolName })
        : t("match.result.winLineNoSchool")
      : outcome === "loss"
        ? t("match.result.lossLine")
        : t("match.result.drawLine");
  const reason = t(`match.reasons.${result.reason}`, {
    defaultValue: t("match.reasons.unknown"),
  });
  const myScore = result.score ? result.score[seat] : null;
  const theirScore = result.score ? result.score[(1 - seat) as Seat] : null;
  const StampIcon = outcome === "win" ? Trophy : outcome === "draw" ? Handshake : Flag;
  const rematchRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    sfx.play(outcome === "win" ? "win" : outcome === "loss" ? "lose" : "draw");
    if (outcome === "win") sfx.buzz([30, 60, 30]);
  }, [outcome]);
  useEffect(() => {
    const id = setTimeout(() => rematchRef.current?.focus(), 1200);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="rs-overlay" role="dialog" aria-modal="true" aria-labelledby="rs-title">
      <PixelConfetti run={outcome === "win"} />
      <div className="rs-card" data-outcome={outcome}>
        <span className="rs-stamp" aria-hidden="true">
          <StampIcon
            size={64}
            weight="fill"
            color={outcome === "win" ? "var(--gold)" : "var(--text-3)"}
          />
        </span>
        <p className="label">{reason}</p>
        <h2 id="rs-title" className="rs-word" aria-label={word}>
          {Array.from(word).map((ch, i) => (
            <span key={i} style={{ ["--i" as string]: i }} aria-hidden="true">
              {ch}
            </span>
          ))}
        </h2>
        <p className="rs-line">{line}</p>
        <div className="rs-table">
          <p className="rs-rewards help">{t(rated ? "design.earnedPending" : "design.trainingPoints")}</p>
          {myScore !== null && theirScore !== null && (
            <div className="rs-row" style={{ ["--i" as string]: 0 }}>
              <span className="label">{t("match.result.score")}</span>
              <span className="mono">
                <CountUp value={myScore} signed={false} /> × <CountUp value={theirScore} signed={false} />
              </span>
            </div>
          )}
          <div className="rs-row" style={{ ["--i" as string]: 1 }}>
            <span className="label">{t("match.result.rating")}</span>
            {!rated ? (
              <span className="muted">{t("match.result.training")}</span>
            ) : ratingDelta === null ? (
              <span className="muted">{t("match.result.calculating")}</span>
            ) : (
              <span className={`rs-delta ${ratingDelta >= 0 ? "up" : "down"}`}>
                <CountUp value={ratingDelta} />
              </span>
            )}
          </div>
        </div>
        {verifyHref && (
          <a className="rs-verify" href={verifyHref} target="_blank" rel="noopener">
            <ShieldCheck size={14} weight="bold" />
            {t("match.fairness.verify")}
          </a>
        )}
        <div className="rs-actions">
          <button type="button" className="btn cw-press" onClick={onBack}>
            <ArrowLeft size={16} weight="bold" />
            {backLabel ?? t("match.result.back")}
          </button>
          {onRematch && (
            <button
              ref={rematchRef}
              type="button"
              className="btn primary cw-press cw-cta"
              onClick={onRematch}
            >
              {t("match.result.rematch")}
              <ArrowCounterClockwise size={16} weight="bold" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
