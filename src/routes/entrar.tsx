import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { PublicHeader, Footer, safeReturnPath, saveReturnPath } from "@/components/layout/layout";
import { GoogleSignIn } from "@/components/landing/google-sign-in";
import { pageHead } from "@/components/landing/seo";
import { Mascot } from "@/components/landing/mascot";
import { LiveTicker } from "@/components/landing/live-ticker";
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
      <main className="hm-main hm-signin">
        <div className="hm-signin-box">
          <Mascot mood="picked" line={t("home.signin.hint")} />
          <p className="hm-kicker">{t("site.signin.kicker")}</p>
          <h1 className="hm-title hm-title-sm">{t("home.signin.title")}</h1>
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
            <li>{t("site.signin.age")}</li>
            <li>{t("site.signin.name")}</li>
            <li>{t("site.signin.google")}</li>
          </ul>
        </div>
        <LiveTicker />
      </main>
      <Footer />
    </div>
  );
}
