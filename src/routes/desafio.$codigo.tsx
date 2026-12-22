import { diagonalWipe } from "@/components/fx";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sword } from "@phosphor-icons/react";
import "@/components/match/match.css";
import { PublicHeader } from "@/components/layout/layout";
import { useAuth } from "@/hooks/use-auth";
import { meta } from "@/lib/i18n";
import { acceptChallenge } from "@/components/match/online";

export const Route = createFileRoute("/desafio/$codigo")({
  ssr: false,
  head: () => meta("Você foi desafiado", "Aceite o desafio e jogue pela sua escola no ClassWars."),
  component: ChallengePage,
});

/** Código do desafio: só letras/números/hífen, até 32 caracteres. Qualquer outra coisa é inválida. */
function cleanCode(raw: string): string | null {
  const c = raw.trim();
  return /^[A-Za-z0-9-]{4,32}$/.test(c) ? c : null;
}

function ChallengePage() {
  const { codigo } = Route.useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, profile, ready } = useAuth();
  const code = cleanCode(codigo);
  const [state, setState] = useState<"idle" | "busy" | "invalid" | "unavailable">(
    code ? "idle" : "invalid",
  );
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const tried = useRef(false);
  const logged = ready && !!user && !!profile?.onboarding_completed;

  const accept = async () => {
    if (!code) return;
    setState("busy");
    try {
      const { matchId } = await acceptChallenge(code);
      await diagonalWipe(() => navigate({ to: "/partida/$id", params: { id: matchId } }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "challenge_unavailable";
      setErrorCode(msg);
      setState(msg === "unavailable" ? "unavailable" : "invalid");
    }
  };

  // Sem sessão: vai direto para o login e volta para cá depois.
  useEffect(() => {
    if (ready && !user && code)
      window.location.replace(`/entrar?voltar=${encodeURIComponent(`/desafio/${code}`)}`);
  }, [ready, user, code]);

  // Voltou do login com o link: aceita sozinho uma vez.
  useEffect(() => {
    if (logged && code && !tried.current) {
      tried.current = true;
      void accept();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logged, code]);

  return (
    <>
      {!logged && <PublicHeader />}
      <main className="app-main" style={{ maxWidth: 560 }}>
        <div className="gm-hero" style={{ gridTemplateColumns: "1fr" }}>
          <div>
            <p className="label">{code ? t("match.invite.code", { code }) : ""}</p>
            <h1>{t("match.invite.title")}</h1>
            <p className="muted" style={{ marginTop: 10 }}>
              {t("match.invite.copy")}
            </p>
          </div>
        </div>
        <div className="stack">
          {state === "invalid" && (
            <p className="gm-notice" role="alert">
              {t(`online.errors.${errorCode ?? ""}`, { defaultValue: t("match.invite.invalid") })}
            </p>
          )}
          {state === "unavailable" && (
            <p className="gm-notice" role="alert">
              {t("match.challenge.unavailable")}
            </p>
          )}
          {state === "busy" && <p className="muted">{t("match.invite.accepting")}</p>}
          {code && state !== "busy" && state !== "invalid" ? (
            logged ? (
              <button
                type="button"
                className="btn primary cw-press cw-cta"
                onClick={() => void accept()}
              >
                <Sword size={16} weight="bold" />
                {t("match.invite.accept")}
              </button>
            ) : (
              <a
                className="btn primary cw-press cw-cta"
                href={`/entrar?voltar=${encodeURIComponent(`/desafio/${code}`)}`}
              >
                <Sword size={16} weight="bold" />
                {t("match.invite.login")}
              </a>
            )
          ) : null}
          <Link to="/" className="ghost">
            {t("match.invite.home")}
          </Link>
        </div>
      </main>
    </>
  );
}
