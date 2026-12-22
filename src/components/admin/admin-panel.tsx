import { useEffect, useRef, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import {
  ArrowsLeftRight,
  Buildings,
  ClipboardText,
  Flag,
  Gauge,
  Lifebuoy,
  LockKey,
  Prohibit,
  ShieldWarning,
  Siren,
  Timer,
  Tray,
  UserFocus,
  UsersThree,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { Empty } from "@/components/classwars/ui";
import { StaffBadge } from "@/components/brand/brand";
import { profileOptions } from "@/lib/classwars-data";
import {
  dailySeries,
  greetingKey,
  inboxOptions,
  overviewOptions,
  staffRoleOptions,
  unreadCountOptions,
  type InboxItem,
  type Overview,
  type StaffRole,
} from "./api";
import { SchoolChangesQueue, SuggestionsQueue } from "./schools";
import { ReportsQueue, UserLookup } from "./moderation";
import { AuditLog, SupportQueue } from "./support";
import { AnimatedCount, Inbox, InboxBadge } from "./inbox";
import { LiveClock, LiveDot, Meter, MiniBars, QueryGate, Skeleton } from "./fx";
import { formatDate } from "./common";

export const ADMIN_TABS = [
  "caixa",
  "resumo",
  "escolas",
  "trocas",
  "denuncias",
  "suporte",
  "usuarios",
  "auditoria",
] as const;
export type AdminTab = (typeof ADMIN_TABS)[number];

const TAB_ICON: Record<AdminTab, PhosphorIcon> = {
  caixa: Tray,
  resumo: Gauge,
  escolas: Buildings,
  trocas: ArrowsLeftRight,
  denuncias: Flag,
  suporte: Lifebuoy,
  usuarios: UserFocus,
  auditoria: ClipboardText,
};

const route = getRouteApi("/_authenticated/admin");

export function AdminPanel() {
  const { t } = useTranslation();
  const { userId } = getRouteApi("/_authenticated").useRouteContext();
  const role = useQuery(staffRoleOptions(userId));
  if (role.isLoading)
    return (
      <main className="app-main cw-admin [display:flex] flex-col gap-4">
        <Skeleton rows={1} />
        <Skeleton rows={4} kind="tile" />
      </main>
    );
  if (!role.data)
    return (
      <main className="app-main">
        <Empty icon={<LockKey size={40} />}>{t("admin.forbidden")}</Empty>
      </main>
    );
  return (
    <MotionConfig reducedMotion="user">
      <Panel role={role.data} userId={userId} />
    </MotionConfig>
  );
}

function Panel({ role, userId }: { role: StaffRole; userId: string }) {
  const { t } = useTranslation();
  const { aba } = route.useSearch();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const tabs = ADMIN_TABS.filter((x) => x !== "auditoria" || role === "admin");
  const tab: AdminTab = aba && tabs.includes(aba) ? aba : "caixa";
  const unread = useQuery(unreadCountOptions()).data ?? 0;
  const ov = useQuery(overviewOptions()).data;
  const go = (v: string) =>
    void navigate({ to: "/admin", search: { aba: v as AdminTab }, replace: true });

  // Direção da transição: aba à direita entra pela direita.
  const prev = useRef(tab);
  const dir = tabs.indexOf(tab) >= tabs.indexOf(prev.current) ? 1 : -1;
  useEffect(() => {
    prev.current = tab;
  }, [tab]);

  // Atalhos: teclas 1–8 trocam de aba (fora de campos de texto).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable))
      )
        return;
      const n = Number(e.key);
      const next = tabs[n - 1];
      if (n >= 1 && next) go(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const badges: Partial<Record<AdminTab, { n: number; alert?: boolean }>> = {
    caixa: { n: unread },
    escolas: { n: ov?.suggestions ?? 0 },
    trocas: { n: ov?.school_changes ?? 0 },
    denuncias: { n: ov?.reported_users ?? 0, alert: (ov?.grave_reports ?? 0) > 0 },
    suporte: { n: ov?.tickets ?? 0 },
  };

  return (
    <main className="app-main cw-admin [display:flex] flex-col gap-4">
      <CommandHeader role={role} userId={userId} ov={ov} />
      <CommandTabs tabs={tabs} value={tab} onChange={go} badges={badges} />
      <p className="hidden font-mono text-[11px] text-muted-foreground sm:block">
        {t("admin.shortcuts", { n: tabs.length })}
      </p>
      <div className="relative w-full min-w-0">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={tab}
            custom={dir}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: 36 * dir }}
            animate={{ opacity: 1, x: 0 }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, x: -36 * dir, transition: { duration: 0.14 } }
            }
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="w-full min-w-0"
            role="tabpanel"
            aria-label={t(`admin.tabs.${tab}`)}
          >
            {tab === "caixa" && <Inbox onOpen={go} />}
            {tab === "resumo" && <OverviewTiles onOpen={go} />}
            {tab === "escolas" && <SuggestionsQueue />}
            {tab === "trocas" && <SchoolChangesQueue />}
            {tab === "denuncias" && <ReportsQueue role={role} />}
            {tab === "suporte" && <SupportQueue />}
            {tab === "usuarios" && <UserLookup role={role} />}
            {tab === "auditoria" && role === "admin" && <AuditLog />}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}

/* --------------------------------------------------------------- cabeçalho */

function CommandHeader({
  role,
  userId,
  ov,
}: {
  role: StaffRole;
  userId: string;
  ov: Overview | undefined;
}) {
  const { t, i18n } = useTranslation();
  const reduced = useReducedMotion();
  const profile = useQuery(profileOptions(userId)).data as
    { public_name?: string | null } | undefined;
  const first = (profile?.public_name ?? "").split(" ")[0] ?? "";
  const pending = ov ? ov.suggestions + ov.school_changes + ov.reported_users + ov.tickets : null;
  const grave = ov?.grave_reports ?? 0;
  const today = new Date().toLocaleDateString(i18n.language === "en" ? "en-US" : "pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
  const words = t("admin.command").split(" ");
  return (
    <header className="relative w-full overflow-hidden rounded-md border border-border bg-card p-4 sm:p-5">
      {/* faixa de placar correndo no topo */}
      {!reduced && (
        <motion.span
          aria-hidden
          className="absolute left-0 top-0 h-[3px] w-1/4 bg-primary"
          animate={{ x: ["-100%", "400%"] }}
          transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
        />
      )}
      <div className="[display:flex] items-center justify-between gap-3">
        <p className="[display:flex] min-w-0 flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <LiveDot tone={grave ? "danger" : "lime"} />
          {t("admin.live")} · {t(`admin.roles.${role}`)}
        </p>
        <div className="[display:flex] shrink-0 items-center gap-3">
          <span className="hidden font-mono text-[11px] uppercase tracking-widest text-muted-foreground sm:inline">
            {today}
          </span>
          <LiveClock />
        </div>
      </div>
      <div className="min-w-0">
        <motion.p
          className="mt-2 text-sm text-muted-foreground"
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          {t(`admin.greeting.${greetingKey()}`, { name: first })}
        </motion.p>
        <h1 className="display mt-1 [display:flex] flex-wrap items-center gap-x-3 gap-y-1 leading-none">
          {words.map((w, i) => (
            <motion.span
              key={i}
              className="inline-block"
              initial={reduced ? false : { opacity: 0, y: 18, rotate: -4 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 22, delay: 0.1 + i * 0.08 }}
            >
              {w}
            </motion.span>
          ))}
          <InboxBadge />
        </h1>
        <motion.div
          className="mt-3 [display:flex] flex-wrap items-center gap-2"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
        >
          <StaffBadge size={26} />
          {pending !== null && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${grave ? "border-destructive text-destructive" : "border-border text-muted-foreground"}`}
            >
              {grave ? <Siren size={14} weight="fill" /> : <Timer size={14} />}
              {grave
                ? t("admin.attention.grave", { count: grave })
                : pending
                  ? t("admin.attention.pending", { count: pending })
                  : t("admin.attention.clear")}
            </span>
          )}
        </motion.div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------- abas */

function CommandTabs({
  tabs,
  value,
  onChange,
  badges,
}: {
  tabs: AdminTab[];
  value: AdminTab;
  onChange: (v: string) => void;
  badges: Partial<Record<AdminTab, { n: number; alert?: boolean }>>;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const refs = useRef<Partial<Record<AdminTab, HTMLButtonElement | null>>>({});
  useEffect(() => {
    refs.current[value]?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: reduced ? "auto" : "smooth",
    });
  }, [value, reduced]);
  return (
    <div className="w-full max-w-full overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
      <div
        role="tablist"
        aria-label={t("admin.title")}
        className="[display:flex] w-max gap-1 rounded-md border border-border bg-card p-1"
      >
        {tabs.map((v, i) => {
          const on = v === value;
          const Icon = TAB_ICON[v];
          const b = badges[v];
          return (
            <motion.button
              key={v}
              ref={(el) => {
                refs.current[v] = el;
              }}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(v)}
              whileTap={{ scale: 0.92 }}
              initial={reduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i }}
              className={`relative inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded px-3 text-sm font-semibold transition-colors ${on ? "" : "text-muted-foreground hover:text-foreground"}`}
              style={on ? { color: "var(--on-lime)" } : {}}
            >
              {on && (
                <motion.span
                  layoutId="admin-tab"
                  aria-hidden
                  className="absolute inset-0 rounded bg-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 36 }}
                />
              )}
              <motion.span
                className="relative"
                animate={
                  on && !reduced ? { y: [0, -4, 0], rotate: [0, -10, 0] } : { y: 0, rotate: 0 }
                }
                transition={{ duration: 0.4 }}
              >
                <Icon size={18} weight={on ? "fill" : "regular"} />
              </motion.span>
              <span className="relative">{t(`admin.tabs.${v}`)}</span>
              <AnimatePresence>
                {b && b.n > 0 && (
                  <motion.span
                    key={b.n}
                    initial={reduced ? false : { scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={{ type: "spring", stiffness: 600, damping: 18 }}
                    className={`relative min-w-5 rounded-full px-1.5 text-center font-mono text-[10px] font-bold ${
                      b.alert ? "bg-destructive" : on ? "bg-background" : "bg-secondary"
                    }`}
                    style={{ color: b.alert ? "var(--text)" : on ? "var(--text)" : undefined }}
                  >
                    {b.n >= 99 ? "99+" : b.n}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ resumo */

type TileDef = {
  key: keyof Overview;
  tab: AdminTab;
  icon: PhosphorIcon;
  alert?: boolean;
  series?: (i: InboxItem) => boolean;
};

function OverviewTiles({ onOpen }: { onOpen: (tab: string) => void }) {
  const { t } = useTranslation();
  const q = useQuery(overviewOptions());
  const inbox = useQuery(inboxOptions());
  const reduced = useReducedMotion();
  const d = q.data;
  const items = inbox.data ?? [];
  const tiles: TileDef[] = d
    ? [
        {
          key: "grave_reports",
          tab: "denuncias",
          icon: Siren,
          alert: d.grave_reports > 0,
          series: (i) => i.kind === "report" && i.grave,
        },
        { key: "preventive", tab: "denuncias", icon: ShieldWarning, alert: d.preventive > 0 },
        { key: "reported_users", tab: "denuncias", icon: Flag, series: (i) => i.kind === "report" },
        {
          key: "suggestions",
          tab: "escolas",
          icon: Buildings,
          series: (i) => i.kind === "suggestion",
        },
        {
          key: "school_changes",
          tab: "trocas",
          icon: ArrowsLeftRight,
          series: (i) => i.kind === "school_change",
        },
        {
          key: "tickets",
          tab: "suporte",
          icon: Lifebuoy,
          series: (i) => i.kind === "ticket" || i.kind === "ticket_reply",
        },
        { key: "suspended", tab: "usuarios", icon: Timer },
        { key: "banned", tab: "usuarios", icon: Prohibit },
      ]
    : [];
  const meterMax = d ? Math.max(1, d.reported_users, d.suspended, d.banned, d.preventive) : 1;
  return (
    <QueryGate q={q} area={t("admin.tabs.resumo")} rows={8} kind="tile">
      {d && (
        <section className="[display:flex] w-full flex-col items-stretch gap-4 text-left">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tiles.map((tile, i) => {
              const v = Number(d[tile.key] ?? 0);
              const Icon = tile.icon;
              const series =
                tile.series && inbox.data ? dailySeries(items.filter(tile.series)) : null;
              return (
                <motion.button
                  key={tile.key}
                  type="button"
                  onClick={() => onOpen(tile.tab)}
                  initial={reduced ? false : { opacity: 0, y: 20, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 480, damping: 28, delay: i * 0.05 }}
                  className={`group relative [display:flex] min-h-[132px] flex-col justify-between gap-2 overflow-hidden rounded-md border bg-card p-3 text-left transition-colors ${
                    tile.alert ? "border-destructive" : "border-border hover:border-foreground/40"
                  }`}
                >
                  {tile.alert && !reduced && (
                    <motion.span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-md border-2 border-destructive"
                      animate={{ opacity: [0.9, 0, 0.9], scale: [1, 1.04, 1] }}
                      transition={{ repeat: Infinity, duration: 1.6 }}
                    />
                  )}
                  <span className="[display:flex] items-center justify-between gap-2">
                    <span
                      className={
                        tile.alert
                          ? "text-destructive"
                          : v > 0
                            ? "text-primary"
                            : "text-muted-foreground"
                      }
                    >
                      <motion.span
                        className="inline-block"
                        whileHover={{ rotate: [0, -14, 14, 0] }}
                      >
                        <Icon size={22} weight={v > 0 ? "fill" : "regular"} />
                      </motion.span>
                    </span>
                    {tile.alert && <LiveDot tone="danger" />}
                  </span>
                  <span
                    className={`block font-mono text-4xl font-bold leading-none tabular-nums ${tile.alert ? "text-destructive" : v > 0 ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    <AnimatedCount value={v} />
                  </span>
                  <span className="[display:flex] items-end justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground">
                      {t(`admin.overview.${tile.key}`)}
                    </span>
                  </span>
                  {series ? (
                    <MiniBars
                      values={series}
                      alert={!!tile.alert}
                      label={t("admin.overview.barsLabel", {
                        label: t(`admin.overview.${tile.key}`),
                      })}
                    />
                  ) : (
                    <Meter value={v} max={meterMax} />
                  )}
                </motion.button>
              );
            })}
          </div>
          <p className="font-mono text-[11px] text-muted-foreground">
            {t("admin.overview.barsHelp")}
          </p>
          <LatestStrip items={items.slice(0, 5)} onOpen={onOpen} loading={inbox.isLoading} />
          <p className="[display:flex] items-center gap-2 font-mono text-xs text-muted-foreground">
            <UsersThree size={14} />
            {t("admin.overview.catalog", {
              schools: Number(d.schools ?? 0).toLocaleString("pt-BR"),
              cities: Number(d.cities ?? 0).toLocaleString("pt-BR"),
            })}
          </p>
        </section>
      )}
    </QueryGate>
  );
}

/** As últimas chegadas da caixa, como um placar de ginásio. */
function LatestStrip({
  items,
  onOpen,
  loading,
}: {
  items: InboxItem[];
  onOpen: (tab: string) => void;
  loading: boolean;
}): ReactNode {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  if (loading) return <Skeleton rows={1} />;
  if (!items.length) return null;
  return (
    <div className="w-full rounded-md border border-border bg-card p-3">
      <p className="mb-2 [display:flex] items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        <LiveDot /> {t("admin.overview.latest")}
      </p>
      <ol className="[display:flex] min-w-0 flex-col">
        {items.map((i, n) => (
          <motion.li
            key={i.kind + i.id}
            initial={reduced ? false : { opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + n * 0.07, type: "spring", stiffness: 420, damping: 30 }}
          >
            <button
              type="button"
              onClick={() => onOpen("caixa")}
              className="[display:flex] w-full min-w-0 items-center justify-start gap-2 border-t border-border py-1.5 text-left text-sm transition-colors hover:text-primary"
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${i.grave ? "bg-destructive" : i.read ? "bg-secondary" : "bg-primary"}`}
              />
              <span className="hidden shrink-0 text-xs font-bold uppercase tracking-wide sm:inline">
                {t(`admin.inbox.kinds.${i.kind}`)}
              </span>
              <span className="min-w-0 flex-1 truncate text-left text-muted-foreground">
                {i.kind === "report"
                  ? t("admin.inbox.reportTitle", {
                      reason: t(`admin.reasons.${i.title ?? "outro"}`, {
                        defaultValue: i.title ?? "",
                      }),
                      who: i.target_code ?? "?",
                    })
                  : (i.title ?? "—")}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                {formatDate(i.created_at)}
              </span>
            </button>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
