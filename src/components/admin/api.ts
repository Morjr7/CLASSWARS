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

const as = <T,>(data: Json | null) => data as unknown as T;

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  // O nome vem sempre de uma constante deste arquivo; os tipos ficam em types.ts.
  const { data, error } = await (supabase.rpc as unknown as (
    f: string,
    a: Record<string, unknown>,
  ) => Promise<{ data: Json | null; error: { message: string } | null }>)(fn, args);
  if (error) throw new Error(error.message);
  return as<T>(data);
}

export const staffRoleOptions = (userId: string) =>
  queryOptions({
    queryKey: ["staff-role", userId],
    queryFn: async () => (await call<string | null>("my_staff_role")) as StaffRole | null,
    staleTime: 60_000,
  });
export const overviewOptions = () =>
  queryOptions({ queryKey: ["admin", "overview"], queryFn: () => call<Overview>("admin_overview") });
export const suggestionsOptions = (status: string) =>
  queryOptions({
    queryKey: ["admin", "suggestions", status],
    queryFn: () => call<Suggestion[]>("admin_list_school_suggestions", { _status: status }),
  });
export const changesOptions = (status: string) =>
  queryOptions({
    queryKey: ["admin", "changes", status],
    queryFn: () => call<SchoolChange[]>("admin_list_school_changes", { _status: status }),
  });
export const reportGroupsOptions = (status: string) =>
  queryOptions({
    queryKey: ["admin", "reports", status],
    queryFn: () => call<ReportGroup[]>("admin_list_report_groups", { _status: status }),
  });
export const userReportsOptions = (userId: string) =>
  queryOptions({
    queryKey: ["admin", "user-reports", userId],
    queryFn: () => call<UserReports>("admin_user_reports", { _user: userId }),
  });
export const ticketsOptions = (status: string) =>
  queryOptions({
    queryKey: ["admin", "tickets", status],
    queryFn: () => call<Ticket[]>("admin_list_tickets", { _status: status }),
  });
export const threadOptions = (ticket: string) =>
  queryOptions({
    queryKey: ["admin", "thread", ticket],
    queryFn: () => call<Reply[]>("admin_ticket_thread", { _ticket: ticket }),
  });
export const auditOptions = () =>
  queryOptions({ queryKey: ["admin", "audit"], queryFn: () => call<AuditEntry[]>("admin_list_audit", { _limit: 200 }) });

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
  ];
  return known.find((k) => message.includes(k)) ?? "generic";
}
