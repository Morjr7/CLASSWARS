import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  House,
  Trophy,
  GameController,
  UsersThree,
  Bell,
  Gear,
  SignOut,
  Lifebuoy,
  ShieldStar,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationOptions, schoolOptions } from "@/lib/classwars-data";
import { Logo, Avatar, StaffBadge } from "@/components/brand/brand";
import { ThemeSwitch, useLocalTheme } from "@/components/layout/ThemeSwitch";
import { PixelBurst } from "@/components/layout/motion";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SoundToggle } from "@/components/classwars/sound-toggle";
import { InboxBadge } from "@/components/admin/inbox";
/** Páginas abertas a todos: sem cabeçalho do app e sem desvio obrigatório para o cadastro. */
const PUBLIC_PATHS = ["/", "/entrar", "/termos", "/privacidade", "/sobre", "/faq", "/verificar"];
const PUBLIC_PREFIXES = ["/u/", "/desafio/"];
export function isPublicPath(pathname: string) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PUBLIC_PATHS.includes(path) || PUBLIC_PREFIXES.some((p) => path.startsWith(p));
}
/** Caminho interno para onde o usuário volta depois do login (ex.: /desafio/ABC123). */
const RETURN_KEY = "classwars-return-to";
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Só caminhos internos: começa com "/" mas não com "//" nem "/\\" (evita redirecionamento aberto).
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if ([...value].some((c) => c.charCodeAt(0) < 32) || value.length > 300) return null;
  return value;
}
export function saveReturnPath(value: unknown) {
  const path = safeReturnPath(value);
  try {
    if (path) sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    /* sem armazenamento: o usuário cai no início */
  }
}
function takeReturnPath() {
  try {
    const path = safeReturnPath(sessionStorage.getItem(RETURN_KEY));
    sessionStorage.removeItem(RETURN_KEY);
    return path;
  } catch {
    return null;
  }
}
export function PublicHeader({ minimal = false }: { minimal?: boolean }) {
  const { t } = useTranslation();
  const [light, setLight] = useLocalTheme();
  const { pathname } = useLocation();
  const { user, refresh } = useAuth();
  const query = useQueryClient();
  const navigate = useNavigate();
  return (
    <header className="cw-public-header">
      <Link to="/" aria-label={t("site.home")} className="cw-header-logo">
        <Logo />
      </Link>
      <nav aria-label={t("site.header.nav")} className="cw-header-actions">
        <ThemeSwitch light={light} onChange={setLight} />
        {user ? (
          <button
            type="button"
            className="btn cw-header-enter"
            onClick={async () => {
              await supabase.auth.signOut();
              query.clear();
              await refresh();
              await navigate({ to: "/" });
            }}
          >
            {t("site.header.logout")}
          </button>
        ) : (
          !minimal &&
          pathname !== "/entrar" && (
            <Link to="/entrar" className="btn cw-header-enter" data-burst>
              {t("common.enter")}
            </Link>
          )
        )}
      </nav>
    </header>
  );
}
export function Footer() {
  const { t, i18n } = useTranslation();
  const english = i18n.language.startsWith("en");
  return (
    <footer className="cw-footer">
      <div className="cw-footer-row">
        <div className="cw-footer-brand">
          <Link to="/" aria-label={t("site.home")}>
            <Logo />
          </Link>
          <span>{t("site.footer.rights", { year: 2026 })}</span>
        </div>
        <nav aria-label={t("site.footer.nav")} className="cw-footer-links">
          <Link to="/sobre">{t("site.footer.about")}</Link>
          <Link to="/faq">{t("site.footer.faq")}</Link>
          <Link to="/termos">{t("site.footer.terms")}</Link>
          <Link to="/privacidade">{t("site.footer.privacy")}</Link>
          <Link to="/verificar">{t("site.footer.verify")}</Link>
          <Link to="/sobre" hash="contato">
            {t("site.footer.contact")}
          </Link>
        </nav>
        <button
          type="button"
          className="cw-footer-language"
          aria-label={t("site.footer.language")}
          onClick={() => {
            const next = english ? "pt-BR" : "en";
            document.documentElement.lang = next;
            void i18n.changeLanguage(next);
          }}
        >
          <span aria-hidden="true" className={english ? "" : "on"}>
            PT
          </span>
          <span aria-hidden="true" className={english ? "on" : ""}>
            EN
          </span>
        </button>
      </div>
      <p className="cw-footer-note">{t("site.footer.note")}</p>
    </footer>
  );
}
export function AppHeader() {
  const { t } = useTranslation();
  const { profile, user, refresh } = useAuth();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const reduced = useReducedMotion();
  const query = useQueryClient();
  const navigate = useNavigate();
  const mySchool = useQuery(schoolOptions(profile?.school_id ?? null)).data as
    { network?: string | null } | null | undefined;
  const [staff, setStaff] = useState<string | null>(null);
  const unread = (
    useQuery({ ...notificationOptions(user?.id ?? ""), enabled: Boolean(user?.id) }).data ?? []
  ).filter((n) => !n.read_at).length;
  useEffect(() => {
    if (!user) return;
    let alive = true;
    void (supabase.rpc as unknown as (n: string) => Promise<{ data: unknown }>)("my_staff_role")
      .then(({ data }) => {
        if (alive) setStaff(typeof data === "string" ? data : null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [user]);
  const items = [
    { to: "/inicio" as const, label: t("nav.home"), icon: House },
    { to: "/ranking" as const, label: t("nav.ranking"), icon: Trophy },
    { to: "/jogar" as const, label: t("nav.play"), icon: GameController },
    { to: "/amigos" as const, label: t("nav.friends"), icon: UsersThree },
    { to: "/perfil" as const, label: t("nav.profile"), icon: null },
  ];
  async function theme(light: boolean) {
    if (!profile) return;
    const next = light ? "light" : "dark";
    // Aplica na hora (a animação não espera o servidor); se falhar, volta.
    document.documentElement.dataset["theme"] = next;
    const { error } = await supabase.rpc("update_settings", { fields: { theme: next } });
    if (error) {
      document.documentElement.dataset["theme"] = profile.theme === "light" ? "light" : "dark";
      toast.error(t("common.error"));
      return;
    }
    localStorage.setItem("classwars-theme", next);
    document.documentElement.dataset["theme"] = next;
    await query.invalidateQueries({ queryKey: ["profile"] });
    await refresh();
  }
  return (
    <header className="app-header">
      <div className="wrap">
        <Link to="/inicio" className="cw-logo-link" key={location.pathname}>
          <Logo />
        </Link>
        <nav className="app-nav" aria-label={t("nav.label")}>
          {items.map((item) => {
            const active =
              location.pathname === item.to ||
              (item.to === "/jogar" && location.pathname.startsWith("/jogar/"));
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="nav-item"
                data-nav={item.to.slice(1)}
                aria-current={active ? "page" : undefined}
              >
                {active && (
                  <motion.span
                    className="nav-active"
                    layoutId="main-active"
                    transition={
                      reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 35 }
                    }
                  />
                )}
                <span className="nav-icon" data-avatar={Icon ? undefined : true}>
                  {Icon ? (
                    <Icon size={20} weight={active ? "fill" : "bold"} />
                  ) : (
                    <Avatar
                      id={profile?.avatar_id ?? "avatar-01"}
                      name={profile?.public_name ?? ""}
                      size={24}
                    />
                  )}
                </span>
                <span className="nav-label">{item.label}</span>
                {active && <motion.span className="nav-indicator" layoutId="main-indicator" />}
              </Link>
            );
          })}
        </nav>
        <div className="app-header-tools">
          {(mySchool?.network === "equipe" || staff === "admin") && (
            <span className="cw-staff-head">
              <StaffBadge size={22} />
            </span>
          )}
          {staff && (
            <Link
              to="/admin"
              className="icon-btn cw-staff-link"
              aria-label={t("design.admin")}
              title={t("design.admin")}
            >
              <ShieldStar size={20} weight="fill" />
              <InboxBadge />
            </Link>
          )}
          <SoundToggle className="icon-btn" />
          <Link to="/notificacoes" className="icon-btn cw-bell"
            data-unread={unread > 0 ? "" : undefined}
            aria-label={t("nav.notifications")}
          >
            <Bell size={20} weight={unread > 0 ? "fill" : "bold"} />
            {unread > 0 && <span className="cw-bell-dot" aria-hidden="true" />}
          </Link>
          <button
            className="icon-btn"
            aria-label={t("nav.settings")}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Avatar
              id={profile?.avatar_id ?? "avatar-01"}
              name={profile?.public_name ?? ""}
              size={30}
            />
          </button>
        </div>
        {menu && (
          <div className="avatar-menu">
            <Link to="/configuracoes" onClick={() => setMenu(false)}>
              <Gear size={19} />
              {t("nav.settings")}
            </Link>
            <Link to="/suporte" onClick={() => setMenu(false)}>
              <Lifebuoy size={19} />
              {t("nav.support")}
            </Link>
            <div className="between" style={{ padding: 10 }}>
              <span>{t("settings.appearance")}</span>
              <ThemeSwitch light={profile?.theme === "light"} onChange={(v) => void theme(v)} />
            </div>
            <button
              className="ghost"
              onClick={async () => {
                await supabase.auth.signOut();
                query.clear();
                await refresh();
                await navigate({ to: "/entrar" });
              }}
            >
              <SignOut size={19} />
              {t("settings.logout")}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
export function AuthRedirect() {
  const { user, profile, ready } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!ready || !user || !profile) return;
    if (profile.blocked_underage) {
      void supabase.auth.signOut();
      return;
    }
    if (profile.status !== "active") return;
    if (
      !profile.onboarding_completed &&
      pathname !== "/cadastro" &&
      (pathname === "/" || pathname === "/entrar" || !isPublicPath(pathname))
    )
      void navigate({ to: "/cadastro" });
    else if (profile.onboarding_completed && ["/", "/entrar", "/cadastro"].includes(pathname)) {
      const back = takeReturnPath();
      if (back) void navigate({ href: back });
      else void navigate({ to: "/inicio" });
    }
  }, [user, profile, ready, pathname, navigate]);
  return null;
}
export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const app = profile?.onboarding_completed && !isPublicPath(pathname);
  // Modo partida: some a barra de baixo para o tabuleiro/mesa usar a tela toda.
  const inMatch = /^\/jogar\/[^/]+\/computador/.test(pathname) || pathname.startsWith("/partida/");
  useEffect(() => {
    document.documentElement.dataset["inMatch"] = inMatch ? "1" : "0";
  }, [inMatch]);
  return (
    <>
      <a href="#conteudo" className="cw-skip-link">
        {t("site.skip")}
      </a>
      <AuthRedirect />
      <PixelBurst />
      {app ? <AppHeader /> : null}
      <div id="conteudo" tabIndex={-1} className="cw-content-anchor">
        {children}
      </div>
    </>
  );
}
export function ConnectionNotice() {
  const [offline, setOffline] = useState(false);
  const { t } = useTranslation();
  useEffect(() => {
    const on = () => setOffline(!navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);
  return offline ? (
    <div role="status" className="notice">
      {t("common.offline")}
    </div>
  ) : null;
}
