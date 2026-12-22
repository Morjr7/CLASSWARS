import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CaretDown, PaperPlaneTilt } from "@phosphor-icons/react";
import { Empty } from "@/components/classwars/ui";
import { adminApi, auditOptions, threadOptions, ticketsOptions, type Ticket } from "./api";
import { ActionButton, Pill, Row, StatusFilter, TextBox, formatDate, useRun } from "./common";

const STATUSES = ["open", "in_review", "resolved", "rejected"] as const;

export function SupportQueue() {
  const { t } = useTranslation();
  const [status, setStatus] = useState("open");
  const q = useQuery(ticketsOptions(status));
  return (
    <section className="flex w-full flex-col items-stretch gap-3 text-left">
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={[...STATUSES, "all"].map((v) => ({
          value: v,
          label: t(`support.status.${v}`, { defaultValue: t(`admin.status.${v}`) }),
        }))}
      />
      {q.isLoading && <div className="skeleton" />}
      {q.error && <p className="error-text">{t("common.error")}</p>}
      {q.data && q.data.length === 0 && <Empty>{t("admin.support.empty")}</Empty>}
      <AnimatePresence initial={false}>
        {q.data?.map((tk, i) => (
          <TicketCard key={tk.id} tk={tk} index={i} />
        ))}
      </AnimatePresence>
    </section>
  );
}

function TicketCard({ tk, index }: { tk: Ticket; index: number }) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Row index={index} tone={tk.status === "open" ? "medium" : "default"}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-start justify-between gap-2 text-left"
      >
        <div className="min-w-0">
          <p className="font-bold">
            {t(`support.subjects.${tk.subject ?? "other"}`, { defaultValue: tk.subject ?? "" })}
            <span className="ml-2 font-mono text-xs text-muted-foreground">
              {tk.public_name} {tk.user_code}
            </span>
          </p>
          <p className="line-clamp-2 text-sm text-muted-foreground">{tk.message}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            {formatDate(tk.created_at)} · {tk.replies}↩
          </span>
          <Pill tone={tk.status === "open" ? "lime" : "default"}>
            {t(`support.status.${tk.status}`, { defaultValue: tk.status })}
          </Pill>
          <motion.span animate={{ rotate: open ? 180 : 0 }}>
            <CaretDown size={18} />
          </motion.span>
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduced ? false : { y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="overflow-hidden"
          >
            <TicketDetail tk={tk} />
          </motion.div>
        )}
      </AnimatePresence>
    </Row>
  );
}

function TicketDetail({ tk }: { tk: Ticket }) {
  const { t } = useTranslation();
  const run = useRun();
  const thread = useQuery(threadOptions(tk.id));
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<string>(tk.status === "open" ? "in_review" : tk.status);
  const [notes, setNotes] = useState(tk.admin_notes ?? "");
  return (
    <div className="mt-3 flex flex-col gap-3">
      <p className="whitespace-pre-wrap break-words rounded border border-border p-2 text-sm">
        {tk.message}
      </p>
      <ol className="flex flex-col gap-2">
        {thread.data?.map((r) => (
          <li
            key={r.id}
            className={`max-w-[90%] rounded-md p-2 text-sm ${r.from_staff ? "self-end bg-primary text-primary-foreground" : "self-start border border-border"}`}
          >
            <p className="whitespace-pre-wrap break-words">{r.body}</p>
            <p className="mt-1 font-mono text-[10px] opacity-70">
              {r.from_staff ? t("admin.support.team") : r.author} · {formatDate(r.created_at)}
            </p>
          </li>
        ))}
      </ol>
      <TextBox label={t("admin.support.reply")} value={body} onChange={setBody} rows={3} />
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={STATUSES.map((v) => ({ value: v, label: t(`support.status.${v}`) }))}
      />
      <div className="flex flex-wrap gap-2">
        <ActionButton
          tone="primary"
          disabled={body.trim().length < 2}
          onClick={async () => {
            if (await run(() => adminApi.reply(tk.id, body, status))) setBody("");
          }}
        >
          <PaperPlaneTilt size={16} /> {t("admin.support.send")}
        </ActionButton>
        <ActionButton onClick={() => run(() => adminApi.updateTicket(tk.id, status, null))}>
          {t("admin.support.onlyStatus")}
        </ActionButton>
      </div>
      <TextBox label={t("admin.support.notes")} value={notes} onChange={setNotes} />
      <div>
        <ActionButton onClick={() => run(() => adminApi.updateTicket(tk.id, status, notes))}>
          {t("admin.support.saveNotes")}
        </ActionButton>
      </div>
    </div>
  );
}

export function AuditLog() {
  const { t } = useTranslation();
  const q = useQuery(auditOptions());
  const [filter, setFilter] = useState("");
  const rows = (q.data ?? []).filter(
    (a) =>
      !filter || a.action.includes(filter) || (a.actor_code ?? "").includes(filter.toUpperCase()),
  );
  return (
    <section className="flex w-full flex-col items-stretch gap-3 text-left">
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={t("admin.audit.filter")}
        aria-label={t("admin.audit.filter")}
        className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
      {q.isLoading && <div className="skeleton" />}
      {q.error && <p className="error-text">{t("common.error")}</p>}
      {q.data && rows.length === 0 && <Empty>{t("admin.audit.empty")}</Empty>}
      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-card font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-2">{t("admin.audit.when")}</th>
              <th className="p-2">{t("admin.audit.who")}</th>
              <th className="p-2">{t("admin.audit.action")}</th>
              <th className="p-2">{t("admin.audit.target")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-border align-top">
                <td className="p-2 font-mono text-xs">{formatDate(a.created_at)}</td>
                <td className="p-2">
                  {a.actor_name ?? t("admin.audit.system")}{" "}
                  <span className="font-mono text-xs text-muted-foreground">{a.actor_code}</span>
                </td>
                <td className="p-2 font-mono text-xs">{a.action}</td>
                <td className="p-2 font-mono text-xs text-muted-foreground">
                  {a.target_type}:{a.target_id?.slice(0, 8)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
