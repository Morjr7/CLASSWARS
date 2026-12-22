import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Check } from "@phosphor-icons/react";
import { errorKey } from "./api";
import { Stamp, type StampKind } from "./fx";

export function formatDate(iso: string | null | undefined, withTime = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", withTime ? { dateStyle: "short", timeStyle: "short" } : { dateStyle: "short" });
}

/** Bloco animado de lista: entra em cascata, sai deslizando; aceita carimbo por cima. */
export function Row({
  children,
  index = 0,
  tone = "default",
  stamp = null,
}: {
  children: ReactNode;
  index?: number;
  tone?: "default" | "high" | "medium";
  stamp?: StampKind | null;
}) {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  const border = tone === "high" ? "border-l-destructive" : tone === "medium" ? "border-l-primary" : "border-l-border";
  const [shown, setShown] = useState<StampKind | null>(null);
  useEffect(() => {
    setShown(stamp);
    if (!stamp) return;
    // O carimbo "bate": o cartão afunda e treme um pouco; depois some sozinho.
    if (!reduced) void controls.start({ scale: [1, 0.97, 1.01, 1], rotate: [0, -0.6, 0.4, 0], transition: { duration: 0.42, delay: 0.1 } });
    const id = window.setTimeout(() => setShown(null), 1800);
    return () => window.clearTimeout(id);
  }, [stamp, reduced, controls]);
  return (
    <motion.article
      layout
      initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      {...(reduced ? {} : { exit: { opacity: 0, x: 80, scale: 0.96, transition: { duration: 0.28 } } })}
      transition={{ type: "spring", stiffness: 420, damping: 34, delay: Math.min(index, 10) * 0.045 }}
      className="w-full"
    >
      <motion.div
        animate={controls}
        className={`relative w-full ${shown ? "overflow-hidden" : ""} rounded-md border border-border border-l-4 ${border} bg-card p-3 text-left transition-colors hover:border-foreground/30 sm:p-4`}
      >
        {children}
        <Stamp kind={shown} />
      </motion.div>
    </motion.article>
  );
}

export function Pill({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "lime" | "danger" }) {
  const cls =
    tone === "lime"
      ? "bg-primary text-primary-foreground"
      : tone === "danger"
        ? "border border-destructive text-destructive"
        : "border border-border text-muted-foreground";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide ${cls}`}
      style={tone === "lime" ? { color: "var(--on-lime)" } : {}}
    >
      {children}
    </span>
  );
}

/** Três pontinhos pulando (carregando dentro do botão). */
export function BusyDots() {
  const reduced = useReducedMotion();
  return (
    <span className="inline-flex items-center gap-1" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-current"
          {...(reduced ? {} : { animate: { y: [0, -4, 0] }, transition: { repeat: Infinity, duration: 0.6, delay: i * 0.12 } })}
        />
      ))}
    </span>
  );
}

const CONFIRM_MS = 3500;

/**
 * Botão de ação do painel: "pulo" ao clicar, pontinhos enquanto trabalha, check quando dá certo.
 * Com `confirm`, o primeiro clique arma o botão (treme, mostra a pergunta e uma barra de tempo);
 * só o segundo clique executa. Se ninguém confirmar, ele desarma sozinho.
 */
export function ActionButton({
  children,
  onClick,
  tone = "default",
  disabled,
  title,
  confirm,
}: {
  children: ReactNode;
  onClick: () => Promise<unknown> | void;
  tone?: "default" | "primary" | "danger";
  disabled?: boolean;
  title?: string;
  confirm?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState(false);
  const [ok, setOk] = useState(false);
  const reduced = useReducedMotion();
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!armed) return;
    timer.current = window.setTimeout(() => setArmed(false), CONFIRM_MS);
    return () => window.clearTimeout(timer.current);
  }, [armed]);
  useEffect(() => {
    if (disabled) setArmed(false);
  }, [disabled]);

  const armedTone = armed ? (tone === "primary" ? "primary" : "danger") : tone;
  const cls =
    armedTone === "primary"
      ? "bg-primary text-primary-foreground border-primary hover:brightness-95"
      : armedTone === "danger"
        ? armed
          ? "border-destructive bg-destructive"
          : "border-destructive text-destructive hover:bg-destructive hover:text-foreground"
        : "border-border text-foreground hover:border-foreground";
  const color =
    armedTone === "primary" ? "var(--on-lime)" : armedTone === "danger" ? (armed ? "var(--text)" : "var(--danger)") : undefined;

  async function exec() {
    setArmed(false);
    setBusy(true);
    try {
      const r = await onClick();
      if (r === true) {
        setOk(true);
        window.setTimeout(() => setOk(false), 900);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.button
      type="button"
      layout={!reduced}
      {...(title ? { title } : {})}
      {...(reduced ? {} : { whileTap: { scale: 0.9 }, whileHover: { y: -2 } })}
      animate={armed && !reduced ? { x: [0, -4, 4, -2, 2, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      disabled={!!disabled || busy}
      style={color ? { color } : {}}
      aria-busy={busy}
      onClick={() => {
        if (confirm && !armed) setArmed(true);
        else void exec();
      }}
      onBlur={() => setArmed(false)}
      className={`relative inline-flex min-h-9 items-center gap-1.5 overflow-hidden rounded-md border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${cls}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={busy ? "busy" : ok ? "ok" : armed ? "armed" : "idle"}
          className="inline-flex items-center gap-1.5"
          initial={reduced ? false : { y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: -14, opacity: 0 }}
          transition={{ type: "spring", stiffness: 600, damping: 32 }}
        >
          {busy ? (
            <BusyDots />
          ) : ok ? (
            <motion.span initial={reduced ? false : { scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}>
              <Check size={16} weight="bold" />
            </motion.span>
          ) : armed ? (
            <>{confirm}</>
          ) : (
            children
          )}
        </motion.span>
      </AnimatePresence>
      {armed && (
        <motion.span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-current"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: reduced ? 0 : CONFIRM_MS / 1000, ease: "linear" }}
        />
      )}
    </motion.button>
  );
}

/**
 * Executa uma ação, mostra o resultado e recarrega as listas do painel.
 * `onSuccess` roda antes de recarregar (ex.: bater o carimbo); a lista espera o carimbo assentar.
 */
export function useRun() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const reduced = useReducedMotion();
  return async (fn: () => Promise<unknown>, okKey = "admin.common.done", onSuccess?: () => void) => {
    try {
      await fn();
      toast.success(t(okKey));
      if (onSuccess) {
        onSuccess();
        await new Promise((r) => window.setTimeout(r, reduced ? 250 : 1100));
      }
      await qc.invalidateQueries({ queryKey: ["admin"] });
      return true;
    } catch (e) {
      toast.error(t(`admin.errors.${errorKey(e instanceof Error ? e.message : String(e))}`));
      return false;
    }
  };
}

/** Filtros em pílula com o indicador verde deslizando até o escolhido. */
export function StatusFilter({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; count?: number }[];
}) {
  const uid = useId();
  const reduced = useReducedMotion();
  return (
    <div className="[display:flex] w-full flex-wrap gap-1.5" role="group">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <motion.button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            {...(reduced ? {} : { whileTap: { scale: 0.92 } })}
            className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              on ? "border-primary" : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            }`}
            style={on ? { color: "var(--on-lime)" } : {}}
          >
            {on && (
              <motion.span
                layoutId={`filter-${uid}`}
                aria-hidden
                className="absolute inset-0 rounded-full bg-primary"
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 36 }}
              />
            )}
            <span className="relative">{o.label}</span>
            {o.count !== undefined && (
              <motion.span
                key={o.count}
                initial={reduced ? false : { scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`relative rounded-full px-1.5 font-mono text-[10px] ${on ? "bg-background text-foreground" : "bg-secondary"}`}
              >
                {o.count}
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

export function TextBox({ value, onChange, placeholder, rows = 2, label }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; label: string }) {
  return (
    <label className="block w-full text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {label}
      <textarea
        value={value}
        rows={rows}
        maxLength={2000}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full rounded-md border border-border bg-background p-2 text-sm normal-case tracking-normal text-foreground outline-none transition-colors focus:border-primary"
      />
    </label>
  );
}

export function TextInput({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string }) {
  return (
    <label className="block w-full text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {label}
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block w-full rounded-md border border-border bg-background px-2 py-2 text-sm normal-case tracking-normal text-foreground outline-none transition-colors focus:border-primary"
      />
    </label>
  );
}

/** Painel que abre/fecha com altura animada só por transform (escala vertical + opacidade). */
export function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={reduced ? false : { opacity: 0, y: -10, scaleY: 0.92 }}
          animate={{ opacity: 1, y: 0, scaleY: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scaleY: 0.96, transition: { duration: 0.15 } }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          style={{ transformOrigin: "top" }}
          className="w-full text-left"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
