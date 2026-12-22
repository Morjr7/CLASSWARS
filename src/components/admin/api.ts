// Chamadas do painel de administração. Toda escrita é uma função SQL security definer
// (migração 0004) que confere o papel da equipe e grava a auditoria no banco.
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type StaffRole = "admin" | "moderator";

export type Overview = {
  role: StaffRole;
  suggestions: number;
  school_changes: number;
  reported_users: number;
  grave_reports: number;
  tickets: number;
  preventive: number;
  suspended: number;
  banned: number;
  schools: number;
  cities: number;
};
export type SimilarSchool = { id: string; name: string; neighborhood: string | null; inep_code: string | null; score: number };
export type Suggestion = {
  id: string;
  name: string;
  network: string | null;
  neighborhood: string | null;
  status: string;
  review_note: string | null;
  created_at: string;
  city_id: string | null;
  city_name: string | null;
  state_code: string | null;
  requester_name: string | null;
  requester_code: string | null;
  linked_players: number;
  similar: SimilarSchool[];
};
export type SchoolChange = {
  id: string;
  status: string;
  reason: string | null;
  review_note: string | null;
  created_at: string;
  user_id: string;
  public_name: string | null;
  user_code: string | null;
  school_locked_until: string | null;
  within_lock: boolean;
  school_changed_since: boolean;
  from_school: string | null;
  from_city: string | null;
  from_state: string | null;
  to_school: string | null;
  to_city: string | null;
  to_state: string | null;
  to_school_valid: boolean;
  approved_last_year: number;
  total_requests: number;
};
export type ReportGroup = {
  user_id: string;
  total: number;
  reporters: number;
  weighted: number;
  grave: boolean;
  last_at: string;
  reasons: Record<string, number>;
  public_name: string | null;
  user_code: string | null;
  status: string;
  suspended_until: string | null;
  is_adult: boolean | null;
  account_created_at: string;
  next_sanction: Sanction;
  sanctions: number;
};
export type Sanction = "warning" | "suspend_24h" | "suspend_7d" | "ban";
export type UserReports = {
  reports: {
    id: string;
    reason: string;
    details: string | null;
    status: string;
    resolution: string | null;
    created_at: string;
    reporter_name: string | null;
    reporter_code: string | null;
    reporter_is_adult: boolean | null;
    weight: number;
  }[];
  sanctions: { id: string; kind: string; reason: string; starts_at: string; ends_at: string | null; revoked_at: string | null; automatic: boolean }[];
  next_sanction: Sanction;
};
export type Ticket = {
  id: string;
  subject: string | null;
  message: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  updated_at: string | null;
  user_id: string;
  public_name: string | null;
  user_code: string | null;
  replies: number;
  last_reply_at: string | null;
};
export type Reply = { id: string; body: string; from_staff: boolean; created_at: string; author: string | null };
export type FoundUser = {
  id: string;
  public_name: string | null;
  user_code: string | null;
  avatar_id: string | null;
  status: string;
  suspended_until: string | null;
  is_adult: boolean | null;
  level: number | null;
  xp: number | null;
  grade: string | null;
  class_letter: string | null;
  shift: string | null;
  created_at: string;
  last_seen_at: string | null;
  school: { id: string; name: string; city: string | null; state: string | null; approved: boolean; active: boolean } | null;
  roles: string[];
  reports_received: number;
  reports_made: number;
  false_reports: number;
  sanctions: { kind: string; reason: string; starts_at: string; ends_at: string | null; revoked_at: string | null }[];
  next_sanction: Sanction;
  private: { full_name: string | null; birth_date: string | null; phone: string | null; email: string | null } | null;
};
export type AuditEntry = {
  id: number;
  actor_role: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  actor_name: string | null;
  actor_code: string | null;
};

export type InboxKind = "ticket" | "ticket_reply" | "report" | "suggestion" | "school_change";
export type InboxItem = {
  kind: InboxKind;
  id: string;
  created_at: string;
  title: string | null;
  body: string | null;
  status: string | null;
  pending: boolean;
  grave: boolean;
  ref_id: string | null;
  user_name: string | null;
  user_code: string | null;
  target_name: string | null;
  target_code: string | null;
  read: boolean;
};
export type UserFlags = { staff_school: boolean; roles: string[] };

const as = <T,>(data: Json | null) => data as unknown as T;

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  // O nome vem sempre de uma constante deste arquivo; os tipos ficam em types.ts.
  const { data, error } = await (supabase.rpc as unknown as (
    f: string,
    a: Record<string, unknown>,
  ) => Promise<{ data: Json | null; error: { message: string } | null }>)(fn, args);
  if (error) throw new RpcError(error.message, (error as { code?: string }).code);
  return as<T>(data);
}

/** Erro de uma função do banco, guardando o código do PostgREST (ex.: PGRST202). */
export class RpcError extends Error {
  code: string | undefined;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "RpcError";
    this.code = code;
  }
}

/** Não insiste quando a função não existe: o aviso aparece na hora. */
const R = { retry: (n: number, e: unknown) => !isMissingFunction(e) && n < 2 };

/** A função ainda não existe no banco (migração não aplicada): mostrar aviso, não erro. */
export function isMissingFunction(e: unknown): boolean {
  if (!e) return false;
  const code = e instanceof RpcError ? e.code : undefined;
  const msg = e instanceof Error ? e.message : String(e);
  return (
    code === "PGRST202" ||
    code === "42883" ||
    /could not find the function|schema cache|function .* does not exist/i.test(msg)
  );
}

export const staffRoleOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff-role", userId],
    queryFn: async () => (await call<string | null>("my_staff_role")) as StaffRole | null,
    staleTime: 60_000,
  });
export const overviewOptions = () =>
  queryOptions({ ...R, queryKey: ["admin", "overview"], queryFn: () => call<Overview>("admin_overview") });
export const suggestionsOptions = (status: string) =>
  queryOptions({
    ...R,
    queryKey: ["admin", "suggestions", status],
    queryFn: () => call<Suggestion[]>("admin_list_school_suggestions", { _status: status }),
  });
export const changesOptions = (status: string) =>
  queryOptions({
    ...R,
    queryKey: ["admin", "changes", status],
    queryFn: () => call<SchoolChange[]>("admin_list_school_changes", { _status: status }),
  });
export const reportGroupsOptions = (status: string) =>
  queryOptions({
    ...R,
    queryKey: ["admin", "reports", status],
    queryFn: () => call<ReportGroup[]>("admin_list_report_groups", { _status: status }),
  });
export const userReportsOptions = (userId: string) =>
  queryOptions({
    ...R,
    queryKey: ["admin", "user-reports", userId],
    queryFn: () => call<UserReports>("admin_user_reports", { _user: userId }),
  });
export const ticketsOptions = (status: string) =>
  queryOptions({
    ...R,
    queryKey: ["admin", "tickets", status],
    queryFn: () => call<Ticket[]>("admin_list_tickets", { _status: status }),
  });
export const threadOptions = (ticket: string) =>
  queryOptions({
    ...R,
    queryKey: ["admin", "thread", ticket],
    queryFn: () => call<Reply[]>("admin_ticket_thread", { _ticket: ticket }),
  });
export const auditOptions = () =>
  queryOptions({ ...R, queryKey: ["admin", "audit"], queryFn: () => call<AuditEntry[]>("admin_list_audit", { _limit: 200 }) });

export const inboxOptions = () =>
  queryOptions({
    ...R,
    queryKey: ["admin", "inbox"],
    queryFn: () => call<InboxItem[]>("admin_inbox", { _limit: 100 }),
    refetchInterval: (q) => (isMissingFunction(q.state.error) ? false : 30_000),
  });
/** Não lidos da caixa (0 para quem não é da equipe). O cabeçalho pode usar esta mesma query. */
export const unreadCountOptions = () =>
  queryOptions({
    ...R,
    queryKey: ["admin", "unread"],
    // Sem a migração 0006 a função não existe: conta 0 e para de perguntar a cada 30 s.
    queryFn: async () => {
      try {
        return await call<number>("admin_unread_count");
      } catch (e) {
        if (isMissingFunction(e)) return -1;
        throw e;
      }
    },
    select: (n: number) => Math.max(0, n),
    refetchInterval: (q) => (q.state.data === -1 ? false : 30_000),
  });
export const userFlagsOptions = (userId: string) =>
  queryOptions({ ...R, queryKey: ["admin", "flags", userId], queryFn: () => call<UserFlags>("admin_user_flags", { _user: userId }) });

export const adminApi = {
  reviewSuggestion: (id: string, action: "approve" | "merge" | "reject", fields: Record<string, string>) =>
    call<{ ok: boolean }>("admin_review_school_suggestion", { _suggestion: id, _action: action, _fields: fields }),
  reviewChange: (id: string, action: "approve" | "reject", note: string) =>
    call<{ ok: boolean }>("admin_review_school_change", { _request: id, _action: action, _note: note || null }),
  moderate: (user: string, action: string, reason: string) =>
    call<{ ok: boolean; applied: string }>("admin_moderate", { _user: user, _action: action, _reason: reason }),
  reply: (ticket: string, body: string, status: string) =>
    call<{ ok: boolean }>("admin_reply_ticket", { _ticket: ticket, _body: body, _status: status }),
  updateTicket: (ticket: string, status: string, notes: string | null) =>
    call<{ ok: boolean }>("admin_update_ticket", { _ticket: ticket, _status: status, _notes: notes }),
  inboxMore: (before: string) => call<InboxItem[]>("admin_inbox", { _limit: 100, _before: before }),
  markRead: (kind: InboxKind | "all", id: string | null = null) =>
    call<{ ok: boolean; unread: number }>("admin_mark_read", { _kind: kind, _id: id }),
  setStaffSchool: (user: string, on: boolean) =>
    call<{ ok: boolean; changed: boolean }>("admin_set_staff_school", { _target: user, _on: on }),
  setRole: (user: string, role: "moderator" | "admin", on: boolean) =>
    call<{ ok: boolean; changed: boolean }>("admin_set_role", { _target: user, _role: role, _on: on }),
  findUser: (code: string, includePrivate = false) =>
    call<FoundUser | null>("admin_find_user", { _code: code, _include_private: includePrivate }),
};

/** Código de usuário digitado de qualquer jeito -> formato do banco ("lucas #4821" -> "LUCAS#4821"). */
export function normalizeUserCode(raw: string): string {
  const s = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, "");
  const m = s.match(/^([A-Z]{1,10})#?(\d{4})$/);
  return m ? `${m[1]}#${m[2]}` : s;
}

/** Risco de um grupo de denúncias, para ordenar e colorir a fila. */
export function reportRisk(g: Pick<ReportGroup, "grave" | "weighted" | "reporters">): "high" | "medium" | "low" {
  if (g.grave || g.weighted >= 3) return "high";
  if (g.weighted >= 1.5 || g.reporters >= 3) return "medium";
  return "low";
}

/** Erros das funções SQL viram chaves de tradução (admin.errors.<chave>). */
export function errorKey(message: string): string {
  const known = [
    "forbidden",
    "reason_required",
    "already_reviewed",
    "invalid_school",
    "invalid_message",
    "not_found",
    "nothing_to_review",
    "not_allowed",
    "invalid_city",
    "school_reserved",
    "staff_school_locked",
    "cannot_remove_self",
    "last_admin",
    "invalid_role",
  ];
  return known.find((k) => message.includes(k)) ?? "generic";
}

/** Aba do painel onde cada tipo de item da caixa é resolvido. */
export function inboxTab(kind: InboxKind): "suporte" | "denuncias" | "escolas" | "trocas" {
  if (kind === "ticket" || kind === "ticket_reply") return "suporte";
  if (kind === "report") return "denuncias";
  if (kind === "suggestion") return "escolas";
  return "trocas";
}

export type InboxFilter = "all" | "unread" | "pending" | InboxKind;
export function filterInbox(items: InboxItem[], f: InboxFilter): InboxItem[] {
  if (f === "all") return items;
  if (f === "unread") return items.filter((i) => !i.read);
  if (f === "pending") return items.filter((i) => i.pending);
  if (f === "ticket") return items.filter((i) => i.kind === "ticket" || i.kind === "ticket_reply");
  return items.filter((i) => i.kind === f);
}

/** Agrupa por dia ("Hoje", "Ontem" ou a data), mantendo a ordem. */
export function groupByDay(items: InboxItem[], now = new Date()): { day: string; items: InboxItem[] }[] {
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const today = key(now);
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const yesterday = key(y);
  const out: { day: string; items: InboxItem[] }[] = [];
  for (const it of items) {
    const d = new Date(it.created_at);
    const k = key(d);
    const day = k === today ? "today" : k === yesterday ? "yesterday" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    const last = out[out.length - 1];
    if (last && last.day === day) last.items.push(it);
    else out.push({ day, items: [it] });
  }
  return out;
}

/** Quantos itens de cada dia (últimos `days`, o último é hoje). Alimenta os mini-gráficos. */
export function dailySeries(items: Pick<InboxItem, "created_at">[], days = 7, now = new Date()): number[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const out = Array.from({ length: days }, () => 0);
  for (const it of items) {
    const d = new Date(it.created_at);
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const ago = Math.round((start - day) / 86_400_000);
    if (ago >= 0 && ago < days) out[days - 1 - ago]! += 1;
  }
  return out;
}

/** Saudação pela hora local. */
export function greetingKey(d = new Date()): "morning" | "afternoon" | "evening" | "night" {
  const h = d.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "afternoon";
  if (h >= 18) return "evening";
  return "night";
}
