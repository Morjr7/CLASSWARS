import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { pageHead } from "@/components/landing/seo";
import pt from "@/locales/features/site.json";

type Item = { q: string; a: string };

export const Route = createFileRoute("/faq")({
  head: () => {
    const items = pt["pt-BR"].site.faq.items as Item[];
    return {
      ...pageHead({
        title: "Dúvidas frequentes",
        description:
          "É de graça? Precisa da escola autorizar? Quem vê meu telefone? Como apagar a conta? Respostas diretas sobre o ClassWars.",
        path: "/faq",
      }),
      // Dados estruturados para o Google mostrar as perguntas na busca.
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((i) => ({
              "@type": "Question",
              name: i.q,
              acceptedAnswer: { "@type": "Answer", text: i.a },
            })),
          }),
        },
      ],
    };
  },
  component: Faq,
});

function Faq() {
  const { t } = useTranslation();
  const items = t("site.faq.items", { returnObjects: true }) as Item[];
  return (
    <div className="cw-public">
      <PublicHeader />
      <main className="cw-page">
        <header className="cw-page-head">
          <p className="cw-page-kicker">{t("site.faq.kicker")}</p>
          <h1 className="cw-page-title">{t("site.faq.title")}</h1>
        </header>
        <div className="cw-faq">
          {Array.isArray(items) &&
            items.map((item, i) => (
              <details key={item.q}>
                <summary>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <span>{item.q}</span>
                  <span className="cw-faq-plus" aria-hidden="true" />
                </summary>
                <p className="cw-faq-answer">{item.a}</p>
              </details>
            ))}
        </div>
        <div className="cw-page-cta">
          <span>{t("site.faq.still")}</span>
          <Link to="/sobre" hash="contato" className="btn" data-burst>
            {t("site.faq.contact")}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
