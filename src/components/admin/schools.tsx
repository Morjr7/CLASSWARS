import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowsLeftRight, Buildings, Check, GitMerge, LockSimple, X } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "framer-motion";
import { Empty } from "@/components/classwars/ui";
import { QueryGate, type StampKind } from "./fx";
import { SchoolSearch } from "@/components/classwars/school-search";
import { adminApi, changesOptions, suggestionsOptions, type SchoolChange, type Suggestion } from "./api";
import { ActionButton, Pill, Reveal, Row, StatusFilter, TextBox, TextInput, formatDate, useRun } from "./common";

export function SuggestionsQueue() {
  const { t } = useTranslation();
  const [status, setStatus] = useState("pending");
  const q = useQuery(suggestionsOptions(status));
  return (
    <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={["pending", "approved", "merged", "rejected", "all"].map((v) => ({ value: v, label: t(`admin.status.${v}`) }))}
      />
      <QueryGate q={q} area={t("admin.tabs.escolas")}>
        {q.data && q.data.length === 0 && <Empty icon={<Buildings size={36} />} pose="wave">{t("admin.schools.empty")}</Empty>}
        <AnimatePresence initial={false}>
          {q.data?.map((s, i) => <SuggestionCard key={s.id} s={s} index={i} />)}
        </AnimatePresence>
      </QueryGate>
    </section>
  );
}

function SuggestionCard({ s, index }: { s: Suggestion; index: number }) {
  const { t } = useTranslation();
  const run = useRun();
  const [mode, setMode] = useState<"idle" | "approve" | "merge" | "reject">("idle");
  const [name, setName] = useState(s.name);
  const [shortName, setShortName] = useState(s.name);
  const [network, setNetwork] = useState(s.network ?? "publica");
  const [hood, setHood] = useState(s.neighborhood ?? "");
  const [note, setNote] = useState("");
  const [stamp, setStamp] = useState<StampKind | null>(null);
  const pending = s.status === "pending";
  const act = (action: "approve" | "merge" | "reject", fields: Record<string, string>, k: StampKind) =>
    run(() => adminApi.reviewSuggestion(s.id, action, fields), "admin.common.done", () => setStamp(k));
  return (
    <Row index={index} tone={s.similar.length ? "medium" : "default"} stamp={stamp}>
      <div className="[display:flex] flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold leading-tight">{s.name}</h3>
          <p className="text-sm text-muted-foreground">
            {s.city_name ?? "—"} · {s.state_code ?? "—"} · {s.network === "particular" ? t("onboarding.private") : t("onboarding.public")}
            {s.neighborhood ? ` · ${s.neighborhood}` : ""}
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {s.requester_name} {s.requester_code} · {formatDate(s.created_at)} · {t("admin.schools.linked", { count: s.linked_players })}
          </p>
        </div>
        <Pill tone={pending ? "lime" : "default"}>{t(`admin.status.${s.status}`)}</Pill>
      </div>
      {s.review_note && <p className="mt-2 text-sm">“{s.review_note}”</p>}
      {pending && s.similar.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("admin.schools.similar")}</p>
          <ul className="mt-1 [display:flex] flex-col gap-1">
            {s.similar.map((m) => (
              <li key={m.id} className="[display:flex] flex-wrap items-center justify-between gap-2 rounded border border-border px-2 py-1.5 text-sm">
                <span>
                  {m.name}
                  {m.neighborhood ? <span className="text-muted-foreground"> · {m.neighborhood}</span> : null}
                  <span className="ml-2 font-mono text-xs text-muted-foreground">INEP {m.inep_code ?? "—"} · {Math.round(m.score * 100)}%</span>
                </span>
                <ActionButton confirm={t("admin.confirm.merge")} onClick={() => act("merge", { school_id: m.id, note }, "merged")}>
                  <GitMerge size={16} /> {t("admin.schools.mergeThis")}
                </ActionButton>
              </li>
            ))}
          </ul>
        </div>
      )}
      {pending && (
        <div className="mt-3 [display:flex] flex-wrap gap-2">
          <ActionButton tone="primary" onClick={() => setMode(mode === "approve" ? "idle" : "approve")}>
            <Check size={16} weight="bold" /> {t("admin.schools.approve")}
          </ActionButton>
          <ActionButton onClick={() => setMode(mode === "merge" ? "idle" : "merge")}>
            <GitMerge size={16} /> {t("admin.schools.merge")}
          </ActionButton>
          <ActionButton tone="danger" onClick={() => setMode(mode === "reject" ? "idle" : "reject")}>
            <X size={16} weight="bold" /> {t("admin.schools.reject")}
          </ActionButton>
        </div>
      )}
      <Reveal open={mode === "approve"}>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <TextInput label={t("admin.schools.name")} value={name} onChange={setName} />
          <TextInput label={t("admin.schools.shortName")} value={shortName} onChange={setShortName} />
          <TextInput label={t("admin.schools.neighborhood")} value={hood} onChange={setHood} />
          <StatusFilter
            value={network}
            onChange={setNetwork}
            options={[
              { value: "publica", label: t("onboarding.public") },
              { value: "particular", label: t("onboarding.private") },
            ]}
          />
          <div className="sm:col-span-2">
            <ActionButton
              tone="primary"
              disabled={name.trim().length < 3}
              confirm={t("admin.confirm.approve")}
              onClick={() => act("approve", { name, short_name: shortName, network, neighborhood: hood, note }, "approved")}
            >
              {t("admin.schools.confirmApprove")}
            </ActionButton>
          </div>
        </div>
      </Reveal>
      <Reveal open={mode === "merge"}>
        <div className="mt-3">
          <p className="help">{t("admin.schools.mergeHelp")}</p>
          <SchoolSearch
            global
            stateCode={s.state_code}
            onSelect={(school) => void act("merge", { school_id: school.id, note }, "merged")}
          />
        </div>
      </Reveal>
      <Reveal open={mode === "reject"}>
        <div className="mt-3 [display:flex] flex-col gap-2">
          <TextBox label={t("admin.common.reason")} value={note} onChange={setNote} placeholder={t("admin.schools.rejectHint")} />
          <div>
            <ActionButton tone="danger" confirm={t("admin.confirm.reject")} disabled={note.trim().length < 3} onClick={() => act("reject", { note }, "rejected")}>
              {t("admin.schools.confirmReject")}
            </ActionButton>
          </div>
        </div>
      </Reveal>
    </Row>
  );
}

export function SchoolChangesQueue() {
  const { t } = useTranslation();
  const [status, setStatus] = useState("pending");
  const q = useQuery(changesOptions(status));
  return (
    <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
      <p className="help">{t("admin.changes.rule")}</p>
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={["pending", "approved", "rejected", "all"].map((v) => ({ value: v, label: t(`admin.status.${v}`) }))}
      />
      <QueryGate q={q} area={t("admin.tabs.trocas")}>
        {q.data && q.data.length === 0 && <Empty icon={<ArrowsLeftRight size={36} />} pose="wave">{t("admin.changes.empty")}</Empty>}
        <AnimatePresence initial={false}>
          {q.data?.map((c, i) => <ChangeCard key={c.id} c={c} index={i} />)}
        </AnimatePresence>
      </QueryGate>
    </section>
  );
}

function ChangeCard({ c, index }: { c: SchoolChange; index: number }) {
  const { t } = useTranslation();
  const run = useRun();
  const [note, setNote] = useState("");
  const [stamp, setStamp] = useState<StampKind | null>(null);
  const reduced = useReducedMotion();
  const pending = c.status === "pending";
  return (
    <Row index={index} tone={c.approved_last_year >= 2 ? "high" : c.within_lock ? "medium" : "default"} stamp={stamp}>
      <div className="[display:flex] flex-wrap items-start justify-between gap-2">
        <p className="font-bold">
          {c.public_name} <span className="font-mono text-xs text-muted-foreground">{c.user_code}</span>
        </p>
        <div className="[display:flex] flex-wrap gap-1">
          {c.within_lock && (
            <Pill tone="danger">
              <LockSimple size={12} /> {t("admin.changes.locked", { date: formatDate(c.school_locked_until, false) })}
            </Pill>
          )}
          <Pill>{t("admin.changes.history", { approved: c.approved_last_year, total: c.total_requests })}</Pill>
          <Pill tone={pending ? "lime" : "default"}>{t(`admin.status.${c.status}`)}</Pill>
        </div>
      </div>
      <div className="mt-2 grid items-center gap-2 text-sm sm:grid-cols-[1fr_auto_1fr]">
        <div className="rounded border border-border p-2">
          <p className="text-xs uppercase text-muted-foreground">{t("admin.changes.from")}</p>
          <p>{c.from_school ?? "—"}</p>
          <p className="text-xs text-muted-foreground">{c.from_city} · {c.from_state}</p>
        </div>
        <motion.span
          className="mx-auto hidden text-primary sm:block"
          {...(reduced ? {} : { animate: { x: [0, 6, 0] }, transition: { repeat: Infinity, duration: 1.6, ease: "easeInOut" } })}
        >
          <ArrowRight size={20} weight="bold" />
        </motion.span>
        <div className="rounded border border-border p-2">
          <p className="text-xs uppercase text-muted-foreground">{t("admin.changes.to")}</p>
          <p>{c.to_school ?? "—"}</p>
          <p className="text-xs text-muted-foreground">{c.to_city} · {c.to_state}</p>
          {!c.to_school_valid && <p className="text-xs text-destructive">{t("admin.changes.invalidTarget")}</p>}
        </div>
      </div>
      {c.reason && <p className="mt-2 text-sm">“{c.reason}”</p>}
      {c.school_changed_since && <p className="mt-1 text-xs text-muted-foreground">{t("admin.changes.changedSince")}</p>}
      {c.review_note && <p className="mt-1 text-xs text-muted-foreground">{c.review_note}</p>}
      {pending && (
        <div className="mt-3 [display:flex] flex-col gap-2">
          <TextBox label={t("admin.common.noteOptional")} value={note} onChange={setNote} />
          <div className="[display:flex] flex-wrap gap-2">
            <ActionButton
              tone="primary"
              confirm={t("admin.confirm.approve")}
              disabled={!c.to_school_valid}
              onClick={() => run(() => adminApi.reviewChange(c.id, "approve", note), "admin.common.done", () => setStamp("approved"))}
            >
              <Check size={16} weight="bold" /> {t("admin.changes.approve")}
            </ActionButton>
            <ActionButton
              tone="danger"
              confirm={t("admin.confirm.reject")}
              disabled={note.trim().length < 3}
              onClick={() => run(() => adminApi.reviewChange(c.id, "reject", note), "admin.common.done", () => setStamp("rejected"))}
            >
              <X size={16} weight="bold" /> {t("admin.changes.reject")}
            </ActionButton>
          </div>
        </div>
      )}
    </Row>
  );
}
