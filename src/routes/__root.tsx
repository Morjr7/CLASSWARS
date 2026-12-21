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
import appCss from "../styles.css?url";
import "@/lib/i18n";
import { AuthProvider } from "@/hooks/use-auth";
import { AppShell, ConnectionNotice } from "@/components/layout/layout";
import { Loading, Button } from "@/components/classwars/ui";
import { reportLovableError } from "@/lib/lovable-error-reporting";
function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="app-main stack">
      <h1>404</h1>
      <p>{t("common.noResults")}</p>
      <Link to="/" className="btn">
        {t("nav.home")}
      </Link>
    </main>
  );
}
function ErrorPage({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "classwars-root" });
  }, [error]);
  return (
    <main className="app-main stack">
      <h1>{t("common.error")}</h1>
      <Button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        {t("common.retry")}
      </Button>
      <Link to="/">{t("nav.home")}</Link>
    </main>
  );
}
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
      { property: "og:description", content: "Sua turma. Seu time. Sua vez." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#0A0A0A" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75,800;75,900;100,400;100,500;100,600;100,700&family=Instrument+Serif:ital@1&family=JetBrains+Mono:wght@400;700&display=swap",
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
    <html lang="pt-BR">
      <head>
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
        <AppShell>
          <ConnectionNotice />
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </AppShell>
        <Toaster toastOptions={{ className: "toast" }} position="bottom-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
