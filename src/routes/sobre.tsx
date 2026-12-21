import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { Reveal } from "@/components/layout/motion";
import { pageHead } from "@/components/landing/seo";

// E-mail público de contato. Vazio até o dono criar um (ex.: contato@classwarsapp.com).
const CONTACT_EMAIL = "";

type Section = { id: string; title: string; body: string[] };

export const Route = createFileRoute("/sobre")({
  head: () =>
    pageHead({
      title: "Sobre",
      description:
        "O que é o ClassWars, como funciona o ranking entre escolas, como a gente cuida da segurança e como falar com a gente.",
      path: "/sobre",
    }),
  component: About,
});

function About() {
  const { t } = useTranslation();
  const sections = t("site.about.sections", { returnObjects: true }) as Section[];
  const email = CONTACT_EMAIL;
  return (
    <div className="cw-public">
      <PublicHeader />
      <main className="cw-page">
        <header className="cw-page-head">
          <p className="cw-page-kicker">{t("site.about.kicker")}</p>
          <h1 className="cw-page-title">{t("site.about.title")}</h1>
          <p className="cw-page-lead">{t("site.about.lead")}</p>
        </header>
        <div className="cw-page-sections">
          {Array.isArray(sections) &&
            sections.map((s, i) => (
              <Reveal as="section" key={s.id} id={s.id} delay={i * 80} className="cw-page-section">
                <h2>{s.title}</h2>
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </Reveal>
            ))}
        </div>
        <div className="cw-page-split">
          <section id="contato">
            <h2>{t("site.about.contactTitle")}</h2>
            <p>{t("site.about.contactLogged")}</p>
            <p>
              {email ? (
                <>
                  {t("site.about.contactEmailLabel")} <a href={`mailto:${email}`}>{email}</a>
                </>
              ) : (
                t("site.about.contactNoEmail")
              )}
            </p>
            <Link to="/suporte" className="btn primary" data-burst>
              {t("site.about.contactSupport")}
            </Link>
          </section>
          <section id="creditos">
            <h2>{t("site.about.creditsTitle")}</h2>
            <p>{t("site.about.credits")}</p>
            <p>
              <a
                href="https://github.com/official-stockfish/Stockfish"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("site.about.creditsLink")}
              </a>
            </p>
            <p>
              {t("site.about.safernet")}{" "}
              <a
                href="https://new.safernet.org.br/denuncie"
                target="_blank"
                rel="noopener noreferrer"
              >
                SaferNet
              </a>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
