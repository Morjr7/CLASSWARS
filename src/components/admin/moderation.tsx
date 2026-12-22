import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getRouteApi } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CaretDown, Eye, Flag, Gavel, MagnifyingGlass, ShieldWarning, Prohibit, ArrowCounterClockwise, UserFocus } from "@phosphor-icons/react";
import { Empty } from "@/components/classwars/ui";
import {
  adminApi,
  normalizeUserCode,
  reportGroupsOptions,
  reportRisk,
  userReportsOptions,
  type FoundUser,
  type ReportGroup,
  type StaffRole,
  isMissingFunction,
} from "./api";
import { ActionButton, Pill, Reveal, Row, StatusFilter, TextBox, formatDate, useRun } from "./common";
import { QueryGate, Skeleton, type StampKind } from "./fx";
import { StaffControls } from "./staff";

export function ReportsQueue({ role }: { role: StaffRole }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState("open");
  const q = useQuery(reportGroupsOptions(status));
  return (
    <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
      <p className="help">{t("admin.reports.rule")}</p>
      <StatusFilter
        value={status}
        onChange={setStatus}
        options={["open", "resolved", "dismissed", "all"].map((v) => ({ value: v, label: t(`admin.status.${v}`) }))}
      />
      <QueryGate q={q} area={t("admin.tabs.denuncias")}>
        {q.data && q.data.length === 0 && <Empty icon={<Flag size={36} />} pose="wave">{t("admin.reports.empty")}</Empty>}
        <AnimatePresence initial={false}>
          {q.data?.map((g, i) => <ReportGroupCard key={g.user_id} g={g} index={i} role={role} />)}
        </AnimatePresence>
      </QueryGate>
    </section>
  );
}

function ReportGroupCard({ g, index, role }: { g: ReportGroup; index: number; role: StaffRole }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [stamp, setStamp] = useState<StampKind | null>(null);
  const reduced = useReducedMotion();
  const risk = reportRisk(g);
  return (
    <Row index={index} tone={risk === "high" ? "high" : risk === "medium" ? "medium" : "default"} stamp={stamp}>
      <button type="button" className="[display:flex] w-full flex-wrap items-start justify-between gap-2 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div>
          <p className="[display:flex] items-center gap-2 font-bold">
            {risk === "high" && (
              <motion.span
                aria-hidden
                className="inline-block h-2.5 w-2.5 rounded-full bg-destructive"
                {...(reduced ? {} : { animate: { scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }, transition: { repeat: Infinity, duration: 1.1 } })}
              />
            )}
            {g.public_name ?? t("admin.common.removed")} <span className="font-mono text-xs text-muted-foreground">{g.user_code}</span>
          </p>
          <div className="mt-1 [display:flex] flex-wrap gap-1">
            {Object.entries(g.reasons ?? {}).map(([r, n]) => (
              <Pill key={r} tone={r === "assedio" || r === "conteudo_sexual" ? "danger" : "default"}>
                {t(`admin.reasons.${r}`)} ×{n}
              </Pill>
            ))}
          </div>
        </div>
        <div className="[display:flex] items-center gap-3 text-right">
          <div className="font-mono text-xs leading-5 text-muted-foreground">
            <div>{t("admin.reports.reporters", { count: g.reporters })}</div>
            <div>{t("admin.reports.weight", { weight: g.weighted })}</div>
            <div>{t(`admin.userStatus.${g.status}`)}{g.is_adult ? ` · ${t("admin.common.adult")}` : ` · ${t("admin.common.minor")}`}</div>
          </div>
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}>
            <CaretDown size={18} />
          </motion.span>
        </div>
      </button>
      <Reveal open={open}>
        <ReportDetail userId={g.user_id} role={role} status={g.status} onStamp={setStamp} />
      </Reveal>
    </Row>
  );
}

function ReportDetail({ userId, role, status, onStamp }: { userId: string; role: StaffRole; status: string; onStamp: (k: StampKind) => void }) {
  const { t } = useTranslation();
  const q = useQuery(userReportsOptions(userId));
  if (q.isLoading)
    return (
      <div className="mt-3">
        <Skeleton rows={2} />
      </div>
    );
  if (!q.data) return null;
  return (
    <div className="mt-3 [display:flex] w-full flex-col items-stretch gap-3 text-left">
      <ul className="[display:flex] w-full flex-col items-stretch gap-1.5">
        {q.data.reports.map((r) => (
          <li key={r.id} className="rounded border border-border p-2 text-sm">
            <div className="[display:flex] flex-wrap justify-between gap-2">
              <span className="font-semibold">{t(`admin.reasons.${r.reason}`)}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {r.reporter_name} {r.reporter_code} · {t("admin.reports.weightShort", { weight: r.weight })} · {formatDate(r.created_at)}
              </span>
            </div>
            {r.details && <p className="mt-1 whitespace-pre-wrap break-words">{r.details}</p>}
            <p className="mt-1 text-xs text-muted-foreground">
              {t(`admin.status.${r.status}`)}
              {r.resolution ? ` · ${t(`admin.resolution.${r.resolution}`)}` : ""}
            </p>
          </li>
        ))}
      </ul>
      <SanctionHistory items={q.data.sanctions} />
      <ModerationActions userId={userId} role={role} status={status} next={q.data.next_sanction} onStamp={onStamp} />
    </div>
  );
}

function SanctionHistory({ items }: { items: { kind: string; reason: string; starts_at: string; ends_at: string | null; revoked_at: string | null }[] }) {
  const { t } = useTranslation();
  if (!items.length) return <p className="help">{t("admin.reports.noSanctions")}</p>;
  return (
    <ol className="[display:flex] flex-col gap-1 text-sm">
      {items.map((s, i) => (
        <li key={i} className={`[display:flex] flex-wrap justify-between gap-2 ${s.revoked_at ? "line-through opacity-60" : ""}`}>
          <span>
            <strong>{t(`admin.sanctions.${s.kind}`)}</strong> — {s.reason}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            {formatDate(s.starts_at)}
            {s.ends_at ? ` → ${formatDate(s.ends_at)}` : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}

const STAMP_FOR: Record<string, StampKind> = {
  next: "punished",
  warning: "punished",
  suspend_24h: "punished",
  suspend_7d: "punished",
  ban: "punished",
  block_now: "punished",
  lift: "lifted",
  dismiss: "dismissed",
  dismiss_false: "dismissed",
};

export function ModerationActions({
  userId,
  role,
  status,
  next,
  onStamp,
}: {
  userId: string;
  role: StaffRole;
  status: string;
  next: string;
  onStamp?: (k: StampKind) => void;
}) {
  const { t } = useTranslation();
  const run = useRun();
  const [reason, setReason] = useState("");
  const ok = reason.trim().length >= 3;
  const act = (action: string) =>
    run(() => adminApi.moderate(userId, action, reason), "admin.common.done", onStamp ? () => onStamp(STAMP_FOR[action] ?? "saved") : undefined);
  const sure = t("admin.confirm.punish");
  return (
    <div className="[display:flex] w-full flex-col items-stretch gap-2 rounded-md border border-border p-3 text-left">
      <TextBox label={t("admin.common.reasonRequired")} value={reason} onChange={setReason} placeholder={t("admin.reports.reasonHint")} />
      <div className="[display:flex] flex-wrap gap-2">
        <ActionButton tone="primary" disabled={!ok || (next === "ban" && role !== "admin")} confirm={sure} onClick={() => act("next")}>
          <Gavel size={16} /> {t("admin.reports.applyNext", { step: t(`admin.sanctions.${next}`) })}
        </ActionButton>
        <ActionButton disabled={!ok} confirm={sure} onClick={() => act("warning")}>{t("admin.sanctions.warning")}</ActionButton>
        <ActionButton disabled={!ok} confirm={sure} onClick={() => act("suspend_24h")}>{t("admin.sanctions.suspend_24h")}</ActionButton>
        <ActionButton disabled={!ok} confirm={sure} onClick={() => act("suspend_7d")}>{t("admin.sanctions.suspend_7d")}</ActionButton>
        {role === "admin" && (
          <ActionButton tone="danger" disabled={!ok} confirm={t("admin.confirm.ban")} onClick={() => act("ban")}>
            <Prohibit size={16} /> {t("admin.sanctions.ban")}
          </ActionButton>
        )}
        <ActionButton tone="danger" disabled={!ok} confirm={sure} onClick={() => act("block_now")} title={t("admin.reports.blockNowHelp")}>
          <ShieldWarning size={16} /> {t("admin.reports.blockNow")}
        </ActionButton>
      </div>
      <div className="[display:flex] flex-wrap gap-2">
        {(status === "suspended" || (status === "banned" && role === "admin")) && (
          <ActionButton disabled={!ok} confirm={t("admin.confirm.generic")} onClick={() => act("lift")}>
            <ArrowCounterClockwise size={16} /> {t("admin.reports.lift")}
          </ActionButton>
        )}
        <ActionButton disabled={!ok} confirm={t("admin.confirm.generic")} onClick={() => act("dismiss")}>{t("admin.reports.dismiss")}</ActionButton>
        <ActionButton disabled={!ok} confirm={t("admin.confirm.generic")} onClick={() => act("dismiss_false")} title={t("admin.reports.falseHelp")}>
          {t("admin.reports.dismissFalse")}
        </ActionButton>
      </div>
    </div>
  );
}

export function UserLookup({ role }: { role: StaffRole }) {
  const { t } = useTranslation();
  const { userId: selfId } = getRouteApi("/_authenticated").useRouteContext();
  const [code, setCode] = useState("");
  const [user, setUser] = useState<FoundUser | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [stamp, setStamp] = useState<StampKind | null>(null);
  async function find(includePrivate = false) {
    setBusy(true);
    setErr("");
    try {
      setStamp(null);
      setUser(await adminApi.findUser(normalizeUserCode(code), includePrivate));
    } catch (e) {
      setErr(isMissingFunction(e) ? t("admin.setup.body") : t("common.error"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="[display:flex] w-full flex-col items-stretch gap-3 text-left">
      <form
        className="[display:flex] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) void find();
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="LUCAS#4821"
          aria-label={t("admin.users.code")}
          className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 font-mono uppercase outline-none focus:border-primary"
        />
        <motion.button
          type="submit"
          className="btn primary"
          disabled={busy || !code.trim()}
          whileTap={{ scale: 0.94 }}
        >
          <motion.span animate={busy ? { rotate: [0, 20, -20, 0] } : { rotate: 0 }} transition={busy ? { repeat: Infinity, duration: 0.6 } : {}}>
            <MagnifyingGlass size={18} />
          </motion.span>{" "}
          {t("common.search")}
        </motion.button>
      </form>
      {err && <p className="error-text">{err}</p>}
      {user === undefined && !busy && <Empty icon={<UserFocus size={36} />}>{t("admin.users.hint")}</Empty>}
      {busy && <Skeleton rows={1} />}
      {user === null && !busy && <Empty icon={<MagnifyingGlass size={36} />}>{t("admin.users.notFound")}</Empty>}
      {user && !busy && (
        <Row key={user.id} stamp={stamp}>
          <div className="[display:flex] flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-lg font-bold">
                {user.public_name} <span className="font-mono text-sm text-muted-foreground">{user.user_code}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                {user.school ? `${user.school.name} · ${user.school.city ?? ""} ${user.school.state ?? ""}` : "—"}
                {user.grade ? ` · ${user.grade} ${user.class_letter ?? ""} · ${user.shift ?? ""}` : ""}
              </p>
            </div>
            <div className="[display:flex] flex-wrap gap-1">
              <Pill tone={user.status === "active" ? "lime" : "danger"}>{t(`admin.userStatus.${user.status}`)}</Pill>
              <Pill>{user.is_adult ? t("admin.common.adult") : t("admin.common.minor")}</Pill>
              {user.roles.filter((r) => r !== "user").map((r) => (
                <Pill key={r}>{r}</Pill>
              ))}
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-4">
            <Stat label={t("admin.users.created")} value={formatDate(user.created_at, false)} />
            <Stat label={t("admin.users.lastSeen")} value={formatDate(user.last_seen_at)} />
            <Stat label={t("admin.users.received")} value={String(user.reports_received)} />
            <Stat label={t("admin.users.made")} value={`${user.reports_made} (${user.false_reports} ${t("admin.users.false")})`} />
          </dl>
          {user.private ? (
            <dl className="mt-3 grid gap-1 rounded-md border border-primary p-3 text-sm sm:grid-cols-2">
              <Stat label={t("admin.users.fullName")} value={user.private.full_name ?? "—"} />
              <Stat label={t("admin.users.birth")} value={user.private.birth_date ?? "—"} />
              <Stat label={t("admin.users.phone")} value={user.private.phone ?? "—"} />
              <Stat label={t("admin.users.email")} value={user.private.email ?? "—"} />
              <p className="help sm:col-span-2">{t("admin.users.logged")}</p>
            </dl>
          ) : (
            role === "admin" && (
              <div className="mt-3">
                <ActionButton onClick={() => find(true)} title={t("admin.users.privateHelp")}>
                  <Eye size={16} /> {t("admin.users.showPrivate")}
                </ActionButton>
                <p className="help mt-1">{t("admin.users.privateHelp")}</p>
              </div>
            )
          )}
          <div className="mt-3">
            <SanctionHistory items={user.sanctions} />
          </div>
          <div className="mt-3">
            <ModerationActions userId={user.id} role={role} status={user.status} next={user.next_sanction} onStamp={setStamp} />
          </div>
          {role === "admin" && (
            <div className="mt-3">
              <StaffControls userId={user.id} self={user.id === selfId} />
            </div>
          )}
        </Row>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}
