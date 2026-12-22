// Peças animadas do painel ("central de comando"). Tudo anima só transform/opacity e
// respeita prefers-reduced-motion (useReducedMotion).
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { ArrowClockwise, CheckCircle, Database } from "@phosphor-icons/react";
import { EmptyMascot } from "@/components/brand/empty-mascot";
import { isMissingFunction } from "./api";

/* ---------------------------------------------------------------- esqueleto */

/** Cartões-fantasma com uma faixa clara passando por cima (sem gradiente). */
export function Skeleton({ rows = 3, kind = "row" }: { rows?: number; kind?: "row" | "tile" }) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const items = Array.from({ length: rows }, (_, i) => i);
  return (
    <div
      role="status"
      aria-label={t("common.loading")}
      className={kind === "tile" ? "grid w-full grid-cols-2 gap-2 sm:grid-cols-4" : "[display:flex] w-full flex-col gap-2"}
    >
      {items.map((i) => (
        <motion.div
          key={i}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06 }}
          className={`relative overflow-hidden rounded-md border border-border bg-card p-3 ${kind === "tile" ? "h-[104px]" : "h-[88px]"}`}
        >
          <div className="[display:flex] gap-3">
            <span className="h-6 w-6 shrink-0 rounded-full bg-secondary" />
            <div className="[display:flex] flex-1 flex-col gap-2">
              <span className="h-3 w-1/3 rounded bg-secondary" />
              <span className="h-3 w-4/5 rounded bg-secondary" />
              <span className="h-3 w-1/2 rounded bg-secondary" />
            </div>
          </div>
          {!reduced && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-foreground"
              style={{ opacity: 0.05, skewX: -18 }}
              initial={{ x: "-120%" }}
              animate={{ x: "420%" }}
              transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut", delay: i * 0.12, repeatDelay: 0.3 }}
            />
          )}
        </motion.div>
      ))}
    </div>
  );
}

/* ----------------------------------------------------- aviso de banco faltando */

/** Quando a função do banco ainda não existe (migração não aplicada). */
export function SetupNotice({ area, onRetry }: { area: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="[display:flex] w-full flex-col items-center gap-3 rounded-md border border-dashed border-border bg-card px-4 py-8 text-center"
      role="status"
    >
      <motion.span
        aria-hidden
        className="text-muted-foreground"
        {...(reduced ? {} : { animate: { y: [0, -6, 0], rotate: [0, -2, 0] }, transition: { repeat: Infinity, duration: 3.2, ease: "easeInOut" } })}
      >
        <EmptyMascot pose="sleep" />
      </motion.span>
      <p className="text-lg font-black uppercase tracking-wide">{t("admin.setup.title", { area })}</p>
      <p className="max-w-md text-sm text-muted-foreground">{t("admin.setup.body")}</p>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        <Database size={14} /> {t("admin.setup.chip")}
      </span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn mt-1 inline-flex items-center gap-1.5 text-sm">
          <ArrowClockwise size={16} /> {t("admin.setup.retry")}
        </button>
      )}
    </motion.div>
  );
}

export function ErrorBox({ onRetry }: { onRetry?: () => void }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, x: -8 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, x: [0, -6, 6, -3, 0] }}
      transition={{ duration: 0.4 }}
      className="[display:flex] w-full flex-wrap items-center justify-between gap-2 rounded-md border border-destructive bg-card p-3 text-sm"
      role="alert"
    >
      <span className="error-text">{t("common.error")}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn inline-flex items-center gap-1.5 text-sm">
          <ArrowClockwise size={16} /> {t("common.retry")}
        </button>
      )}
    </motion.div>
  );
}

/** Carregando → esqueleto; função faltando → aviso amigável; erro → caixa com "tentar de novo". */
export function QueryGate({
  q,
  area,
  rows = 3,
  kind = "row",
  children,
}: {
  q: { isLoading: boolean; error: unknown; refetch: () => unknown };
  area: string;
  rows?: number;
  kind?: "row" | "tile";
  children: ReactNode;
}) {
  if (q.isLoading) return <Skeleton rows={rows} kind={kind} />;
  if (q.error && isMissingFunction(q.error)) return <SetupNotice area={area} onRetry={() => void q.refetch()} />;
  if (q.error) return <ErrorBox onRetry={() => void q.refetch()} />;
  return <>{children}</>;
}

/* ------------------------------------------------------------- mini-gráfico */

/** Barras dos últimos dias (a última é hoje, em verde-limão). Crescem de baixo para cima. */
export function MiniBars({ values, label, alert = false }: { values: number[]; label: string; alert?: boolean }) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const W = 84;
  const H = 30;
  const gap = 2;
  const bw = (W - gap * (values.length - 1)) / values.length;
  const max = Math.max(1, ...values);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label} className="block overflow-visible">
      <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} stroke="var(--border)" strokeWidth={1} />
      {values.map((v, i) => {
        const h = Math.max(2, (v / max) * (H - 2));
        const last = i === values.length - 1;
        const fill = last ? (alert ? "var(--danger)" : "var(--lime)") : v ? "var(--text-3)" : "var(--border-strong)";
        return (
          <motion.rect
            key={i}
            x={i * (bw + gap)}
            y={H - h}
            width={bw}
            height={h}
            rx={Math.min(2, bw / 2)}
            fill={fill}
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            initial={reduced ? false : { scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.25 + i * 0.05 }}
          >
            <title>{t("admin.overview.barTip", { count: v, ago: values.length - 1 - i })}</title>
          </motion.rect>
        );
      })}
    </svg>
  );
}

/** Barra horizontal de proporção (ex.: suspensos em relação a denunciados). */
export function Meter({ value, max }: { value: number; max: number }) {
  const reduced = useReducedMotion();
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <span className="relative block h-1.5 w-[84px] overflow-hidden rounded-full bg-secondary" aria-hidden>
      <motion.span
        className="absolute inset-0 origin-left rounded-full bg-foreground"
        style={{ opacity: 0.55 }}
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={{ type: "spring", stiffness: 120, damping: 20, delay: 0.3 }}
      />
    </span>
  );
}

/* ------------------------------------------------------------------ carimbo */

export type StampKind = "approved" | "rejected" | "merged" | "punished" | "resolved" | "sent" | "dismissed" | "lifted" | "saved";

const STAMP_TONE: Record<StampKind, string> = {
  approved: "var(--lime)",
  merged: "var(--lime)",
  resolved: "var(--lime)",
  sent: "var(--lime)",
  lifted: "var(--lime)",
  saved: "var(--text)",
  dismissed: "var(--text)",
  rejected: "var(--danger)",
  punished: "var(--danger)",
};

/** Carimbo que "bate" no cartão: cai grande, gira e assenta com tinta espalhando. */
export function Stamp({ kind }: { kind: StampKind | null }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          key={kind}
          aria-live="assertive"
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <span className="absolute inset-0 bg-background" style={{ opacity: 0.72 }} />
          {!reduced && (
            <motion.span
              aria-hidden
              className="absolute h-28 w-28 rounded-full border-4"
              style={{ borderColor: STAMP_TONE[kind] }}
              initial={{ scale: 0.4, opacity: 0.6 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 0.7, delay: 0.16, ease: "easeOut" }}
            />
          )}
          <motion.span
            className="relative select-none rounded-md border-[5px] px-5 py-2 font-black uppercase leading-none tracking-[0.14em]"
            style={{
              color: STAMP_TONE[kind],
              borderColor: STAMP_TONE[kind],
              fontSize: "clamp(1.4rem, 5vw, 2.4rem)",
              outline: `2px solid ${STAMP_TONE[kind]}`,
              outlineOffset: 3,
            }}
            initial={reduced ? { opacity: 0 } : { scale: 2.6, rotate: -28, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { scale: 1, rotate: -9, opacity: 1 }}
            transition={reduced ? { duration: 0.1 } : { type: "spring", stiffness: 520, damping: 17, mass: 0.9 }}
          >
            {t(`admin.stamp.${kind}`)}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------------------------------- "check" de lido */

const SPARKS = [0, 60, 120, 180, 240, 300];

/** Check que estoura com faíscas (usado ao marcar como lido). */
export function CheckPop({ show }: { show: boolean }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <span className="absolute inset-0 rounded-md bg-background" style={{ opacity: 0.6 }} />
          {!reduced &&
            SPARKS.map((deg) => (
              <motion.span
                key={deg}
                className="absolute h-1.5 w-1.5 rounded-sm bg-primary"
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{
                  x: Math.cos((deg * Math.PI) / 180) * 34,
                  y: Math.sin((deg * Math.PI) / 180) * 34,
                  scale: 0,
                  opacity: 0,
                }}
                transition={{ duration: 0.55, ease: "easeOut", delay: 0.08 }}
              />
            ))}
          <motion.span
            className="relative text-primary"
            initial={reduced ? { opacity: 0 } : { scale: 0, rotate: -60 }}
            animate={reduced ? { opacity: 1 } : { scale: [0, 1.3, 1], rotate: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <CheckCircle size={44} weight="fill" />
          </motion.span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------------------------------------- relógio */

function Digit({ d }: { d: string }) {
  const reduced = useReducedMotion();
  return (
    <span className="relative inline-block h-[1.15em] w-[0.62em] overflow-hidden text-center align-bottom">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={d}
          className="absolute inset-x-0 top-0"
          initial={reduced ? false : { y: "-100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 480, damping: 32 }}
        >
          {d}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Relógio de placar: cada dígito desce quando muda; os dois-pontos piscam. */
export function LiveClock() {
  const reduced = useReducedMotion();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return <span className="font-mono text-2xl font-bold tabular-nums sm:text-3xl">--:--:--</span>;
  const p = (n: number) => String(n).padStart(2, "0");
  const parts = [p(now.getHours()), p(now.getMinutes()), p(now.getSeconds())];
  return (
    <time
      dateTime={now.toISOString()}
      className="inline-flex items-end font-mono text-xl font-bold leading-none tabular-nums sm:text-3xl"
      aria-label={parts.join(":")}
    >
      {parts.map((part, i) => (
        <span key={i} className="inline-flex items-end">
          {i > 0 && (
            <motion.span
              aria-hidden
              className="px-[1px] text-primary"
              {...(reduced ? {} : { animate: { opacity: [1, 0.25, 1] }, transition: { repeat: Infinity, duration: 1 } })}
            >
              :
            </motion.span>
          )}
          <span aria-hidden className="inline-flex">
            {part.split("").map((c, j) => (
              <Digit key={j} d={c} />
            ))}
          </span>
        </span>
      ))}
    </time>
  );
}

/** Ponto "ao vivo" com onda saindo. */
export function LiveDot({ tone = "lime" }: { tone?: "lime" | "danger" }) {
  const reduced = useReducedMotion();
  const bg = tone === "danger" ? "bg-destructive" : "bg-primary";
  return (
    <span className="relative inline-flex h-2.5 w-2.5" aria-hidden>
      {!reduced && (
        <motion.span
          className={`absolute inset-0 rounded-full ${bg}`}
          animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: "easeOut" }}
        />
      )}
      <span className={`relative h-2.5 w-2.5 rounded-full ${bg}`} />
    </span>
  );
}
