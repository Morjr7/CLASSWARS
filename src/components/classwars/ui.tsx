import { ThemeSwitch as NewThemeSwitch } from "@/components/layout/ThemeSwitch";
import { useId, useState, useEffect, type ReactNode, type ButtonHTMLAttributes } from "react";
import { motion, useReducedMotion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { X, ArrowRight, Moon, Sun, WarningCircle, CheckCircle } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { EmptyMascot } from "@/components/brand/empty-mascot";
import "./pages.css";
import { Skeleton, SkeletonList } from "@/components/fx";
export function Button({
  children,
  variant = "",
  loading = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; loading?: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`btn ${variant} ${props.className ?? ""}`}
      aria-busy={loading}
    >
      {loading ? (
        <span className="loading-dots" aria-label={t("common.loading")}>
          <i />
          <i />
          <i />
        </span>
      ) : (
        children
      )}
    </button>
  );
}
export function Tabs({
  options,
  value,
  onChange,
  highlight = false,
  label,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  highlight?: boolean;
  label: string;
}) {
  const uid = useId();
  const reduced = useReducedMotion();
  return (
    <div className={`tabs ${highlight ? "highlight" : ""}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.value === value && (
            <motion.div
              className="tab-active"
              layoutId={`tab-${uid}`}
              transition={
                reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 30 }
              }
            />
          )}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
export function ProgressBar({
  value = 0,
  max = 100,
  variant = "xp",
  segments = 10,
}: {
  value?: number;
  max?: number;
  variant?: "xp" | "segmented" | "indeterminate" | "warning" | "danger";
  segments?: number;
}) {
  const { t } = useTranslation();
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-label={t("common.xp", { xp: value, max })}
      aria-valuemin={0}
      aria-valuemax={max}
      {...(variant === "indeterminate" ? {} : { "aria-valuenow": value })}
      className={`progress ${variant}`}
    >
      {variant === "segmented" ? (
        Array.from({ length: segments }, (_, i) => (
          <i key={i} className={i < Math.ceil((pct / 100) * segments) ? "on" : ""} />
        ))
      ) : (
        <GrowFill pct={pct} indeterminate={variant === "indeterminate"} />
      )}
    </div>
  );
}
function GrowFill({ pct, indeterminate }: { pct: number; indeterminate: boolean }) {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const [glow, setGlow] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(pct));
    setGlow(true);
    const off = setTimeout(() => setGlow(false), 1400);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(off);
    };
  }, [pct]);
  return (
    <div
      className="progress-fill"
      data-glow={glow ? "1" : undefined}
      style={
        indeterminate
          ? {}
          : {
              width: "100%",
              transform: `scaleX(${(reduced ? pct : w) / 100})`,
              transformOrigin: "left",
            }
      }
    />
  );
}
export function ScoreNumber({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(value);
  useEffect(() => {
    if (reduced) {
      setN(value);
      return;
    }
    let frame = 0;
    let start: number | undefined;
    function tick(time: number) {
      start ??= time;
      const p = Math.min(1, (time - start) / 600);
      setN(Math.round(value * p));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return <span className="score-number">{n.toLocaleString("pt-BR")}</span>;
}
export function RankPosition({ value }: { value: number }) {
  return (
    <span className="rank-position" data-rank={value}>
      {String(value).padStart(2, "0")}
    </span>
  );
}
export function RatingDelta({ value }: { value: number }) {
  return (
    <span className={`rating-delta ${value < 0 ? "negative" : ""}`}>
      {value < 0 ? "↘" : "↗"} {value > 0 ? "+" : ""}
      {value}
    </span>
  );
}
export function Empty({
  icon,
  children,
  action,
  pose = "search",
}: {
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  pose?: "search" | "sleep" | "wave";
}) {
  return (
    <div className="empty">
      <span className="empty-art" aria-hidden="true">
        <span className="pg-empty-stars">
          <b />
          <b />
          <b />
        </span>
        <EmptyMascot pose={pose} />
        {icon && <span className="empty-kind">{icon}</span>}
      </span>
      <p>{children}</p>
      {action}
    </div>
  );
}
export function Field({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label>
        {label}
        {children}
      </label>
      {help && <p className="help">{help}</p>}
      {error && (
        <p className="error-text" role="alert">
          <WarningCircle size={17} />
          {error}
        </p>
      )}
    </div>
  );
}
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay" />
        <Dialog.Content
          className="sheet-content"
          aria-describedby={description ? undefined : undefined}
        >
          <Dialog.Title className="sheet-title display">{title}</Dialog.Title>
          <Dialog.Description className={description ? "muted" : "sr-only"}>
            {description ?? title}
          </Dialog.Description>
          <Dialog.Close className="sheet-close" aria-label={t("common.close")}>
            <X size={22} />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  // "touched" evita a animação de desligar na primeira pintura; "pulse" reinicia o estouro a cada toque.
  const [pulse, setPulse] = useState(0);
  return (
    <button
      className="toggle pg-toggle"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-touched={pulse ? "1" : undefined}
      onClick={() => {
        setPulse((n) => n + 1);
        onChange(!checked);
      }}
    >
      <i />
      {pulse > 0 && <span className="pg-toggle-burst" key={pulse} aria-hidden="true" />}
    </button>
  );
}
/** Grade de avatares: entra em cascata e o escolhido dá um pulo. */
export function AvatarPicker({
  value,
  onChange,
  count = 12,
}: {
  value: string;
  onChange: (id: string) => void;
  count?: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="avatar-grid pg-avatars">
      {Array.from({ length: count }, (_, i) => {
        const id = `avatar-${String(i + 1).padStart(2, "0")}`;
        return (
          <button
            type="button"
            className="avatar-choice"
            key={id}
            style={{ ["--i" as string]: i }}
            aria-pressed={id === value}
            aria-label={t("common.avatar", { n: i + 1 })}
            onClick={() => onChange(id)}
          >
            <img src={`/avatars/${id}.svg`} alt={t("common.avatar", { n: i + 1 })} />
            {value === id && <CheckCircle className="check" size={22} weight="fill" />}
          </button>
        );
      })}
    </div>
  );
}
/** Mantido por compatibilidade: usa o interruptor novo, com animação de pixels. */
export function ThemeSwitch({ light, onChange }: { light: boolean; onChange: () => void }) {
  return <NewThemeSwitch light={light} onChange={() => onChange()} />;
}

export function Loading() {
  const { t } = useTranslation();
  return (
    <div className="app-main stack" aria-label={t("common.loading")}>
      <div className="load-line" />
      <Skeleton h={90} radius={10} />
      <SkeletonList rows={4} label={t("common.loading")} />
    </div>
  );
}
export function ErrorState({ retry }: { retry: () => void }) {
  const { t } = useTranslation();
  return (
    <Empty
      icon={<WarningCircle size={40} />}
      action={<Button onClick={retry}>{t("common.retry")}</Button>}
    >
      {t("common.error")}
    </Empty>
  );
}
export async function copyCode(code: string, t: (key: string) => string) {
  try {
    await navigator.clipboard.writeText(code);
    toast.success(t("common.copied"));
  } catch {
    toast.error(t("common.error"));
  }
}
export function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="var(--google-blue)"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="var(--google-green)"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="var(--google-yellow)"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="var(--google-red)"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

/** Confete + camisa: celebração do fim do cadastro ("vestiu a camisa"). */
export function Celebration({ title, subtitle }: { title: string; subtitle?: string }) {
  const reduced = useReducedMotion();
  return (
    <div className="cw-celebrate" role="status">
      {!reduced &&
        Array.from({ length: 44 }, (_, i) => (
          <i
            key={i}
            className="cw-confetti"
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${0.25 + (i % 11) * 0.06}s`,
              animationDuration: `${1.6 + (i % 5) * 0.25}s`,
              width: i % 4 === 0 ? 12 : 7,
              background: i % 3 === 0 ? "var(--lime, #c6ff3d)" : i % 3 === 1 ? "#fff" : "#111",
            }}
          />
        ))}
      <svg
        viewBox="0 0 120 110"
        width="150"
        height="138"
        className="cw-jersey-drop"
        aria-hidden="true"
      >
        <path
          d="M38 6 20 12 4 34l16 12 8-8v66h64V38l8 8 16-12-16-22-18-6c-2 8-10 14-22 14S40 14 38 6z"
          fill="#111"
          stroke="var(--lime, #c6ff3d)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <text
          x="60"
          y="76"
          textAnchor="middle"
          fontSize="30"
          fontWeight="900"
          fill="var(--lime, #c6ff3d)"
        >
          CW
        </text>
      </svg>
      <strong>{title}</strong>
      {subtitle && <p className="help">{subtitle}</p>}
    </div>
  );
}
