import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import appCss from "../styles.css?url";
import "@/lib/i18n";
import { AuthProvider } from "@/hooks/use-auth";
import { AppShell, ConnectionNotice, PublicHeader, Footer } from "@/components/layout/layout";
import { SegmentDigit } from "@/components/landing/scoreboard";
import { Loading, Button } from "@/components/classwars/ui";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { EmptyMascot } from "@/components/brand/empty-mascot";
function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="cw-public">
      <PublicHeader />
      <main className="cw-lost">
        <p className="cw-page-kicker">{t("site.notFound.kicker")}</p>
        <div className="cw-lost-code" aria-hidden="true">
          <SegmentDigit char="4" />
          <SegmentDigit char="0" />
          <SegmentDigit char="4" />
        </div>
        <h1>{t("site.notFound.title")}</h1>
        <EmptyMascot pose="search" />
        <p>{t("site.notFound.text")}</p>
        <div className="cw-lost-actions">
          <Link to="/" className="btn primary" data-burst>
            {t("site.notFound.home")}
          </Link>
          <Link to="/faq" className="btn">
            {t("site.notFound.faq")}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
function ErrorPage({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "classwars-root" });
  }, [error]);
  return (
    <main className="cw-lost" role="alert">
      <p className="cw-page-kicker">{t("site.error.kicker")}</p>
      <h1>{t("site.error.title")}</h1>
      <p>{t("site.error.text")}</p>
      <div className="cw-lost-actions">
        <Button
          variant="primary"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          {t("site.error.retry")}
        </Button>
        <Link to="/" className="btn">
          {t("site.error.home")}
        </Link>
      </div>
    </main>
  );
}
// Aplica o tema salvo antes da primeira pintura (evita piscar escuro para quem usa o claro).
const THEME_BOOT =
  "try{var t=localStorage.getItem('classwars-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}";
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "ClassWars — Sua escola contra todas" },
      {
        name: "description",
        content: "Competições de jogos de tabuleiro e cartas entre alunos, turmas e escolas.",
      },
      { property: "og:title", content: "ClassWars — Sua escola contra todas" },
      {
        property: "og:description",
        content:
          "Sua escola contra todas. Xadrez, damas, dominó, batalha naval e truco valendo ponto pra sua escola.",
      },
      { property: "og:image", content: "https://classwars.lovable.app/og.png" },
      { name: "color-scheme", content: "dark light" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0A0A0A" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75,800;75,900;100,400;100,500;100,600;100,700&family=JetBrains+Mono:wght@400;700&display=swap",
      },
    ],
  }),
  shellComponent: Shell,
  component: Root,
  notFoundComponent: NotFound,
  errorComponent: ErrorPage,
});
function Shell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
function Root() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
        <AppShell>
          <ConnectionNotice />
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </AppShell>
        </MotionConfig>
        <Toaster toastOptions={{ className: "toast" }} position="bottom-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
