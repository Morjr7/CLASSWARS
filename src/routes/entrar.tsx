import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { ShieldCheck } from "@phosphor-icons/react";
import { PublicHeader } from "@/components/layout/layout";
import { SchoolCrest } from "@/components/brand/brand";
import { Button, GoogleMark } from "@/components/classwars/ui";
import { lovable } from "@/integrations/lovable";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/entrar")({
  head: () => meta("Entrar", "Entre no ClassWars com sua conta Google e represente sua escola."),
  component: SignIn,
});
function SignIn() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <>
      <PublicHeader />
      <main className="auth-grid">
        <div className="auth-content">
          <p className="label" style={{ marginBottom: 20 }}>
            {t("landing.tagline")}
          </p>
          <h1>{t("auth.title")}</h1>
          <p className="muted">{t("auth.copy")}</p>
          <Button
            variant="google"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setError(false);
              try {
                const result = await lovable.auth.signInWithOAuth("google", {
                  redirect_uri: window.location.origin,
                });
                if (result.error) setError(true);
              } catch {
                setError(true);
              } finally {
                setBusy(false);
              }
            }}
          >
            <GoogleMark />
            {t("auth.google")}
          </Button>
          {error && (
            <p className="error-text" role="alert">
              {t("common.error")}
            </p>
          )}
          <p className="legal-copy">
            {t("auth.consent")} <Link to="/termos">{t("legal.terms")}</Link> {t("auth.and")}{" "}
            <Link to="/privacidade">{t("legal.privacy")}</Link>.
          </p>
          <p className="help" style={{ marginTop: 18 }}>
            {t("auth.age")}
          </p>
        </div>
        <aside className="auth-side">
          <SchoolCrest id="classwars-sign-in" name="ClassWars" size={96} />
          <h2>{t("auth.sideTitle")}</h2>
          <div className="flex label">
            <ShieldCheck size={20} />
            {t("auth.safe")}
          </div>
        </aside>
      </main>
    </>
  );
}
