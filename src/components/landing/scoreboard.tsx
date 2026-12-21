import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { GameId } from "./pixel-icons";

/*
 * Placar de ginásio com dígitos de 7 segmentos. Os segmentos apagados ficam visíveis
 * bem fracos, como num placar de verdade. Dados claramente fictícios (Escola A × Escola B).
 * Fica "vivo": relógio descendo e pontos entrando de tempos em tempos.
 * Com prefers-reduced-motion, fica parado em 3 × 2.
 */

const SEGMENTS: Record<string, string> = {
  a: "M7 1h26l-4 6H11z",
  b: "M34 3v30l-3 2-3-3V9z",
  c: "M34 37v30l-6-6V38l3-3z",
  d: "M7 69h26l-4-6H11z",
  e: "M6 37l3-2 3 3v23l-6 6z",
  f: "M6 3l6 6v23l-3 3-3-2z",
  g: "M10 32h20l3 3-3 3H10l-3-3z",
};
const DIGITS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgedc",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
  " ": "",
};

export function SegmentDigit({ char, className = "" }: { char: string; className?: string }) {
  const on = DIGITS[char] ?? "";
  return (
    <svg className={`cw-seg ${className}`} viewBox="0 0 40 70" aria-hidden="true">
      <g transform="skewX(-6) translate(4 0)">
        {Object.entries(SEGMENTS).map(([key, d]) => (
          <path key={key} d={d} className={on.includes(key) ? "on" : "off"} />
        ))}
      </g>
    </svg>
  );
}

type Step = { game: GameId; a: number; b: number; scored?: "a" | "b" };
const SCRIPT: Step[] = [
  { game: "xadrez", a: 3, b: 2 },
  { game: "xadrez", a: 3, b: 3, scored: "b" },
  { game: "xadrez", a: 4, b: 3, scored: "a" },
  { game: "damas", a: 1, b: 1 },
  { game: "damas", a: 2, b: 1, scored: "a" },
  { game: "batalha-naval", a: 0, b: 2 },
  { game: "batalha-naval", a: 1, b: 2, scored: "a" },
  { game: "truco-paulista", a: 9, b: 8 },
  { game: "truco-paulista", a: 9, b: 9, scored: "b" },
  { game: "domino", a: 5, b: 4 },
  { game: "domino", a: 6, b: 4, scored: "a" },
  { game: "truco-mineiro", a: 7, b: 7 },
  { game: "truco-mineiro", a: 7, b: 8, scored: "b" },
];
const STEP_MS = 2800;

export function Scoreboard() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [clock, setClock] = useState(5 * 60);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const scoreTimer = window.setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % SCRIPT.length;
        if (SCRIPT[next]!.game !== SCRIPT[i]!.game) setClock(5 * 60);
        return next;
      });
    }, STEP_MS);
    const clockTimer = window.setInterval(() => setClock((c) => (c > 0 ? c - 1 : 5 * 60)), 1000);
    return () => {
      window.clearInterval(scoreTimer);
      window.clearInterval(clockTimer);
    };
  }, []);
  const step = SCRIPT[index]!;
  const mm = String(Math.floor(clock / 60)).padStart(2, "0");
  const ss = String(clock % 60).padStart(2, "0");
  const pad = (n: number) => (n < 10 ? ` ${n}` : String(n));
  return (
    <figure
      className="cw-board"
      role="img"
      aria-label={t("site.board.aria", { game: t(`site.games.${step.game}`) })}
    >
      <div className="cw-board-bolts" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="cw-board-head" aria-hidden="true">
        <span>{t("site.board.home")}</span>
        <span key={step.game} className="cw-board-game">
          {t(`site.games.${step.game}`)}
        </span>
        <span>{t("site.board.away")}</span>
      </div>
      <div className="cw-board-body" aria-hidden="true">
        <div className="cw-board-team" data-scored={step.scored === "a" ? index : undefined}>
          <span className="cw-board-name" key={`a${index}`}>
            {t("site.board.schoolA")}
          </span>
          <span className="cw-board-score home" key={`sa${step.a}${step.game}`}>
            {[...pad(step.a)].map((c, i) => (
              <SegmentDigit key={i} char={c} />
            ))}
          </span>
        </div>
        <div className="cw-board-center">
          <span className="cw-board-clock">
            <SegmentDigit char={mm[0]!} />
            <SegmentDigit char={mm[1]!} />
            <i className="cw-board-colon" />
            <SegmentDigit char={ss[0]!} />
            <SegmentDigit char={ss[1]!} />
          </span>
          <span className="cw-board-x">×</span>
        </div>
        <div className="cw-board-team" data-scored={step.scored === "b" ? index : undefined}>
          <span className="cw-board-name" key={`b${index}`}>
            {t("site.board.schoolB")}
          </span>
          <span className="cw-board-score away" key={`sb${step.b}${step.game}`}>
            {[...pad(step.b)].map((c, i) => (
              <SegmentDigit key={i} char={c} />
            ))}
          </span>
        </div>
      </div>
      <figcaption className="cw-board-foot">
        <span className="cw-board-live" aria-hidden="true" />
        {t("site.board.caption")}
      </figcaption>
    </figure>
  );
}
