import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import pt from "@/locales/pt-BR.json";
import en from "@/locales/en.json";

// Textos por área ficam em src/locales/features/<area>.json no formato
// { "pt-BR": { "<area>": { ... } }, "en": { "<area>": { ... } } }
// e são juntados aqui. Assim cada parte do site edita só o próprio arquivo.
type Dict = Record<string, unknown>;
const features = import.meta.glob<{ default: Record<string, Dict> }>("../locales/features/*.json", {
  eager: true,
});
function merge(base: Dict, extra: Dict): Dict {
  const out: Dict = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    const cur = out[k];
    out[k] =
      cur && typeof cur === "object" && v && typeof v === "object" && !Array.isArray(v)
        ? merge(cur as Dict, v as Dict)
        : v;
  }
  return out;
}
let ptAll: Dict = pt as Dict;
let enAll: Dict = en as Dict;
for (const mod of Object.values(features)) {
  ptAll = merge(ptAll, mod.default["pt-BR"] ?? {});
  enAll = merge(enAll, mod.default["en"] ?? {});
}

i18next
  .use(initReactI18next)
  .init({
    resources: { "pt-BR": { translation: ptAll }, en: { translation: enAll } },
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
