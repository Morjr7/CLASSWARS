import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { errorKey } from "./api";

export function formatDate(iso: string | null | undefined, withTime = true) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("pt-BR", withTime ? { dateStyle: "short", timeStyle: "short" } : { dateStyle: "short" });
}

/** Bloco animado de lista: entra deslizando, cada item com um pequeno atraso. */
export function Row({ children, index = 0, tone = "default" }: { children: ReactNode; index?: number; tone?: "default" | "high" | "medium" }) {
  const reduced = useReducedMotion();
  const border = tone === "high" ? "border-l-destructive" : tone === "medium" ? "border-l-primary" : "border-l-border";
  return (
    <motion.article
      layout
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      {...(reduced ? {} : { exit: { opacity: 0, x: -24 } })}
      transition={{ type: "spring", stiffness: 420, damping: 34, delay: Math.min(index, 10) * 0.03 }}
      className={`w-full rounded-md border border-border border-l-4 ${border} bg-card p-3 text-left sm:p-4`}
    >
      {children}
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
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide ${cls}`}>{children}</span>;
}

/** Botão de ação do painel: compacto, com "pulo" ao clicar e estado de carregamento. */
export function ActionButton({
  children,
  onClick,
  tone = "default",
  disabled,
  title,
}: {
  children: ReactNode;
  onClick: () => Promise<unknown> | void;
  tone?: "default" | "primary" | "danger";
  disabled?: boolean;
  title?: string;
}) {
  const [busy, setBusy] = useState(false);
  const reduced = useReducedMotion();
  const cls =
    tone === "primary"
      ? "bg-primary text-primary-foreground border-primary hover:brightness-95"
      : tone === "danger"
        ? "border-destructive text-destructive hover:bg-destructive hover:text-foreground"
        : "border-border text-foreground hover:border-foreground";
  return (
    <motion.button
      type="button"
      {...(title ? { title } : {})}
      {...(reduced ? {} : { whileTap: { scale: 0.92 }, whileHover: { y: -1 } })}
      disabled={!!disabled || busy}
      style={tone === "primary" ? { color: "var(--on-lime)" } : tone === "danger" ? { color: "var(--danger)" } : {}}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onClick();
        } finally {
          setBusy(false);
        }
      }}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${cls}`}
    >
      {busy ? <span className="font-mono">…</span> : children}
    </motion.button>
  );
}

/** Executa uma ação, mostra o resultado e recarrega as listas do painel. */
export function useRun() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  return async (fn: () => Promise<unknown>, okKey = "admin.common.done") => {
    try {
      await fn();
      toast.success(t(okKey));
      await qc.invalidateQueries({ queryKey: ["admin"] });
      return true;
    } catch (e) {
      toast.error(t(`admin.errors.${errorKey(e instanceof Error ? e.message : String(e))}`));
      return false;
    }
  };
}

export function StatusFilter({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="flex w-full flex-wrap gap-1.5" role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          style={o.value === value ? { color: "var(--on-lime)" } : {}}
          className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
            o.value === value ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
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
        className="mt-1 block w-full rounded-md border border-border bg-background p-2 text-sm normal-case tracking-normal text-foreground outline-none focus:border-primary"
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
        className="mt-1 block w-full rounded-md border border-border bg-background px-2 py-2 text-sm normal-case tracking-normal text-foreground outline-none focus:border-primary"
      />
    </label>
  );
}
