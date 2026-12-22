import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { LockKey } from "@phosphor-icons/react";
import { Empty, Loading, Tabs } from "@/components/classwars/ui";
import {
  overviewOptions,
  staffRoleOptions,
  unreadCountOptions,
  type Overview,
  type StaffRole,
} from "./api";
import { SchoolChangesQueue, SuggestionsQueue } from "./schools";
import { ReportsQueue, UserLookup } from "./moderation";
import { AuditLog, SupportQueue } from "./support";
import { AnimatedCount, Inbox, InboxBadge } from "./inbox";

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

const route = getRouteApi("/_authenticated/admin");

export function AdminPanel() {
  const { t } = useTranslation();
  const { userId } = getRouteApi("/_authenticated").useRouteContext();
  const role = useQuery(staffRoleOptions(userId));
  if (role.isLoading) return <Loading />;
  if (!role.data)
    return (
      <main className="app-main">
        <Empty icon={<LockKey size={44} />}>{t("admin.forbidden")}</Empty>
      </main>
    );
  return <Panel role={role.data} />;
}

function Panel({ role }: { role: StaffRole }) {
  const { t } = useTranslation();
  const { aba } = route.useSearch();
  const navigate = useNavigate();
  const tabs = ADMIN_TABS.filter((x) => x !== "auditoria" || role === "admin");
  const tab: AdminTab = aba && tabs.includes(aba) ? aba : "caixa";
  const unread = useQuery(unreadCountOptions()).data ?? 0;
  const go = (v: string) =>
    void navigate({ to: "/admin", search: { aba: v as AdminTab }, replace: true });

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

  return (
    <main className="app-main cw-admin flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {t(`admin.roles.${role}`)}
          </p>
          <h1 className="display flex items-center gap-2">
            {t("admin.title")} <InboxBadge />
          </h1>
        </div>
        <p className="hidden font-mono text-[11px] text-muted-foreground sm:block">
          {t("admin.shortcuts", { n: tabs.length })}
        </p>
      </header>
      <div className="w-full max-w-full overflow-x-auto">
        <Tabs
          value={tab}
          onChange={go}
          label={t("admin.title")}
          options={tabs.map((v) => ({
            value: v,
            label:
              v === "caixa" && unread
                ? `${t("admin.tabs.caixa")} · ${unread >= 99 ? "99+" : unread}`
                : t(`admin.tabs.${v}`),
          }))}
        />
      </div>
      {tab === "caixa" && <Inbox onOpen={go} />}
      {tab === "resumo" && <OverviewTiles onOpen={go} />}
      {tab === "escolas" && <SuggestionsQueue />}
      {tab === "trocas" && <SchoolChangesQueue />}
      {tab === "denuncias" && <ReportsQueue role={role} />}
      {tab === "suporte" && <SupportQueue />}
      {tab === "usuarios" && <UserLookup role={role} />}
      {tab === "auditoria" && role === "admin" && <AuditLog />}
    </main>
  );
}

function OverviewTiles({ onOpen }: { onOpen: (tab: string) => void }) {
  const { t } = useTranslation();
  const q = useQuery(overviewOptions());
  const reduced = useReducedMotion();
  if (q.isLoading) return <div className="skeleton" />;
  if (q.error || !q.data) return <p className="error-text">{t("common.error")}</p>;
  const d: Overview = q.data;
  const tiles: { key: keyof Overview; tab: AdminTab; alert?: boolean }[] = [
    { key: "grave_reports", tab: "denuncias", alert: d.grave_reports > 0 },
    { key: "preventive", tab: "denuncias", alert: d.preventive > 0 },
    { key: "reported_users", tab: "denuncias" },
    { key: "suggestions", tab: "escolas" },
    { key: "school_changes", tab: "trocas" },
    { key: "tickets", tab: "suporte" },
    { key: "suspended", tab: "usuarios" },
    { key: "banned", tab: "usuarios" },
  ];
  return (
    <section className="flex w-full flex-col items-stretch gap-3 text-left">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((tile, i) => (
          <motion.button
            key={tile.key}
            type="button"
            onClick={() => onOpen(tile.tab)}
            initial={reduced ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            {...(reduced ? {} : { whileHover: { y: -3 }, whileTap: { scale: 0.95 } })}
            transition={{ type: "spring", stiffness: 500, damping: 30, delay: i * 0.04 }}
            className={`rounded-md border p-3 text-left ${tile.alert ? "border-destructive" : "border-border"} bg-card`}
          >
            <span
              className={`block font-mono text-3xl font-bold ${tile.alert ? "text-destructive" : Number(d[tile.key]) > 0 ? "text-primary" : ""}`}
            >
              <AnimatedCount value={Number(d[tile.key])} />
            </span>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t(`admin.overview.${tile.key}`)}
            </span>
          </motion.button>
        ))}
      </div>
      <p className="font-mono text-xs text-muted-foreground">
        {t("admin.overview.catalog", {
          schools: Number(d.schools ?? 0).toLocaleString("pt-BR"),
          cities: Number(d.cities ?? 0).toLocaleString("pt-BR"),
        })}
      </p>
    </section>
  );
}
