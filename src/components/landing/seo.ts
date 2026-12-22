/*
 * Cabeçalho (title, description, Open Graph, Twitter, canonical) das páginas públicas.
 * SITE_URL: troque para https://classwarsapp.com quando o domínio próprio estiver no ar
 * (também em public/robots.txt e public/sitemap.xml).
 */
export const SITE_URL: string =
  (import.meta.env["VITE_SITE_URL"] as string | undefined)?.replace(/\/$/, "") || "https://classwars.lovable.app";
export const OG_IMAGE = `${SITE_URL}/og.png`;

export function pageHead({
  title,
  description,
  path,
  rawTitle = false,
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  rawTitle?: boolean;
  noindex?: boolean;
}) {
  const full = rawTitle ? title : `${title} — ClassWars`;
  const url = `${SITE_URL}${path}`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
      { property: "og:site_name", content: "ClassWars" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "ClassWars — Sua escola contra todas" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: full },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
