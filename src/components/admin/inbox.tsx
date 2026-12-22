// Caixa de entrada do painel: tudo o que as pessoas mandam (suporte, réplicas, denúncias,
// sugestões de escola, pedidos de troca) numa linha do tempo, com lido/não lido por pessoa.
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import {
  ArrowSquareOut,
  ArrowsLeftRight,
  Buildings,
  ChatCircleText,
  Check,
  Checks,
  Flag,
  Lifebuoy,
  Tray,
} from "@phosphor-icons/react";
import { Empty } from "@/components/classwars/ui";
import {
  adminApi,
  filterInbox,
  groupByDay,
  inboxOptions,
  inboxTab,
  unreadCountOptions,
  type InboxFilter,
  type InboxItem,
  type InboxKind,
} from "./api";
import { ActionButton, Pill, StatusFilter, formatDate } from "./common";
import { CheckPop, LiveDot, QueryGate } from "./fx";

const ICON: Record<InboxKind, typeof Tray> = {
  ticket: Lifebuoy,
  ticket_reply: ChatCircleText,
  report: Flag,
  suggestion: Buildings,
  school_change: ArrowsLeftRight,
};

/** Número que "rola" até o valor novo. */
export function AnimatedCount({ value, className = "" }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      el.textContent = "0";
      return;
    }
    if (reduced) {
      el.textContent = String(value);
      prev.current = value;
      return;
    }
    const c = animate(prev.current, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    prev.current = value;
    return () => c.stop();
  }, [value, reduced]);
  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}

export function InboxBadge() {
  const reduced = useReducedMotion();
  const q = useQuery(unreadCountOptions());
  const n = q.data ?? 0;
  if (!n) return null;
  return (
    <motion.span
      key={n}
      initial={reduced ? false : { scale: 0.4 }}
      animate={{ scale: 1 }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 18 }}
      className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-bold"
      style={{ color: "var(--on-lime)" }}
    >
      {n >= 99 ? "99+" : n}
    </motion.span>
  );
}

export function Inbox({ onOpen }: { onOpen: (tab: string) => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const q = useQuery(inboxOptions());
  const unread = useQuery(unreadCountOptions());
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [more, setMore] = useState<InboxItem[]>([]);
  const [end, setEnd] = useState(false);
  const [localRead, setLocalRead] = useState<Set<string>>(new Set());
  const [popping, setPopping] = useState<Set<string>>(new Set());

  const all = useMemo(() => {
    const seen = new Set<string>();
    return [...(q.data ?? []), ...more]
      .filter((i) => (seen.has(i.kind + i.id) ? false : (seen.add(i.kind + i.id), true)))
      .map((i) => (localRead.has(i.kind + i.id) ? { ...i, read: true } : i));
  }, [q.data, more, localRead]);
  const list = filterInbox(all, filter);
  const groups = groupByDay(list);

  async function markRead(i: InboxItem, animated = true) {
    if (i.read) return;
    const k = i.kind + i.id;
    if (animated && !reduced) {
      // Primeiro o check estoura em cima do item; depois ele vira "lido" (e sai, no filtro Não lidos).
      setPopping((s) => new Set(s).add(k));
      await new Promise((r) => window.setTimeout(r, 620));
      setPopping((s) => {
        const n = new Set(s);
        n.delete(k);
        return n;
      });
    }
    setLocalRead((s) => new Set(s).add(k));
    try {
      const r = await adminApi.markRead(i.kind, i.id);
      qc.setQueryData(unreadCountOptions().queryKey, r.unread);
    } catch {
      /* a lista recarrega sozinha */
    }
  }
  async function markAll() {
    const r = await adminApi.markRead("all");
    setLocalRead(new Set(all.map((i) => i.kind + i.id)));
    qc.setQueryData(unreadCountOptions().queryKey, r.unread);
    return true;
  }
  async function loadMore() {
    const last = all[all.length - 1];
    if (!last) return;
    const next = await adminApi.inboxMore(last.created_at);
    if (next.length === 0) setEnd(true);
    setMore((m) => [...m, ...next]);
  }

  const filters: InboxFilter[] = ["all", "unread", "pending", "ticket", "report", "suggestion", "school_change"];
  const count = (f: InboxFilter) => filterInbox(all, f).length;
  let order = 0;

  return (
    <QueryGate q={q} area={t("admin.tabs.caixa")} rows={4}>
      <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
        <div className="[display:flex] flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2">
          <p className="[display:flex] items-baseline gap-2">
            <AnimatedCount value={unread.data ?? 0} className="font-mono text-4xl font-bold text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("admin.inbox.unread")}</span>
          </p>
          <span className="[display:flex] items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <LiveDot /> {t("admin.inbox.live")}
          </span>
          <ActionButton onClick={markAll} disabled={!unread.data} confirm={t("admin.inbox.markAllConfirm")}>
            <Checks size={16} /> {t("admin.inbox.markAll")}
          </ActionButton>
        </div>
        <StatusFilter
          value={filter}
          onChange={(v) => setFilter(v as InboxFilter)}
          options={filters.map((f) => ({ value: f, label: t(`admin.inbox.filters.${f}`), count: count(f) }))}
        />
        <AnimatePresence mode="wait" initial={false}>
          {list.length === 0 && (
            <motion.div key={"empty" + filter} initial={reduced ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Empty icon={<Tray size={36} />} pose={filter === "unread" ? "wave" : "sleep"}>
                {t(filter === "unread" ? "admin.inbox.allRead" : "admin.inbox.empty")}
              </Empty>
            </motion.div>
          )}
        </AnimatePresence>
        {groups.map((g) => (
          <div key={g.day} className="[display:flex] w-full flex-col items-stretch gap-1.5">
            <p className="sticky top-0 z-[2] [display:flex] w-full items-center gap-2 bg-background py-1 text-left font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              {g.day === "today" || g.day === "yesterday" ? t(`admin.inbox.${g.day}`) : g.day}
              <span className="h-px flex-1 bg-border" />
              <span>{g.items.length}</span>
            </p>
            <AnimatePresence initial={false}>
              {g.items.map((i) => {
                const Icon = ICON[i.kind];
                const k = i.kind + i.id;
                const n = order++;
                return (
                  <motion.article
                    key={k}
                    layout={!reduced}
                    initial={reduced ? false : { opacity: 0, x: 28, scale: 0.97 }}
                    animate={{ opacity: i.read ? 0.72 : 1, x: 0, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, x: 140, scale: 0.94, transition: { duration: 0.32, ease: "easeIn" } }}
                    transition={{ type: "spring", stiffness: 420, damping: 34, delay: Math.min(n, 12) * 0.045 }}
                    {...(reduced ? {} : { whileHover: { x: 3 } })}
                    className={`group relative [display:flex] w-full items-start gap-3 overflow-hidden rounded-md border border-l-4 bg-card p-3 text-left ${
                      i.grave
                        ? "border-destructive"
                        : i.read
                          ? "border-border border-l-border"
                          : "border-foreground/30 border-l-primary"
                    }`}
                  >
                    {!i.read && (
                      <motion.span
                        aria-hidden
                        className={`absolute right-3 top-3 h-2.5 w-2.5 rounded-full ${i.grave ? "bg-destructive" : "bg-primary"}`}
                        {...(reduced
                          ? {}
                          : { animate: { scale: [1, 1.45, 1], opacity: [1, 0.55, 1] }, transition: { repeat: Infinity, duration: i.grave ? 1 : 1.8 } })}
                      />
                    )}
                    <motion.span
                      className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border ${
                        i.grave ? "border-destructive text-destructive" : i.read ? "border-border text-muted-foreground" : "border-primary text-primary"
                      }`}
                      {...(reduced || i.read ? {} : { whileHover: { rotate: [0, -12, 12, 0] } })}
                    >
                      <Icon size={20} weight={i.read ? "regular" : "fill"} />
                    </motion.span>
                    <div className="min-w-0 flex-1 pr-4">
                      <div className="[display:flex] flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold uppercase tracking-wide">{t(`admin.inbox.kinds.${i.kind}`)}</span>
                        {i.grave && <Pill tone="danger">{t("admin.inbox.grave")}</Pill>}
                        {i.pending ? (
                          <Pill tone="lime">{t("admin.inbox.pending")}</Pill>
                        ) : (
                          <Pill>{t(`admin.status.${i.status ?? "all"}`, { defaultValue: i.status ?? "—" })}</Pill>
                        )}
                        <span className="ml-auto font-mono text-[11px] text-muted-foreground">{formatDate(i.created_at)}</span>
                      </div>
                      <p className={`mt-1 truncate ${i.read ? "" : "font-semibold"}`}>
                        {i.kind === "report"
                          ? t(`admin.inbox.reportTitle`, {
                              reason: t(`admin.reasons.${i.title ?? "outro"}`, { defaultValue: i.title ?? "" }),
                              who: i.target_code ?? i.target_name ?? "?",
                            })
                          : (i.title ?? "—")}
                      </p>
                      {i.body && <p className="line-clamp-2 text-sm text-muted-foreground">{i.body}</p>}
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        {t("admin.inbox.from")} {i.user_code ?? i.user_name ?? "—"}
                      </p>
                      <div className="mt-2 [display:flex] flex-wrap gap-1.5">
                        <ActionButton
                          tone="primary"
                          onClick={async () => {
                            await markRead(i, false);
                            onOpen(inboxTab(i.kind));
                          }}
                        >
                          <ArrowSquareOut size={16} /> {t(`admin.inbox.open.${inboxTab(i.kind)}`)}
                        </ActionButton>
                        {!i.read && (
                          <ActionButton onClick={() => markRead(i)} title={t("admin.inbox.markRead")}>
                            <Check size={16} weight="bold" /> <span className="sr-only sm:not-sr-only">{t("admin.inbox.markRead")}</span>
                          </ActionButton>
                        )}
                      </div>
                    </div>
                    <CheckPop show={popping.has(k)} />
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        ))}
        {all.length >= 100 && !end && <ActionButton onClick={loadMore}>{t("admin.inbox.more")}</ActionButton>}
      </section>
    </QueryGate>
  );
}
