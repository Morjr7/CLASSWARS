// Mesa do truco 1×1 (serve para paulista e mineiro). Mesa preta fosca com linhas finas, mobile-first.
import { TrucoShuffle } from "./Shuffle";
import { HandSlam, RanStamp, WinSparks, ZapCrack } from "./Effects";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
  Check,
  EyeSlash,
  HandFist,
  PersonSimpleRun,
  Trophy,
  ArrowFatLinesUp,
  Cards,
  Robot,
} from "@phosphor-icons/react";
import type { BoardProps, Seat } from "../types";
import { isRedSuit, manilhaName, rankOf, suitOf, type Card, type ManilhaRule } from "./cards";
import type { TrucoMove, TrucoView, ViewHandEnd, ViewPlay, ViewRound } from "./core";
import { CardBack, PlayingCard, SuitShape } from "./CardArt";
import { trucoPhraseKey, type TrucoPhrase } from "./phrases";
import {
  ChatButton,
  LastHandScreen,
  MyBubble,
  SceneArt,
  TableBadges,
  ThinkingDots,
  useTableContext,
  type ChatPick,
} from "./TrucoExtras";

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

function vibrate(ms: number | number[]) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  // só depois de um toque do usuário (o navegador bloqueia antes disso)
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
    .userActivation;
  if (ua && !ua.hasBeenActive) return;
  {
    try {
      navigator.vibrate(ms);
    } catch {
      /* sem vibração */
    }
  }
}

function useCardLabel() {
  const { t } = useTranslation();
  return (c: Card) =>
    t("truco.card.label", {
      rank: t(`truco.card.rank.${rankOf(c)}`),
      suit: t(`truco.card.suit.${suitOf(c)}`),
    });
}

/** Tentos em palitinhos: grupos de 5 (4 em pé + 1 cortando). */
function Tally({ n, max = 12, lime }: { n: number; max?: number; lime?: boolean }) {
  const sticks = [];
  for (let i = 0; i < max; i++) {
    const group = Math.floor(i / 5);
    const pos = i % 5;
    const gx = group * 22;
    const on = i < n;
    const color = on ? (lime ? "var(--lime)" : "var(--text)") : "var(--border-strong)";
    if (pos < 4)
      sticks.push(
        <line
          key={i}
          x1={gx + 2 + pos * 4.5}
          y1="2"
          x2={gx + 2 + pos * 4.5}
          y2="16"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />,
      );
    else
      sticks.push(
        <line
          key={i}
          x1={gx}
          y1="14"
          x2={gx + 18}
          y2="4"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />,
      );
  }
  return (
    <svg
      viewBox="0 0 64 18"
      className="h-[14px] w-[50px] sm:h-[18px] sm:w-[64px]"
      aria-hidden="true"
    >
      {sticks}
    </svg>
  );
}

function RoundPips({ rounds, seat }: { rounds: ViewRound[]; seat: Seat }) {
  return (
    <div className="flex gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => {
        const w = rounds[i]?.winner ?? null;
        const cls =
          w === seat
            ? "bg-[var(--lime)] border-[var(--lime)]"
            : w === "tie"
              ? "bg-muted border-[var(--text-2)]"
              : w === null
                ? "border-[var(--border-strong)]"
                : "bg-[var(--text)] border-[var(--text)]";
        return <span key={i} className={`size-2.5 rounded-[2px] border ${cls}`} />;
      })}
    </div>
  );
}

function ScoreBar({ view, seat, rounds }: { view: TrucoView; seat: Seat; rounds: ViewRound[] }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const me = view.score[seat];
  const op = view.score[other(seat)];
  const levelName = view.level > 0 ? t(`truco.callShort.${view.level}`) : null;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 border-b border-[var(--border)] px-3 py-2">
      <div className="flex flex-col items-start">
        <span className="text-[10px] font-bold tracking-[0.18em] text-[color:var(--text-2)]">
          {t("truco.youShort")}
        </span>
        <div className="flex items-center gap-1.5">
          <motion.span
            key={`me${me}`}
            initial={reduce ? false : { scale: 1.6, color: "#c8f135" }}
            animate={{ scale: 1, color: "var(--text)" }}
            transition={{ duration: 0.4 }}
            className="font-mono text-[26px] font-bold tabular-nums leading-none sm:text-3xl"
          >
            {String(me).padStart(2, "0")}
          </motion.span>
          <Tally n={me} max={view.target} lime />
        </div>
      </div>
      <div className="relative flex flex-col items-center gap-1">
        <motion.div
          key={`stake${view.stake}-${view.level}`}
          initial={reduce ? false : { scale: 1.5, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 14 }}
          className={`whitespace-nowrap rounded-[var(--r-sm)] px-2 py-0.5 text-center font-mono text-[11px] font-bold ${
            view.level > 0 || view.special === "last"
              ? "bg-[var(--lime)] text-[color:var(--on-lime)]"
              : "border border-[var(--border-strong)] text-[color:var(--text)]"
          }`}
        >
          {t("truco.stake")} {view.stake}
          {levelName ? ` · ${levelName}` : ""}
        </motion.div>
        {view.level > 0 && !reduce && (
          <motion.span
            key={`up${view.stake}-${view.level}`}
            aria-hidden="true"
            className="pointer-events-none absolute font-mono text-lg font-black text-[color:var(--lime)]"
            initial={{ y: 0, opacity: 1, scale: 0.6 }}
            animate={{ y: -26, opacity: 0, scale: 1.2 }}
            transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          >
            +{view.stake}
          </motion.span>
        )}
        <RoundPips rounds={rounds} seat={seat} />
      </div>
      <div className="flex flex-col items-end">
        <span className="text-[10px] font-bold tracking-[0.18em] text-[color:var(--text-2)]">
          {t("truco.oppShort")}
        </span>
        <div className="flex items-center gap-1.5">
          <Tally n={op} max={view.target} />
          <motion.span
            key={`op${op}`}
            initial={reduce ? false : { scale: 1.6 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4 }}
            className="font-mono text-[26px] font-bold tabular-nums leading-none sm:text-3xl"
          >
            {String(op).padStart(2, "0")}
          </motion.span>
        </div>
      </div>
    </div>
  );
}

/** Carta jogada na mesa, com arco saindo da mão (ou de cima, se for do adversário). */
function TableCard({
  play,
  mine,
  col,
  state,
  label,
  animKey,
}: {
  play: ViewPlay;
  mine: boolean;
  col: number;
  state: "won" | "lost" | "tie" | null;
  label: string;
  animKey: string;
}) {
  const reduce = useReducedMotion();
  const { t } = useTranslation();
  let h = 0;
  for (const ch of animKey) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const tilt = (h % 13) - 6; // ±6°
  const from = mine ? 1 : -1;
  const dx = (1 - col) * 60;
  const flip = !mine && !!play.card && !play.covered && !reduce;
  return (
    <motion.div
      key={animKey}
      style={{ transformStyle: "preserve-3d" }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: from * 170, x: dx, rotate: from * -10, scale: 1.1 }}
      animate={
        reduce
          ? { opacity: 1 }
          : {
              opacity: [0, 1, 1, 1],
              y: [from * 170, from * 20, 0, 0],
              x: [dx, dx * 0.15, 0, 0],
              rotate: [from * -10, tilt, tilt, tilt],
              rotateY: flip ? [180, 90, 0, 0] : 0,
              scale: [1.1, 1.06, 1.08, 1],
            }
      }
      transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1], times: [0, 0.5, 0.75, 1] }}
      className={`relative w-full ${state === "lost" ? "grayscale" : ""}`}
    >
      <motion.div
        animate={
          reduce
            ? { opacity: state === "lost" ? 0.45 : 1 }
            : state === "won"
              ? { scale: [1, 1.1, 1.04], y: from * -4, opacity: 1 }
              : state === "lost"
                ? { scale: 0.9, y: from * 8, opacity: 0.45 }
                : { scale: 1, y: 0, opacity: 1 }
        }
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative"
      >
        <div
          className={`relative rounded-[7px] transition-shadow ${
            state === "won"
              ? "shadow-[0_0_0_2px_var(--lime)]"
              : state === "tie"
                ? "shadow-[0_0_0_2px_var(--text-2)]"
                : ""
          }`}
        >
          {play.card && !play.covered ? (
            <PlayingCard card={play.card} className="block h-auto w-full" label={label} />
          ) : play.card && play.covered ? (
            <div
              className="relative"
              role="img"
              aria-label={`${t("truco.card.covered")}: ${label}`}
            >
              <CardBack className="block h-auto w-full" />
              <div className="absolute inset-[18%] overflow-hidden rounded-[4px] opacity-60">
                <PlayingCard card={play.card} className="block h-auto w-full" />
              </div>
              <EyeSlash
                className="absolute right-1 top-1 text-[color:var(--lime)]"
                size={14}
                weight="bold"
              />
            </div>
          ) : (
            <div role="img" aria-label={t("truco.card.covered")}>
              <CardBack className="block h-auto w-full" />
            </div>
          )}
          {state === "won" && <WinSparks seed={h} />}
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Faixa branca chapada (sem gradiente) que atravessa a carta uma vez, quando ela é revelada. */
function Shine({ delay }: { delay: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
    >
      <motion.span
        className="absolute -inset-y-4 left-0 w-[28%] -skew-x-[20deg] bg-white/70"
        initial={{ x: "-160%" }}
        animate={{ x: ["-160%", "520%"] }}
        transition={{ delay, duration: 0.55, ease: "easeInOut" }}
      />
    </span>
  );
}

function ViraColumn({
  view,
  vira,
  rule,
  handKey,
  dealt,
}: {
  view: TrucoView;
  vira: Card | null;
  rule: ManilhaRule;
  handKey: string;
  dealt: boolean;
}) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const label = useCardLabel();
  if (view.fixedManilhas) {
    return (
      <div className="flex w-[52px] shrink-0 flex-col gap-1 sm:w-[72px]">
        <span className="text-[8px] font-bold tracking-[0.12em] text-[color:var(--text-2)]">
          {t("truco.manilhas").toUpperCase()}
        </span>
        {view.fixedManilhas.map((c, i) => {
          const name = manilhaName(c, rule, null);
          const s = suitOf(c);
          return (
            <div
              key={c}
              className={`relative flex flex-col items-center overflow-hidden rounded-[4px] border px-0.5 py-0.5 ${i === 0 ? "border-[var(--lime)]" : "border-[var(--border-strong)]"}`}
              title={label(c)}
              aria-label={`${name ? t(`truco.manilhaName.${name}`) : ""}: ${label(c)}`}
              role="img"
            >
              {dealt && <Shine key={`${handKey}-${c}`} delay={0.1 + i * 0.12} />}
              <span className="flex items-center gap-0.5 font-mono text-[13px] font-bold leading-none">
                {rankOf(c)}
                <svg viewBox="0 0 100 100" width={11} height={11} aria-hidden="true">
                  <SuitShape suit={s} fill={isRedSuit(s) ? "#e0453c" : "#ffffff"} />
                </svg>
              </span>
              <span className="w-full truncate text-center text-[8px] font-semibold uppercase leading-tight text-[color:var(--text-2)]">
                {name ? t(`truco.manilhaName.${name}`) : ""}
              </span>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div className="flex w-[52px] shrink-0 flex-col items-center gap-1 sm:w-[72px]">
      <span className="text-[9px] font-bold tracking-[0.16em] text-[color:var(--text-2)]">
        {t("truco.vira").toUpperCase()}
      </span>
      {vira && (
        <div className="relative w-full [perspective:600px]">
          <motion.div
            key={handKey}
            initial={reduce ? false : { rotateY: 180 }}
            animate={{ rotateY: dealt || reduce ? 0 : 180 }}
            transition={{ duration: 0.4, ease: [0.3, 1.4, 0.5, 1] }}
            style={{ transformStyle: "preserve-3d" }}
            className="relative w-full"
          >
            <div
              className="relative overflow-hidden rounded-[7px]"
              style={{ backfaceVisibility: "hidden" }}
            >
              <PlayingCard
                card={vira}
                className="block h-auto w-full"
                label={`${t("truco.vira")}: ${label(vira)}`}
              />
              {dealt && <Shine key={handKey} delay={0.35} />}
            </div>
            <div
              className="absolute inset-0"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <CardBack className="block h-auto w-full" />
            </div>
          </motion.div>
        </div>
      )}
      {view.manilhaRank && (dealt || reduce) && (
        <motion.span
          key={`m${handKey}`}
          initial={reduce ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: [0.6, 1.18, 1], opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.4, duration: 0.3, ease: [0.3, 1.5, 0.5, 1] }}
          className="relative flex w-full flex-col items-center overflow-hidden rounded-[4px] bg-[var(--lime)] px-1 py-0.5 text-center leading-none text-[color:var(--on-lime)]"
        >
          <span className="text-[8px] font-bold uppercase tracking-[0.1em]">
            {t("truco.manilha")}
          </span>
          <span className="font-mono text-base font-bold">{view.manilhaRank}</span>
          <Shine key={`s${handKey}`} delay={0.6} />
        </motion.span>
      )}
    </div>
  );
}

/** "TRUCO!": balão de quadrinho preto, letras brancas gigantes, saindo de quem pediu. */
function Shout({ text, fromOpp, level }: { text: string; fromOpp: boolean; level: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`pointer-events-none absolute inset-0 z-30 flex justify-center ${fromOpp ? "items-start pt-6" : "items-end pb-6"}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.16 } }}
      role="alert"
    >
      <div className="absolute inset-0 bg-black/45" />
      <HandSlam level={level} flip={fromOpp} />
      <motion.div
        style={{ transformOrigin: fromOpp ? "30% 0%" : "70% 100%" }}
        initial={reduce ? { opacity: 0 } : { scale: 0.2, rotate: 0, opacity: 0 }}
        animate={
          reduce
            ? { opacity: 1 }
            : (() => {
                const a = level * 1.5;
                return {
                  scale: [0.2, 1.15 + level * 0.04, 1, 1, 1],
                  rotate: [0, -6, -6 - a, -6 + a, -6],
                  opacity: 1,
                };
              })()
        }
        transition={{ duration: 0.42 + 0.06 * level, delay: reduce ? 0 : 0.18, ease: "easeOut" }}
        className="relative rounded-[18px] border-[3px] border-white bg-black px-5 py-1.5 shadow-[6px_6px_0_var(--lime)]"
      >
        <span
          aria-hidden="true"
          className={`absolute left-[28%] size-5 rotate-45 border-white bg-black ${fromOpp ? "-top-[12px] border-l-[3px] border-t-[3px]" : "-bottom-[12px] left-[64%] border-b-[3px] border-r-[3px]"}`}
        />
        <span
          className="block font-black uppercase italic leading-none text-white"
          style={{
            color: "#fff",
            fontSize: "clamp(48px, 14vw, 96px)",
            fontStretch: "75%",
            fontVariationSettings: '"wdth" 75',
            letterSpacing: "-0.03em",
          }}
        >
          {text}
        </span>
      </motion.div>
    </motion.div>
  );
}

function Stamp({ children, tone }: { children: ReactNode; tone: "lime" | "white" | "outline" }) {
  const reduce = useReducedMotion();
  const cls =
    tone === "lime"
      ? "bg-[var(--lime)] text-[color:var(--on-lime)] border-black"
      : tone === "white"
        ? "bg-[var(--text)] text-[color:var(--bg)] border-black"
        : "bg-[var(--bg)] text-[color:var(--text)] border-[var(--text)]";
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { scale: 2.2, rotate: -10, opacity: 0 }}
      animate={reduce ? { opacity: 1 } : { scale: 1, rotate: -3, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 420, damping: 16 }}
      className={`border-[3px] px-4 py-2 text-center shadow-[5px_5px_0_#000] ${cls}`}
    >
      {children}
    </motion.div>
  );
}

type ButtonTone = "lime" | "white" | "outline" | "ink";

function BigButton({
  tone,
  icon,
  children,
  onClick,
  disabled,
  hint,
  pulse,
  compact,
}: {
  compact?: boolean;
  tone: ButtonTone;
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
  pulse?: boolean;
}) {
  const reduce = useReducedMotion();
  const [burst, setBurst] = useState(0);
  const cls =
    tone === "lime"
      ? "bg-[var(--lime)] text-[color:var(--on-lime)] border-black"
      : tone === "white"
        ? "bg-[var(--text)] text-[color:var(--bg)] border-black"
        : tone === "ink"
          ? "bg-[#0a0a0a] border-[var(--lime)]"
          : "bg-transparent text-[color:var(--text)] border-[var(--text)]";
  return (
    <motion.button
      type="button"
      disabled={disabled ?? false}
      {...(hint ? { "aria-label": hint, title: hint } : {})}
      onClick={() => {
        setBurst((b) => b + 1);
        vibrate(tone === "lime" ? [30, 40, 60] : 25);
        onClick();
      }}
      {...(reduce || disabled
        ? {}
        : { whileHover: { y: -2 }, whileTap: { scale: 0.9, y: 4, boxShadow: "0 0 0 #000" } })}
      className={`relative flex min-h-14 min-w-0 flex-1 items-center justify-center overflow-visible rounded-[var(--r-md)] border-[3px] ${compact ? "px-1" : "gap-2 px-3"} font-black uppercase shadow-[0_5px_0_#000] disabled:shadow-none ${cls}`}
      style={{
        fontStretch: "75%",
        fontVariationSettings: '"wdth" 75',
        fontSize: compact ? 17 : 22,
        letterSpacing: "-0.01em",
        // o CSS global "button { color: inherit }" vence utilitários do Tailwind; por isso a cor vai inline
        color:
          tone === "outline"
            ? "var(--text)"
            : tone === "lime"
              ? "var(--on-lime)"
              : tone === "ink"
                ? "var(--lime)"
                : "var(--bg)",
      }}
    >
      {pulse && !reduce && !disabled ? (
        <motion.span
          key="pulse"
          className={`flex min-w-0 items-center ${compact ? "flex-col gap-0.5" : "gap-2"}`}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
        >
          {icon}
          <span className="truncate leading-none">{children}</span>
        </motion.span>
      ) : (
        <span
          key="still"
          className={`flex min-w-0 items-center ${compact ? "flex-col gap-0.5" : "gap-2"}`}
        >
          {icon}
          <span className="truncate leading-none">{children}</span>
        </span>
      )}
      {pulse && !reduce && !disabled && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[3px] rounded-[var(--r-md)] border-[3px] border-[var(--lime)]"
          animate={{ opacity: [0.8, 0], scale: [1, 1.12] }}
          transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 1.1, ease: "easeOut" }}
        />
      )}
      <AnimatePresence>
        {burst > 0 && !reduce && (
          <motion.span
            key={burst}
            className="pointer-events-none absolute inset-0 rounded-[var(--r-md)] border-[3px] border-[var(--lime)]"
            initial={{ opacity: 0.9, scale: 1 }}
            animate={{ opacity: 0, scale: 1.35 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          />
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export function TrucoBoard({ view, seat, canAct, onMove }: BoardProps<TrucoView, TrucoMove>) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const label = useCardLabel();
  const opp = other(seat);
  const rule: ManilhaRule = view.fixedManilhas
    ? { kind: "fixed", cards: view.fixedManilhas }
    : { kind: "vira" };
  const active = canAct && view.turn === seat && !view.result;
  const [cover, setCover] = useState(false);
  // Presentation only: the engine's hand remains untouched until each flying back lands.
  const [arrivals, setArrivals] = useState<{ hand: number; slots: number[] }>({
    hand: view.handNo,
    slots: [],
  });
  const arrive = useCallback(
    (slot: number) => {
      setArrivals((old) =>
        old.hand === view.handNo && old.slots.includes(slot)
          ? old
          : { hand: view.handNo, slots: old.hand === view.handNo ? [...old.slots, slot] : [slot] },
      );
    },
    [view.handNo],
  );
  const finishDeal = useCallback(
    () => setArrivals({ hand: view.handNo, slots: [0, 1, 2] }),
    [view.handNo],
  );

  // Fim de mão: mostra a mão que acabou por um instante antes de dar as novas cartas.
  const [ended, setEnded] = useState<ViewHandEnd | null>(null);
  const endTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenEnd = useRef<number | null>(view.lastHand?.handNo ?? null);
  useEffect(() => {
    const n = view.lastHand?.handNo ?? null;
    if (n === seenEnd.current) return;
    seenEnd.current = n;
    if (!view.lastHand) return;
    setEnded(view.lastHand);
    if (view.lastHand.winner === seat) vibrate([40, 60, 40]);
    if (endTimer.current) clearTimeout(endTimer.current);
    endTimer.current = setTimeout(() => setEnded(null), reduce ? 1400 : 2100);
  }, [view.lastHand, seat, reduce]);
  useEffect(
    () => () => {
      if (endTimer.current) clearTimeout(endTimer.current);
      if (acceptTimer.current) clearTimeout(acceptTimer.current);
    },
    [],
  );

  // Grito de TRUCO / SEIS / NOVE / DOZE
  const [shout, setShout] = useState<{ level: number; by: Seat; k: string } | null>(null);
  const shoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendKey = view.pending ? `${view.handNo}-${view.pending.level}-${view.pending.by}` : null;
  useEffect(() => {
    if (!pendKey || !view.pending) return;
    setShout({ level: view.pending.level, by: view.pending.by, k: pendKey });
    if (view.pending.by !== seat) vibrate([80, 40, 80]);
    if (shoutTimer.current) clearTimeout(shoutTimer.current);
    shoutTimer.current = setTimeout(() => setShout(null), reduce ? 900 : 1250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendKey]);
  useEffect(
    () => () => {
      if (shoutTimer.current) clearTimeout(shoutTimer.current);
    },
    [],
  );

  // "Aceitou!" quando o valor sobe sem pedido pendente
  const [accepted, setAccepted] = useState<string | null>(null);
  const prevLevel = useRef(view.level);
  const acceptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (view.level > prevLevel.current && !view.pending) {
      setAccepted(`${view.handNo}-${view.level}`);
      if (acceptTimer.current) clearTimeout(acceptTimer.current);
      acceptTimer.current = setTimeout(() => setAccepted(null), 600);
    }
    prevLevel.current = view.level;
  }, [view.level, view.pending, view.handNo]);

  useEffect(() => setCover(false), [view.handNo, view.rounds.length]);

  // Letreiro "MÃO DE ONZE!" / "MÃO DE FERRO!" quando a mão especial começa.
  const [specialBanner, setSpecialBanner] = useState<string | null>(null);
  useEffect(() => {
    if (!view.special || view.result) return;
    const k = `${view.handNo}-${view.special}`;
    const on = setTimeout(() => setSpecialBanner(k), reduce ? 0 : 1500);
    const off = setTimeout(() => setSpecialBanner(null), reduce ? 1200 : 2900);
    return () => {
      clearTimeout(on);
      clearTimeout(off);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.handNo, view.special]);

  // Balão de fala do robô: uma frase pronta por acontecimento, cada uma com seu quique.
  const [bubble, setBubble] = useState<{ k: string; p: TrucoPhrase } | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((k: string, pool: TrucoPhrase[]) => {
    const p = pool[(k.length * 31 + k.charCodeAt(k.length - 1)) % pool.length]!;
    setBubble({ k, p });
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble(null), 1900);
  }, []);
  useEffect(() => {
    if (pendKey && view.pending && view.pending.by !== seat)
      say(`c${pendKey}`, ["trucoMarreco", "vem", "medo", "peseis"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendKey]);
  useEffect(() => {
    if (accepted && view.turn !== seat) say(`a${accepted}`, ["correNao", "vem", "desce"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted]);
  useEffect(() => {
    if (ended && ended.winner !== null && ended.winner !== seat)
      say(`e${ended.handNo}`, ["deNovo", "desce", "boa"]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);
  useEffect(
    () => () => {
      if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    },
    [],
  );

  const ctx = useTableContext();

  // ZAP: quem joga o zap trinca a tela do oponente.
  const [zap, setZap] = useState<{ by: Seat; col: number; k: string } | null>(null);
  const zapSeen = useRef<string | null>(null);
  const zapTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const rs = ended ? ended.rounds : view.rounds;
    const vr = ended ? ended.vira : view.vira;
    rs.forEach((r, i) => {
      for (const who of [seat, other(seat)] as Seat[]) {
        const p = r.plays[who];
        if (!p?.card || p.covered) continue;
        if (manilhaName(p.card, rule, vr) !== "zap") continue;
        const k = `${ended ? ended.handNo : view.handNo}-${i}-${who}`;
        if (zapSeen.current === k) continue;
        zapSeen.current = k;
        setZap({ by: who, col: i, k });
        clearTimeout(zapTimer.current);
        zapTimer.current = setTimeout(() => setZap(null), 1600);
        if (who !== seat) vibrate([60, 40, 90]);
      }
    });
  }, [view.rounds, view.handNo, view.vira, rule, seat, ended]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(zapTimer.current), []);

  // CORREU!: selo antes do placar da mão.
  const [ranShow, setRanShow] = useState<number | null>(null);
  useEffect(() => {
    if (!ended || ended.ranBy === null) return;
    setRanShow(ended.handNo);
    const id = setTimeout(() => setRanShow(null), 1200);
    return () => clearTimeout(id);
  }, [ended]);
  const [myPick, setMyPick] = useState<{ k: number; p: ChatPick } | null>(null);
  useEffect(() => {
    if (!myPick) return;
    const off = setTimeout(() => setMyPick(null), 1900);
    const reply =
      myPick.k % 2 === 0
        ? setTimeout(() => say(`r${myPick.k}`, ["medo", "vem", "correNao", "boa"]), 1000)
        : null;
    return () => {
      clearTimeout(off);
      if (reply) clearTimeout(reply);
    };
  }, [myPick, say]);
  const showing = ended ?? null;
  const dealt =
    !!showing || (arrivals.hand === view.handNo && arrivals.slots.length === 3);
  const rounds = showing ? showing.rounds : view.rounds;
  const vira = showing ? showing.vira : view.vira;
  const handKey = `h${showing ? showing.handNo : view.handNo}`;
  const lastName = t(`truco.last.${view.lastHandAt}`);

  // Robô reage a cada rodada: pula quando ganha, treme quando perde.
  const lastRound = rounds[rounds.length - 1];
  const moodKey =
    lastRound && lastRound.winner !== null
      ? `${handKey}-${rounds.length}-${lastRound.winner === opp ? "w" : lastRound.winner === "tie" ? "t" : "l"}`
      : null;

  const legal = view.legal;
  const can = (m: TrucoMove) =>
    active &&
    !showing &&
    legal.some(
      (x) =>
        x.t === m.t &&
        (x.t !== "play" || (m.t === "play" && x.slot === m.slot && x.covered === m.covered)),
    );
  const coverAllowed = legal.some((m) => m.t === "play" && m.covered);
  const raiseLevel = view.pending ? view.pending.level + 1 : view.level + 1;
  const raiseCall = raiseLevel <= 4 ? t(`truco.call.${raiseLevel}`) : "";

  const send = (m: TrucoMove) => {
    if (!can(m)) return;
    onMove(m);
    if (m.t === "play") setCover(false);
  };

  // Texto de situação (lido por leitores de tela)
  const status = useMemo(() => {
    if (view.result) return t("truco.status.over");
    if (view.phase === "respond" && view.pending) {
      if (view.pending.by === seat) return t("truco.status.waiting");
      return t("truco.status.respond", {
        call: t(`truco.call.${view.pending.level}`),
        value: view.pending.value,
      });
    }
    if (view.phase === "decide") {
      return view.decider === seat
        ? t("truco.status.youDecide", { name: lastName })
        : t("truco.status.oppDeciding", { name: lastName.toLowerCase() });
    }
    return view.turn === seat ? t("truco.status.yourTurn") : t("truco.status.oppThinking");
  }, [view, seat, t, lastName]);

  const curRoundIdx = rounds.length - 1;
  const iAmStarter = view.handStarter === seat;
  const won = view.result?.winner === seat;

  return (
    <section
      className="relative mx-auto flex w-full max-w-[560px] select-none flex-col items-stretch overflow-clip rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--bg)] text-[color:var(--text)]"
      aria-label={t(`truco.name.${view.id}`)}
      style={{ alignItems: "stretch" }}
    >
      <TrucoShuffle
        handKey={`h${view.handNo}`}
        enabled={!view.result && !showing}
        label={t("truco.shuffling")}
        onArrive={arrive}
        onDone={finishDeal}
      />
      <ScoreBar view={view} seat={seat} rounds={rounds} />

      {/* Adversário */}
      <div className="flex items-center justify-between px-3 pt-2">
        <div className="flex items-center gap-2">
          <motion.span
            key={moodKey ?? "idle"}
            aria-hidden="true"
            className={`flex size-8 items-center justify-center rounded-full border-2 ${view.turn === opp && !view.result ? "border-[var(--lime)]" : "border-[var(--border-strong)]"}`}
            animate={
              reduce || !moodKey
                ? {}
                : moodKey.endsWith("w")
                  ? { y: [0, -16, 0, -7, 0], rotate: [0, -10, 10, 0], scale: [1, 1.2, 1] }
                  : moodKey.endsWith("l")
                    ? { x: [0, -6, 6, -5, 5, -3, 3, 0], rotate: [0, -8, 8, -4, 0] }
                    : { rotate: [0, 15, -15, 0] }
            }
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <motion.span
              className="flex"
              animate={view.turn === opp && !view.result && !reduce ? { y: [0, -2, 0] } : { y: 0 }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              <Robot size={18} weight={view.turn === opp ? "fill" : "bold"} />
            </motion.span>
          </motion.span>
          <span className="text-xs font-bold uppercase tracking-[0.14em]">
            {t("truco.opponent")}
          </span>
          {view.turn === opp && !view.result && !showing && (
            <ThinkingDots label={t("truco.thinking")} />
          )}
          <span className="relative">
            <AnimatePresence>
              {bubble && (
                <motion.span
                  key={bubble.k}
                  role="status"
                  className="absolute left-[-60px] top-6 z-50 whitespace-nowrap rounded-[12px] border-[3px] border-black bg-white px-3 py-1.5 text-[16px] font-black leading-tight shadow-[4px_4px_0_#000]"
                  style={{ color: "#000", transformOrigin: "20% 0%" }}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.2, y: 10, rotate: -12 }}
                  animate={
                    reduce
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          scale: [0.2, 1.25, 0.9, 1.06, 1],
                          y: [10, -6, 2, -1, 0],
                          rotate: [-12, 6, -3, 1, -2],
                        }
                  }
                  exit={{ opacity: 0, scale: 0.6, y: -8, transition: { duration: 0.18 } }}
                  transition={{ duration: 0.55, ease: "easeOut" }}
                >
                  {t(trucoPhraseKey(bubble.p))}
                  <span
                    aria-hidden="true"
                    className="absolute -top-[9px] left-[70px] size-3.5 rotate-45 border-l-[3px] border-t-[3px] border-black bg-white"
                  />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {!iAmStarter && (
            <span className="whitespace-nowrap rounded-[4px] border border-[var(--border-strong)] px-1 text-[9px] font-bold uppercase text-[color:var(--text-2)]">
              {t("truco.starter")}
            </span>
          )}
        </div>
        <div
          className="flex h-[46px] items-start"
          aria-label={t("truco.oppHand", { count: view.oppCards })}
          role="img"
        >
          <AnimatePresence initial={false}>
            {Array.from({ length: showing ? 0 : view.oppCards }, (_, i) => (
              <motion.div
                key={`${view.handNo}-${i}`}
                initial={reduce ? { opacity: 0 } : { y: -40, opacity: 0, rotate: 0 }}
                animate={{ y: 0, opacity: 1, rotate: (i - (view.oppCards - 1) / 2) * 9 }}
                exit={
                  reduce ? { opacity: 0 } : { y: 60, opacity: 0, transition: { duration: 0.2 } }
                }
                transition={{
                  delay: reduce ? 0 : i * 0.08,
                  type: "spring",
                  stiffness: 300,
                  damping: 22,
                }}
                className="-ml-3 w-[30px] origin-bottom first:ml-0"
              >
                <CardBack className="block h-auto w-full" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Mesa */}
      <motion.div
        className="relative mx-3 my-2 overflow-hidden rounded-[var(--r-md)] border border-[var(--border-strong)] bg-[#0c0c0c] p-2 pb-6"
        animate={
          zap && !reduce
            ? { x: [0, -10, 10, -8, 8, -4, 0], y: [0, 4, -4, 3, -2, 0] }
            : shout && !reduce
            ? (() => {
                const a = [4, 6, 8, 10][Math.min(3, Math.max(0, shout.level - 1))]!;
                return { x: [0, -a, a, -a * 0.6, a * 0.6, 0] };
              })()
            : { x: 0 }
        }
        transition={zap ? { duration: 0.3 } : { duration: 0.18, delay: 0.3 }}
      >
        <SceneArt scene={ctx.scene} />
        <TableBadges bot={ctx.bot} level={ctx.level} scene={ctx.scene} />
        {/* linhas finas da mesa */}
        <div
          className="pointer-events-none absolute inset-[6px] rounded-[8px] border-2 border-white/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-[6px] top-1/2 border-t border-dashed border-white/10"
          aria-hidden="true"
        />

        <div className="relative flex items-stretch gap-2">
          <ViraColumn view={view} vira={vira} rule={rule} handKey={handKey} dealt={dealt} />
          <motion.div
            className="grid flex-1 grid-cols-3 gap-1.5 sm:gap-2"
            aria-label={t("truco.table")}
            animate={
              showing && !reduce && showing.winner !== null
                ? { y: showing.winner === seat ? 140 : -140, opacity: 0, scale: 0.7 }
                : { y: 0, opacity: 1, scale: 1 }
            }
            transition={
              showing && !reduce
                ? { delay: 1.35, duration: 0.5, ease: [0.5, 0, 0.75, 0] }
                : { duration: 0 }
            }
          >
            {[0, 1, 2].map((i) => {
              const r = rounds[i];
              const current = !showing && i === curRoundIdx && !view.result;
              const resFor = (owner: Seat): "won" | "lost" | "tie" | null =>
                !r || r.winner === null
                  ? null
                  : r.winner === "tie"
                    ? "tie"
                    : r.winner === owner
                      ? "won"
                      : "lost";
              const slotCls =
                "aspect-[100/140] w-full rounded-[7px] border border-dashed border-white/15";
              const pOpp = r?.plays[opp] ?? null;
              const pMe = r?.plays[seat] ?? null;
              return (
                <div
                  key={i}
                  className={`mx-auto flex w-full max-w-[64px] flex-col items-center gap-1 rounded-[6px] p-0.5 sm:max-w-[82px] ${current ? "bg-white/[0.04]" : ""}`}
                >
                  <span
                    className={`font-mono text-[10px] font-bold ${current ? "text-[color:var(--lime-text)]" : "text-[color:var(--text-3)]"}`}
                  >
                    {t("truco.roundN", { n: i + 1 })}
                  </span>
                  {pOpp ? (
                    <TableCard
                      play={pOpp}
                      mine={false}
                      col={i}
                      state={resFor(opp)}
                      label={pOpp.card ? label(pOpp.card) : t("truco.card.covered")}
                      animKey={`${handKey}-${i}-o`}
                    />
                  ) : (
                    <div className={slotCls} />
                  )}
                  {pMe ? (
                    <TableCard
                      play={pMe}
                      mine
                      col={i}
                      state={resFor(seat)}
                      label={pMe.card ? label(pMe.card) : t("truco.card.covered")}
                      animKey={`${handKey}-${i}-m`}
                    />
                  ) : (
                    <div className={slotCls} />
                  )}
                  <span className="h-4 text-[10px] font-bold uppercase leading-4">
                    {r?.winner === "tie" ? (
                      <span className="text-[color:var(--text-2)]">
                        {t(`truco.tie.${view.id}`)}
                      </span>
                    ) : r?.winner === seat ? (
                      <span className="text-[color:var(--lime-text)]">{t("truco.youShort")}</span>
                    ) : r?.winner === opp ? (
                      <span className="text-[color:var(--text)]">{t("truco.oppShort")}</span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* Faixa de mão especial */}
        {view.special && !showing && (
          <div className="relative mt-1 flex items-center justify-center gap-2 border-t border-white/10 pt-1.5 text-[11px] font-bold uppercase tracking-[0.12em]">
            <span className="whitespace-nowrap bg-[var(--text)] px-1.5 text-[color:var(--bg)]">
              {view.special === "iron" ? t("truco.iron.title") : lastName}
            </span>
            <span className="text-[color:var(--text-2)] normal-case tracking-normal">
              {view.special === "iron"
                ? t("truco.iron.text", { name: lastName.toLowerCase() })
                : view.phase === "play"
                  ? t("truco.last.playing", { stake: view.stake })
                  : view.decider === seat
                    ? t("truco.last.decide", { stake: view.lastHandStake, base: view.ladder[0] })
                    : ""}
            </span>
          </div>
        )}

        <AnimatePresence>
          {view.special === "last" && view.phase === "decide" && !showing && !specialBanner && dealt && (
            <LastHandScreen
              key={`lh${view.handNo}`}
              title={lastName}
              hand={view.hand}
              mine={view.decider === seat}
              stake={view.lastHandStake}
              base={view.ladder[0] ?? 1}
              score={[view.score[seat], view.score[opp]]}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {shout && (
            <Shout
              key={shout.k}
              text={t(`truco.call.${shout.level}`)}
              fromOpp={shout.by !== seat}
              level={shout.level}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {specialBanner && !shout && !showing && (
            <motion.div
              key={`sb${specialBanner}`}
              role="alert"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/65"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <motion.div
                initial={reduce ? { opacity: 0 } : { scale: 4, rotate: 14, opacity: 0 }}
                animate={
                  reduce
                    ? { opacity: 1 }
                    : {
                        scale: [4, 0.88, 1.08, 1],
                        rotate: [14, -6, -3, -3],
                        opacity: 1,
                        x: [0, 0, -12, 12, -8, 8, -3, 0],
                      }
                }
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="border-[3px] border-black bg-[var(--text)] px-4 py-1 shadow-[6px_6px_0_var(--lime)]"
              >
                <span
                  className="block whitespace-nowrap font-black uppercase leading-none"
                  style={{
                    color: "var(--bg)",
                    fontSize: "clamp(34px, 11vw, 60px)",
                    fontStretch: "75%",
                    fontVariationSettings: '"wdth" 75',
                    letterSpacing: "-0.02em",
                  }}
                >
                  {view.special === "iron" ? t("truco.iron.title") : lastName}!
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {accepted && !shout && (
            <motion.div
              key={accepted}
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            >
              <Stamp tone="white">
                <span className="text-2xl font-black uppercase" style={{ fontStretch: "75%" }}>
                  {t("truco.accepted")}
                </span>
              </Stamp>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {zap && (
            <ZapCrack
              key={zap.k}
              half={zap.by === seat ? "top" : "bottom"}
              impactX={20 + zap.col * 30}
              seed={zap.k.length * 7919 + zap.col * 131 + view.handNo}
              label={t("truco.fx.zap")}
              alert={t("truco.fx.zapAlert", { who: t(zap.by === seat ? "truco.fx.you" : "truco.fx.opp") })}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showing && ranShow === showing.handNo && (
            <RanStamp key={`ran${showing.handNo}`} text={t("truco.fx.ran")} />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showing && !view.result && ranShow !== showing.handNo && (
            <motion.div
              key={`end${showing.handNo}`}
              className="absolute inset-0 z-20 flex items-center justify-center bg-black/55"
            >
              <Stamp
                tone={
                  showing.winner === seat ? "lime" : showing.winner === null ? "outline" : "white"
                }
              >
                <div className="text-[11px] font-bold uppercase tracking-[0.16em]">
                  {showing.reason === "all-tied"
                    ? t("truco.handEnd.allTied")
                    : showing.ranBy !== null
                      ? showing.ranBy === seat
                        ? t("truco.handEnd.youRan")
                        : t("truco.handEnd.oppRan")
                      : t("truco.handNo", { n: showing.handNo })}
                </div>
                {showing.winner !== null && (
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-2xl font-black uppercase" style={{ fontStretch: "75%" }}>
                      {showing.winner === seat ? t("truco.handEnd.won") : t("truco.handEnd.lost")}
                    </span>
                    <span className="font-mono text-3xl font-bold">
                      {t("truco.handEnd.plus", { n: showing.points })}
                    </span>
                  </div>
                )}
              </Stamp>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {view.result && (
            <motion.div
              key="result"
              className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-black/80"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduce ? 0 : 0.5 }}
            >
              {won &&
                !reduce &&
                Array.from({ length: 14 }, (_, i) => {
                  const a = (i / 14) * Math.PI * 2 + 0.3;
                  return (
                    <motion.div
                      key={`burst${i}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 w-[46px] -translate-x-1/2 -translate-y-1/2"
                      initial={{ x: 0, y: 0, rotate: 0, scale: 0.3, opacity: 0 }}
                      animate={{
                        x: Math.cos(a) * (170 + (i % 3) * 40),
                        y: Math.sin(a) * (150 + (i % 2) * 50),
                        rotate: (i % 2 ? 1 : -1) * (200 + i * 25),
                        scale: [0.3, 1.2, 1],
                        opacity: [0, 1, 1, 0],
                      }}
                      transition={{ delay: 0.55 + (i % 4) * 0.04, duration: 1.4, ease: "easeOut" }}
                    >
                      <CardBack className="block h-auto w-full" />
                    </motion.div>
                  );
                })}
              {won && (
                <motion.div
                  initial={reduce ? false : { y: -40, rotate: -20, scale: 0 }}
                  animate={{ y: 0, rotate: 0, scale: 1 }}
                  transition={{ delay: 0.6, type: "spring", stiffness: 260, damping: 12 }}
                >
                  <Trophy size={54} weight="fill" color="var(--gold)" />
                </motion.div>
              )}
              <Stamp tone={won ? "lime" : "white"}>
                <div className="text-4xl font-black uppercase" style={{ fontStretch: "75%" }}>
                  {view.result.winner === null
                    ? t("truco.result.draw")
                    : won
                      ? t("truco.result.win")
                      : t("truco.result.lose")}
                </div>
                <motion.div
                  className="font-mono text-lg font-bold"
                  initial={reduce ? false : { scale: 0.6 }}
                  animate={{ scale: [0.6, 1.15, 1] }}
                  transition={{ delay: 0.9, duration: 0.42 }}
                >
                  {t("truco.result.score", { a: view.score[seat], b: view.score[opp] })}
                </motion.div>
              </Stamp>
              <span className="text-xs text-[color:var(--text-2)]">
                {t(`truco.result.reason.${view.result.reason}`, {
                  defaultValue: view.result.reason,
                })}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Situação */}
      <div className="flex min-h-6 items-center justify-between px-3" aria-live="polite">
        <span
          className={`text-xs font-bold uppercase tracking-[0.12em] ${active ? "text-[color:var(--lime-text)]" : "text-[color:var(--text-2)]"}`}
        >
          {status}
        </span>
        <span className="flex items-center gap-2">
          {view.timeouts[seat] > 0 && (
            <span className="font-mono text-[10px] text-[color:var(--warning)]">
              {t("truco.timeouts", { n: view.timeouts[seat], max: view.maxTimeouts })}
            </span>
          )}
          {iAmStarter && (
            <span className="whitespace-nowrap rounded-[4px] border border-[var(--border-strong)] px-1 text-[9px] font-bold uppercase text-[color:var(--text-2)]">
              {t("truco.starter")}
            </span>
          )}
        </span>
      </div>

      {/* Minha mão */}
      <div
        className="relative flex h-[136px] items-end justify-center gap-2 px-3 pb-1 pt-3 sm:h-[176px]"
        aria-label={t("truco.yourHand")}
      >
        <span className="pointer-events-none absolute left-1/2 top-0 z-40 -translate-x-1/2 -translate-y-1/2">
          <AnimatePresence>
            {myPick && <MyBubble key={myPick.k} pick={myPick.p} />}
          </AnimatePresence>
        </span>
        {!showing &&
          view.hand.map((c, slot) => {
            if (
              c === null ||
              (!reduce && (arrivals.hand !== view.handNo || !arrivals.slots.includes(slot)))
            )
              return <div key={`${view.handNo}-${slot}`} className="w-[82px] sm:w-[104px]" />;
            const mv: TrucoMove = { t: "play", slot, covered: cover && coverAllowed };
            const enabled = can(mv);
            const manilha = c !== "hidden" ? manilhaName(c, rule, view.vira) : null;
            const fan = (slot - 1) * 8;
            const aria =
              c === "hidden"
                ? t("truco.action.playHidden", { n: slot + 1 })
                : mv.covered
                  ? t("truco.action.playCovered", { card: label(c) })
                  : t("truco.action.playCard", { card: label(c) });
            return (
              <motion.button
                key={`${view.handNo}-${slot}`}
                type="button"
                disabled={!enabled}
                aria-label={aria}
                onClick={() => send(mv)}
                initial={
                  reduce
                    ? { opacity: 0 }
                    : { y: 24, x: 0, rotate: fan, opacity: 0, scale: 0.9 }
                }
                animate={{ y: slot === 1 ? -6 : 2, x: 0, rotate: fan, opacity: 1, scale: 1 }}
                transition={{ duration: reduce ? 0 : 0.18, ease: [0.2, 0.8, 0.2, 1] }}
                {...(enabled && !reduce
                  ? {
                      whileHover: { y: -14, scale: 1.06, transition: { duration: 0.15 } },
                      whileTap: { scale: 0.96, y: -18 },
                    }
                  : {})}
                className={`relative w-[82px] origin-bottom rounded-[8px] disabled:cursor-default disabled:opacity-100 sm:w-[104px] ${
                  enabled ? "cursor-pointer" : ""
                } ${manilha ? "shadow-[0_0_0_2px_var(--lime)]" : ""}`}
              >
                {c === "hidden" ? (
                  <CardBack className="block h-auto w-full" />
                ) : (
                  <div className="relative [perspective:700px]">
                    <motion.div
                      className="relative"
                      style={{ transformStyle: "preserve-3d" }}
                      initial={false}
                      animate={{ rotateY: cover && coverAllowed && enabled ? 180 : 0 }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 200, damping: 16, delay: slot * 0.06 }
                      }
                    >
                      <div style={{ backfaceVisibility: "hidden" }}>
                        <PlayingCard card={c} className="block h-auto w-full" />
                      </div>
                      <div
                        className="absolute inset-0"
                        style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                      >
                        <CardBack className="block h-auto w-full" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex size-11 items-center justify-center rounded-full border-2 border-black bg-[var(--lime)]">
                            <EyeSlash size={24} weight="bold" color="var(--on-lime)" />
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
                {manilha && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[4px] border-2 border-black bg-[var(--lime)] px-1 text-[9px] font-black uppercase leading-[14px] text-[color:var(--on-lime)]">
                    {t(`truco.manilhaName.${manilha}`)}
                  </span>
                )}
                {active && enabled && (
                  <span className="pointer-events-none absolute inset-0 rounded-[8px] border-2 border-[var(--lime)] opacity-60" />
                )}
              </motion.button>
            );
          })}
      </div>

      {/* Ações */}
      <div className="sticky bottom-0 z-30 flex min-h-[72px] items-center gap-2 border-t border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        {view.phase === "decide" && view.decider === seat && !showing ? (
          <>
            <BigButton
              tone="outline"
              icon={<PersonSimpleRun size={22} weight="bold" />}
              onClick={() => send({ t: "run" })}
              disabled={!can({ t: "run" })}
              hint={t("truco.action.runHint", { value: view.ladder[0] })}
            >
              {t("truco.action.run")}
            </BigButton>
                      <BigButton
              tone="lime"
              icon={<Cards size={22} weight="bold" />}
              onClick={() => send({ t: "accept" })}
              disabled={!can({ t: "accept" })}
              hint={t("truco.action.playHandHint", { value: view.lastHandStake })}
              pulse
            >
              {t("truco.action.playHand")}
            </BigButton>
</>
        ) : view.phase === "respond" && view.pending && view.pending.by !== seat && !showing ? (
          <>
            <BigButton
              compact
              tone="outline"
              icon={<PersonSimpleRun size={22} weight="bold" />}
              onClick={() => send({ t: "run" })}
              disabled={!can({ t: "run" })}
              hint={t("truco.action.runHint", { value: view.ladder[view.pending.level - 1] ?? 0 })}
            >
              {t("truco.action.run")}
            </BigButton>
            <BigButton
              compact
              tone="lime"
              icon={<Check size={22} weight="bold" />}
              onClick={() => send({ t: "accept" })}
              disabled={!can({ t: "accept" })}
              hint={t("truco.action.acceptHint", { value: view.pending.value })}
            >
              {t("truco.action.accept")}
            </BigButton>
            {legal.some((m) => m.t === "raise") && (
              <BigButton
                compact
                tone="ink"
                icon={<ArrowFatLinesUp size={22} weight="bold" />}
                onClick={() => send({ t: "raise" })}
                disabled={!can({ t: "raise" })}
                hint={t("truco.action.raiseHint", { call: raiseCall, value: view.nextStake ?? 0 })}
                pulse
              >
                {raiseCall}
              </BigButton>
            )}
          </>
        ) : (
          <>
            {view.special === null && (
              <BigButton
                tone="lime"
                icon={<HandFist size={24} weight="fill" />}
                onClick={() => send({ t: "raise" })}
                disabled={!can({ t: "raise" })}
                {...(raiseCall
                  ? {
                      hint: t("truco.action.raiseHint", {
                        call: raiseCall,
                        value: view.nextStake ?? 0,
                      }),
                    }
                  : {})}
                pulse={can({ t: "raise" })}
              >
                {raiseCall || t("truco.call.4")}
              </BigButton>
            )}
            {view.coveredFrom !== null && view.special !== "iron" && (
              <motion.button
                type="button"
                aria-pressed={cover}
                disabled={!active || !coverAllowed || !!showing}
                onClick={() => {
                  setCover((c) => !c);
                  vibrate(15);
                }}
                {...(reduce ? {} : { whileTap: { scale: 0.9 } })}
                className={`flex min-h-14 items-center gap-1.5 rounded-[var(--r-md)] border-[3px] px-3 text-sm font-black uppercase ${
                  cover
                    ? "border-black bg-[var(--text)] text-[color:var(--bg)]"
                    : "border-[var(--border-strong)] text-[color:var(--text)]"
                }`}
                style={{ fontStretch: "75%", color: cover ? "var(--bg)" : "var(--text)" }}
                title={t("truco.action.coverOn")}
              >
                <EyeSlash size={20} weight="bold" />
                {t("truco.action.cover")}
              </motion.button>
            )}
            <ChatButton onPick={(p) => setMyPick((o) => ({ k: (o?.k ?? 0) + 1, p }))} />
          </>
        )}
      </div>
    </section>
  );
}
