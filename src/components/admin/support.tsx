import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CaretDown, ClipboardText, Lifebuoy, PaperPlaneTilt } from "@phosphor-icons/react";
import { QueryGate, Skeleton, type StampKind } from "./fx";
import { Empty } from "@/components/classwars/ui";
import { adminApi, auditOptions, threadOptions, ticketsOptions, type Ticket } from "./api";
import {
  ActionButton,
  Pill,
  Reveal,
  Row,
  StatusFilter,
  TextBox,
  formatDate,
  useRun,
} from "./common";

const STATUSES = ["open", "in_review", "resolved", "rejected"] as const;

export function SupportQueue() {
  const { t } = useTranslation();
  const [status, setStatus] = useState("open");
  const q = useQuery(ticketsOptions(status));
  return (
    <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={[...STATUSES, "all"].map((v) => ({
          value: v,
          label: t(`support.status.${v}`, { defaultValue: t(`admin.status.${v}`) }),
        }))}
      />
      <QueryGate q={q} area={t("admin.tabs.suporte")}>
        {q.data && q.data.length === 0 && (
          <Empty icon={<Lifebuoy size={36} />} pose="sleep">
            {t("admin.support.empty")}
          </Empty>
        )}
        <AnimatePresence initial={false}>
          {q.data?.map((tk, i) => (
            <TicketCard key={tk.id} tk={tk} index={i} />
          ))}
        </AnimatePresence>
      </QueryGate>
    </section>
  );
}

function TicketCard({ tk, index }: { tk: Ticket; index: number }) {
  const reduced = useReducedMotion();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [stamp, setStamp] = useState<StampKind | null>(null);
  return (
    <Row index={index} tone={tk.status === "open" ? "medium" : "default"} stamp={stamp}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="[display:flex] w-full flex-wrap items-start justify-between gap-2 text-left"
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
        <div className="[display:flex] items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            {formatDate(tk.created_at)} · {tk.replies}↩
          </span>
          <Pill tone={tk.status === "open" ? "lime" : "default"}>
            {t(`support.status.${tk.status}`, { defaultValue: tk.status })}
          </Pill>
          <motion.span
            animate={{ rotate: open ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 26 }}
          >
            <CaretDown size={18} />
          </motion.span>
        </div>
      </button>
      <Reveal open={open}>
        <TicketDetail tk={tk} onStamp={setStamp} />
      </Reveal>
    </Row>
  );
}

function TicketDetail({ tk, onStamp }: { tk: Ticket; onStamp: (k: StampKind) => void }) {
  const { t } = useTranslation();
  const run = useRun();
  const thread = useQuery(threadOptions(tk.id));
  const reduced = useReducedMotion();
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<string>(tk.status === "open" ? "in_review" : tk.status);
  const [notes, setNotes] = useState(tk.admin_notes ?? "");
  return (
    <div className="mt-3 [display:flex] w-full flex-col items-stretch gap-3 text-left">
      <p className="whitespace-pre-wrap break-words rounded border border-border p-2 text-sm">
        {tk.message}
      </p>
      <ol className="[display:flex] flex-col gap-2">
        {thread.isLoading && <Skeleton rows={1} />}
        {thread.data?.map((r, i) => (
          <motion.li
            key={r.id}
            initial={reduced ? false : { opacity: 0, x: r.from_staff ? 24 : -24, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 30, delay: i * 0.05 }}
            className={`max-w-[90%] rounded-md p-2 text-sm ${r.from_staff ? "self-end bg-primary text-primary-foreground" : "self-start border border-border"}`}
          >
            <p className="whitespace-pre-wrap break-words">{r.body}</p>
            <p className="mt-1 font-mono text-[10px] opacity-70">
              {r.from_staff ? t("admin.support.team") : r.author} · {formatDate(r.created_at)}
            </p>
          </motion.li>
        ))}
      </ol>
      <TextBox label={t("admin.support.reply")} value={body} onChange={setBody} rows={3} />
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={STATUSES.map((v) => ({ value: v, label: t(`support.status.${v}`) }))}
      />
      <div className="[display:flex] flex-wrap gap-2">
        <ActionButton
          tone="primary"
          disabled={body.trim().length < 2}
          onClick={async () => {
            if (
              await run(
                () => adminApi.reply(tk.id, body, status),
                "admin.common.done",
                () => onStamp(status === "resolved" ? "resolved" : "sent"),
              )
            )
              setBody("");
          }}
        >
          <PaperPlaneTilt size={16} /> {t("admin.support.send")}
        </ActionButton>
        <ActionButton
          confirm={t("admin.confirm.generic")}
          onClick={() =>
            run(
              () => adminApi.updateTicket(tk.id, status, null),
              "admin.common.done",
              () =>
                onStamp(
                  status === "resolved" ? "resolved" : status === "rejected" ? "rejected" : "saved",
                ),
            )
          }
        >
          {t("admin.support.onlyStatus")}
        </ActionButton>
      </div>
      <TextBox label={t("admin.support.notes")} value={notes} onChange={setNotes} />
      <div>
        <ActionButton
          onClick={() =>
            run(
              () => adminApi.updateTicket(tk.id, status, notes),
              "admin.common.done",
              () => onStamp("saved"),
            )
          }
        >
          {t("admin.support.saveNotes")}
        </ActionButton>
      </div>
    </div>
  );
}

export function AuditLog() {
  const { t } = useTranslation();
  const q = useQuery(auditOptions());
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState("");
  const rows = (q.data ?? []).filter(
    (a) =>
      !filter || a.action.includes(filter) || (a.actor_code ?? "").includes(filter.toUpperCase()),
  );
  return (
    <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={t("admin.audit.filter")}
        aria-label={t("admin.audit.filter")}
        className="rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
      <QueryGate q={q} area={t("admin.tabs.auditoria")}>
        {q.data && rows.length === 0 && (
          <Empty icon={<ClipboardText size={36} />}>{t("admin.audit.empty")}</Empty>
        )}
        {rows.length > 0 && (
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
                {rows.map((a, i) => (
                  <motion.tr
                    key={a.id}
                    className="border-t border-border align-top transition-colors hover:bg-card"
                    initial={reduced ? false : { opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(i, 20) * 0.02 }}
                  >
                    <td className="p-2 font-mono text-xs">{formatDate(a.created_at)}</td>
                    <td className="p-2">
                      {a.actor_name ?? t("admin.audit.system")}{" "}
                      <span className="font-mono text-xs text-muted-foreground">
                        {a.actor_code}
                      </span>
                    </td>
                    <td className="p-2 font-mono text-xs">{a.action}</td>
                    <td className="p-2 font-mono text-xs text-muted-foreground">
                      {a.target_type}:{a.target_id?.slice(0, 8)}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryGate>
    </section>
  );
}
