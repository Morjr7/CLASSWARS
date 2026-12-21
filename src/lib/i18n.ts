import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import pt from "@/locales/pt-BR.json";
import en from "@/locales/en.json";
i18next
  .use(initReactI18next)
  .init({
    resources: { "pt-BR": { translation: pt }, en: { translation: en } },
    lng: "pt-BR",
    fallbackLng: "pt-BR",
    interpolation: { escapeValue: false },
  });
export default i18next;
export function meta(
  title: string,
  description = "Competições de tabuleiro e cartas entre alunos, turmas e escolas. Sua escola contra todas.",
) {
  return {
    meta: [
      { title: `${title} — ClassWars` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — ClassWars` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
