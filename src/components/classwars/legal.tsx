import { useTranslation } from "react-i18next";
import { PublicHeader, Footer } from "@/components/layout/layout";
export function Legal({ privacy = false }: { privacy?: boolean }) {
  const { t } = useTranslation();
  return (
    <>
      <PublicHeader />
      <main className="legal">
        <h1>{t(privacy ? "legal.privacy" : "legal.terms")}</h1>
        <div className="notice">{t("legal.provisional")}</div>
        <nav className="legal-toc" aria-label={t("legal.contents")}>
          {Array.from({ length: 10 }, (_, i) => (
            <a key={i} href={`#section-${i}`}>
              {t(`legal.sections.${i}`)}
            </a>
          ))}
        </nav>
        {Array.from({ length: 10 }, (_, i) => (
          <section id={`section-${i}`} key={i}>
            <h2>{t(`legal.sections.${i}`)}</h2>
            <p>{t(`legal.paragraphs.${i}`)}</p>
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}
