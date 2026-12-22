// Peças da mesa do truco: cenário por nível do robô, selo de transparência, robô pensando,
// frases prontas + sinais (sem chat livre, público 13+) e a tela da mão de onze/dez.
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { ChatCircleDots, EyeSlash, X } from "@phosphor-icons/react";
import type { BotLevel } from "../types";
import type { Card } from "./cards";
import { PlayingCard } from "./CardArt";
import { TRUCO_PHRASES, trucoPhraseKey, type TrucoPhrase } from "./phrases";

export type TrucoScene = "escola" | "boteco" | "quadra";
const SCENE: Record<BotLevel, TrucoScene> = { facil: "escola", medio: "boteco", dificil: "quadra" };

/** Contra o robô (/computador?nivel=…) ou online. Lido da URL: o contrato do tabuleiro não traz o nível. */
export function useTableContext(): { bot: boolean; level: BotLevel | null; scene: TrucoScene } {
  return useMemo(() => {
    if (typeof window === "undefined") return { bot: true, level: null, scene: "boteco" };
    const path = window.location.pathname;
    const raw = new URLSearchParams(window.location.search).get("nivel");
    const level: BotLevel | null =
      raw === "facil" || raw === "medio" || raw === "dificil"
        ? raw
        : path.includes("/computador")
          ? "medio"
          : null;
    return { bot: !path.includes("/online"), level, scene: level ? SCENE[level] : "quadra" };
  }, []);
}

/** Fundo da mesa em P&B com toques de limão (nada de feltro verde). */
export function SceneArt({ scene }: { scene: TrucoScene }) {
  const p = {
    className: "pointer-events-none absolute inset-0 h-full w-full",
    "aria-hidden": true as const,
    preserveAspectRatio: "xMidYMid slice",
    viewBox: "0 0 400 260",
  };
  if (scene === "boteco")
    return (
      <svg {...p}>
        <rect width="400" height="260" fill="#141210" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect y={i * 52} width="400" height="52" fill={i % 2 ? "#181512" : "#121010"} />
            <line x1="0" y1={i * 52} x2="400" y2={i * 52} stroke="#000" strokeWidth="2" />
            <path
              d={`M0 ${i * 52 + 18} C80 ${i * 52 + 10} 150 ${i * 52 + 28} 230 ${i * 52 + 20} S360 ${i * 52 + 12} 400 ${i * 52 + 22}`}
              fill="none"
              stroke="#fff"
              strokeOpacity="0.05"
            />
            <circle cx={(i * 97 + 40) % 400} cy={i * 52 + 30} r="2.2" fill="#000" opacity="0.5" />
          </g>
        ))}
        <circle cx="352" cy="40" r="22" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="3" />
        <circle cx="40" cy="222" r="17" fill="none" stroke="#fff" strokeOpacity="0.06" strokeWidth="2.5" />
        <g transform="translate(366 224)" opacity="0.5">
          <circle r="11" fill="none" stroke="#c8f135" strokeWidth="2" strokeDasharray="2.2 1.6" />
          <circle r="7" fill="none" stroke="#c8f135" />
        </g>
      </svg>
    );
  if (scene === "escola")
    return (
      <svg {...p}>
        <rect width="400" height="260" fill="#111" />
        {Array.from({ length: 13 }, (_, i) => (
          <line key={i} x1="0" y1={14 + i * 20} x2="400" y2={14 + i * 20} stroke="#fff" strokeOpacity="0.055" />
        ))}
        <line x1="54" y1="0" x2="54" y2="260" stroke="#c8f135" strokeOpacity="0.22" strokeWidth="1.5" />
        {Array.from({ length: 41 }, (_, i) => (
          <line key={`r${i}`} x1={i * 10} y1="250" x2={i * 10} y2={i % 5 ? 254 : 258} stroke="#fff" strokeOpacity="0.2" />
        ))}
        <g transform="translate(340 30) rotate(8)" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M12 0 L12 36 M24 0 L24 36 M0 12 L36 12 M0 24 L36 24 M2 2 L9 9 M9 2 L2 9 M14 14 L22 22 M22 14 L14 22" />
          <circle cx="30" cy="30" r="4" />
        </g>
      </svg>
    );
  return (
    <svg {...p}>
      <rect width="400" height="260" fill="#0e0e0e" />
      {Array.from({ length: 20 }, (_, i) => (
        <line key={i} x1={i * 20} y1="0" x2={i * 20} y2="260" stroke="#fff" strokeOpacity="0.025" />
      ))}
      <g fill="none" stroke="#fff" strokeOpacity="0.13" strokeWidth="2">
        <rect x="14" y="14" width="372" height="232" />
        <line x1="200" y1="14" x2="200" y2="246" />
        <rect x="14" y="80" width="60" height="100" />
        <rect x="326" y="80" width="60" height="100" />
      </g>
      <circle cx="200" cy="130" r="38" fill="none" stroke="#c8f135" strokeOpacity="0.28" strokeWidth="2.5" />
    </svg>
  );
}

const chip =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-white/25 bg-black/75 px-1.5 py-px text-[9px] font-extrabold uppercase tracking-[0.06em] text-[#f2f2ee]";

export function TableBadges({ bot, level, scene }: { bot: boolean; level: BotLevel | null; scene: TrucoScene }) {
  const { t } = useTranslation();
  return (
    <div className="pointer-events-none absolute bottom-1 left-1 right-1 z-[5] flex flex-wrap justify-between gap-1">
      <span className={chip}>
        <EyeSlash size={10} weight="bold" aria-hidden="true" />
        {bot ? t("truco.fair") : t("truco.fairOnline")}
      </span>
      <span className={chip}>
        {t(`truco.scene.${scene}`)}
        {level ? <b className="text-[color:var(--lime)]">· {t(`truco.level.${level}`)}</b> : null}
      </span>
    </div>
  );
}

export function ThinkingDots({ label }: { label: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="inline-flex gap-[3px]" role="img" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <motion.i
          key={i}
          className="block size-1 rounded-[1px] bg-[var(--lime)]"
          initial={{ opacity: 0.3 }}
          animate={reduce ? { opacity: 1 } : { opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

export const TRUCO_SIGNALS = ["piscar", "sobrancelha", "bocaTorta", "ombro", "lingua", "olhosFechados"] as const;
export type TrucoSignal = (typeof TRUCO_SIGNALS)[number];

export function SignalIcon({ signal, size = 28 }: { signal: TrucoSignal; size?: number }) {
  const s = { stroke: "currentColor", strokeWidth: 2, fill: "none", strokeLinecap: "round" as const };
  const eyes = (
    <>
      <circle cx="11.5" cy="13.5" r="1.6" fill="currentColor" />
      <circle cx="20.5" cy="13.5" r="1.6" fill="currentColor" />
    </>
  );
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      {signal === "ombro" ? <circle cx="13" cy="11" r="7.5" {...s} /> : <circle cx="16" cy="16" r="11" {...s} />}
      {signal === "piscar" && (
        <>
          <path d="M9.5 13.5 Q12 12 14 13.5" {...s} />
          <circle cx="20.5" cy="13.5" r="1.6" fill="currentColor" />
          <path d="M11 20 Q16 24 21 20" {...s} />
        </>
      )}
      {signal === "sobrancelha" && (
        <>
          <path d="M8.5 9 Q11.5 6 14 8.5 M18 8.5 Q20.5 6 23.5 9" {...s} />
          {eyes}
          <circle cx="16" cy="21" r="2.2" {...s} />
        </>
      )}
      {signal === "bocaTorta" && (
        <>
          {eyes}
          <path d="M14 21 Q19 21.5 22.5 18" {...s} />
        </>
      )}
      {signal === "ombro" && (
        <>
          <circle cx="10.5" cy="10" r="1.2" fill="currentColor" />
          <circle cx="15.5" cy="10" r="1.2" fill="currentColor" />
          <path d="M4 30 L4 24 Q5 19 12 19.5 L17 18 Q24 12 28 16" {...s} />
        </>
      )}
      {signal === "lingua" && (
        <>
          {eyes}
          <path d="M11 19.5 L21 19.5" {...s} />
          <path d="M14 19.5 L14 22.5 Q16 25.5 18 22.5 L18 19.5Z" fill="currentColor" />
        </>
      )}
      {signal === "olhosFechados" && <path d="M9 14 Q11.5 16 14 14 M18 14 Q20.5 16 23 14 M12.5 21 L19.5 21" {...s} />}
    </svg>
  );
}

export type ChatPick = { kind: "phrase"; id: TrucoPhrase } | { kind: "signal"; id: TrucoSignal };

/** Botão "Frases e sinais" e a folha por cima da mesa. */
export function ChatButton({ onPick }: { onPick: (p: ChatPick) => void }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [cool, setCool] = useState(false);
  useEffect(() => {
    if (!cool) return;
    const id = setTimeout(() => setCool(false), 2200);
    return () => clearTimeout(id);
  }, [cool]);
  const pick = (p: ChatPick) => {
    if (cool) return;
    setCool(true);
    setOpen(false);
    onPick(p);
  };
  const item =
    "rounded-[8px] border-2 border-[var(--border-strong)] hover:border-[var(--lime)] disabled:opacity-40";
  return (
    <>
      <motion.button
        type="button"
        aria-label={t("truco.chat.open")}
        aria-expanded={open}
        title={t("truco.chat.open")}
        onClick={() => setOpen((o) => !o)}
        whileTap={reduce ? {} : { scale: 0.9, y: 3 }}
        className="flex min-h-14 w-14 shrink-0 items-center justify-center rounded-[var(--r-md)] border-[3px] border-[var(--border-strong)] shadow-[0_4px_0_#000]"
      >
        <ChatCircleDots size={24} weight="bold" />
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            key="sheet"
            role="dialog"
            aria-label={t("truco.chat.open")}
            className="absolute inset-x-2 bottom-[calc(100%+6px)] z-50 rounded-[14px] border-[3px] border-black bg-[var(--bg)] p-2.5 shadow-[0_6px_0_#000]"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 16, transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[color:var(--text-2)]">
                {t("truco.chat.phrases")}
              </span>
              <button
                type="button"
                className="flex size-7 items-center justify-center rounded-full border border-[var(--border-strong)]"
                aria-label={t("truco.chat.close")}
                onClick={() => setOpen(false)}
              >
                <X size={14} weight="bold" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {TRUCO_PHRASES.map((p, i) => (
                <motion.button
                  key={p}
                  type="button"
                  disabled={cool}
                  onClick={() => pick({ kind: "phrase", id: p })}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reduce ? 0 : i * 0.03, duration: 0.18 }}
                  className={`min-h-10 truncate px-2 text-left text-[13px] font-extrabold ${item}`}
                >
                  {t(trucoPhraseKey(p))}
                </motion.button>
              ))}
            </div>
            <div className="mb-1 mt-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-[color:var(--text-2)]">
              {t("truco.chat.signals")}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {TRUCO_SIGNALS.map((s, i) => (
                <motion.button
                  key={s}
                  type="button"
                  disabled={cool}
                  title={`${t(`truco.signals.${s}`)} · ${t(`truco.signalMeaning.${s}`)}`}
                  aria-label={`${t(`truco.signals.${s}`)} (${t(`truco.signalMeaning.${s}`)})`}
                  onClick={() => pick({ kind: "signal", id: s })}
                  initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: reduce ? 0 : 0.12 + i * 0.03, type: "spring", stiffness: 500, damping: 18 }}
                  whileHover={reduce ? {} : { y: -3, rotate: i % 2 ? 6 : -6 }}
                  className={`flex aspect-square items-center justify-center ${item}`}
                >
                  <SignalIcon signal={s} size={24} />
                </motion.button>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] leading-tight text-[color:var(--text-2)]">{t("truco.chat.signalsHint")}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Meu balão (frase ou sinal), quique .2 → 1.15 → 1 em 420ms. */
export function MyBubble({ pick }: { pick: ChatPick }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  return (
    <motion.span
      role="status"
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[12px] border-[3px] border-black bg-[var(--lime)] px-3 py-1 text-[15px] font-black leading-tight shadow-[4px_4px_0_#000]"
      style={{ color: "var(--on-lime)", transformOrigin: "50% 100%" }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.2 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, scale: [0.2, 1.15, 1], rotate: 2 }}
      exit={{ opacity: 0, transition: { duration: 0.16 } }}
      transition={{ duration: 0.42, ease: [0.3, 1.5, 0.5, 1] }}
    >
      {pick.kind === "signal" ? (
        <>
          <SignalIcon signal={pick.id} size={22} />
          {t(`truco.signals.${pick.id}`)}
        </>
      ) : (
        t(trucoPhraseKey(pick.id))
      )}
    </motion.span>
  );
}

/** Tela própria da mão de onze/dez. Os botões ficam na barra de baixo (zona do polegar). */
export function LastHandScreen({
  title,
  hand,
  mine,
  stake,
  base,
  score,
}: {
  title: string;
  hand: readonly (Card | "hidden" | null)[];
  mine: boolean;
  stake: number;
  base: number;
  score: [number, number];
}) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const cards = hand.filter((c): c is Card => c !== null && c !== "hidden");
  return (
    <motion.div
      role="alert"
      className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/85 px-3 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
    >
      <motion.div
        initial={reduce ? { opacity: 0 } : { scale: 0.2, opacity: 0 }}
        animate={reduce ? { opacity: 1 } : { scale: [0.2, 1.15, 1], rotate: -4, opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.3, 1.5, 0.5, 1] }}
        className="border-[3px] border-black bg-[var(--lime)] px-3 py-0.5 shadow-[5px_5px_0_#000]"
      >
        <span
          className="block whitespace-nowrap font-black uppercase italic leading-none"
          style={{ color: "var(--on-lime)", fontSize: "clamp(28px, 9vw, 52px)", fontStretch: "75%" }}
        >
          {title}!
        </span>
      </motion.div>
      <span className="font-mono text-[11px] font-bold text-[color:var(--text-2)]">
        {t("truco.lastScreen.score", { a: score[0], b: score[1] })}
      </span>
      {mine ? (
        <>
          <div className="flex items-end justify-center">
            {cards.map((c, i) => (
              <motion.div
                key={c}
                className="-ml-2 w-[clamp(44px,14vw,74px)] first:ml-0"
                style={{ transformOrigin: "50% 100%" }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: i === 1 ? -6 : 0, rotate: (i - (cards.length - 1) / 2) * 8 }}
                transition={{ delay: reduce ? 0 : 0.2 + i * 0.09, duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <PlayingCard card={c} className="block h-auto w-full" />
              </motion.div>
            ))}
          </div>
          <p className="text-[15px] font-black uppercase leading-tight">{t("truco.lastScreen.question", { stake })}</p>
          <p className="text-[11px] leading-tight text-[color:var(--text-2)]">
            {t("truco.lastScreen.runCost", { base })} {t("truco.lastScreen.noTruco")}
          </p>
        </>
      ) : (
        <p className="flex items-center gap-2 text-[13px] font-bold">
          {t("truco.lastScreen.oppDeciding")}
          <ThinkingDots label={t("truco.thinking")} />
        </p>
      )}
    </motion.div>
  );
}
