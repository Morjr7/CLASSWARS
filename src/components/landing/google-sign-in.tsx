import { useState } from "react";
import { useTranslation } from "react-i18next";
import { GoogleMark } from "@/components/classwars/ui";
import { lovable } from "@/integrations/lovable";
import { saveReturnPath } from "@/components/layout/layout";

/** Botão "Entrar com Google". Guarda o caminho de volta antes de sair para o Google. */
export function GoogleSignIn({
  returnTo,
  className = "",
  label,
}: {
  returnTo?: string | null | undefined;
  className?: string;
  label?: string | undefined;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  // Pressionar elástico: ao soltar, o botão "quica" (a classe sai no fim da animação).
  const [boing, setBoing] = useState(0);
  return (
    <div className={`cw-google ${className}`}>
      <button
        type="button"
        className={`btn google cw-google-button ${boing ? "is-boing" : ""}`}
        aria-busy={busy}
        disabled={busy}
        data-burst
        onPointerUp={() => setBoing((n) => n + 1)}
        onAnimationEnd={(e) => {
          if (e.animationName === "hm-boing") setBoing(0);
        }}
        onClick={async () => {
          setBusy(true);
          setError(false);
          if (returnTo) saveReturnPath(returnTo);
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
        <span className="cw-google-shine" aria-hidden="true" />
        <span className="cw-google-mark">
          <GoogleMark />
        </span>
        <span>{busy ? t("site.google.busy") : (label ?? t("site.google.cta"))}</span>
      </button>
      {error && (
        <p className="cw-google-error" role="alert">
          {t("site.google.error")}
        </p>
      )}
    </div>
  );
}
