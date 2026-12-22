// Erros do juiz com códigos curtos e estáveis (o navegador traduz por src/locales/features/online.json → online.errors.<code>).
export type MatchErrorCode =
  | "auth_required"
  | "account_unavailable"
  | "invalid_input"
  | "rate_limited"
  | "game_unavailable"
  | "match_not_found"
  | "not_a_player"
  | "match_over"
  | "not_your_turn"
  | "stale_version"
  | "illegal_move"
  | "time_up"
  | "not_timed_out"
  | "match_not_finished"
  | "already_in_match"
  | "challenge_unavailable"
  | "challenge_own"
  | "challenge_limit"
  | "age_bracket"
  | "blocked"
  | "internal";

export class MatchError extends Error {
  constructor(
    public code: MatchErrorCode,
    public detail?: string,
  ) {
    super(detail ? `${code}:${detail}` : code);
    this.name = "MatchError";
  }
}

/** Extrai o código de um erro vindo do servidor (mensagem "codigo" ou "codigo:detalhe"). */
export function errorCode(error: unknown): string {
  const msg = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const code = msg.split(":")[0]?.trim() ?? "";
  return /^[a-z_]+$/.test(code) ? code : "internal";
}
