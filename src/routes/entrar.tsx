import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { PublicHeader, Footer, safeReturnPath, saveReturnPath } from "@/components/layout/layout";
import { GoogleSignIn } from "@/components/landing/google-sign-in";
import { pageHead } from "@/components/landing/seo";
import { Mascot } from "@/components/landing/mascot";
import { LiveTicker } from "@/components/landing/live-ticker";
import { HeroTitle } from "@/components/landing/hero-title";
import { FloatField } from "@/components/landing/float-field";
import type { CSSProperties } from "react";
import "@/components/landing/home.css";

type Search = { voltar?: string };

export const Route = createFileRoute("/entrar")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const voltar = safeReturnPath(s["voltar"]);
    return voltar ? { voltar } : {};
  },
  head: () =>
    pageHead({
      title: "Entrar",
      description: "Entre no ClassWars com sua conta Google e jogue pela sua escola.",
      path: "/entrar",
    }),
  component: SignIn,
});

function SignIn() {
  const { t } = useTranslation();
  const { voltar } = Route.useSearch();
  useEffect(() => {
    // Guarda já ao abrir: o fluxo OAuth volta para a raiz do site e perde o parâmetro.
    if (voltar) saveReturnPath(voltar);
  }, [voltar]);
  return (
    <div className="cw-public hm">
      <PublicHeader />
      <FloatField className="is-signin" />
      <main className="hm-main hm-signin">
        <div className="hm-signin-box">
          <Mascot mood="wave" line={t("home.signin.hint")} />
          <p className="hm-kicker">{t("site.signin.kicker")}</p>
          <HeroTitle
            className="hm-title-sm"
            words={[t("home.signin.title1"), t("home.signin.title2")]}
            stamp={1}
          />
          <p className="hm-lead">
            {voltar ? t("site.signin.leadBack") : t("site.signin.lead")}
          </p>
          <div className="hm-cta">
            <GoogleSignIn returnTo={voltar} />
          </div>
          <p className="hm-legal">
            {t("site.hero.legal1")} <Link to="/termos">{t("site.footer.terms")}</Link>{" "}
            {t("site.hero.legal2")} <Link to="/privacidade">{t("site.footer.privacy")}</Link>.
          </p>
          <ul className="hm-signin-facts">
            {[t("site.signin.age"), t("site.signin.name"), t("site.signin.google")].map((x, i) => (
              <li key={i} style={{ "--k": i } as CSSProperties}>
                <svg viewBox="0 0 16 16" className="hm-check" aria-hidden="true">
                  <path d="M3 8.5 L6.5 12 L13 4.5" />
                </svg>
                {x}
              </li>
            ))}
          </ul>
        </div>
        <LiveTicker />
      </main>
      <Footer />
    </div>
  );
}
