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
  Globe,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { Logo, Avatar } from "@/components/brand/brand";
import { ThemeSwitch } from "@/components/classwars/ui";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
export function PublicHeader() {
  const { t } = useTranslation();
  return (
    <header className="site-header">
      <div className="wrap between">
        <div className="flex">
          <Link to="/" aria-label={t("brand")}>
            <Logo />
          </Link>
          <span className="header-note">{t("landing.footerTag")}</span>
        </div>
        <div className="flex">
          <Link to="/entrar" className="ghost">
            {t("common.enter")}
          </Link>
          <Link to="/entrar" className="btn primary">
            {t("common.create")}
          </Link>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  const { t, i18n } = useTranslation();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <Link to="/">
            <Logo />
          </Link>
          <div className="footer-links">
            <Link to="/termos">{t("legal.terms")}</Link>
            <Link to="/privacidade">{t("legal.privacy")}</Link>
            <Link to="/suporte">{t("nav.support")}</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>{t("landing.disclaimer")}</p>
          <span>{t("landing.rights", { year: new Date().getFullYear() })}</span>
          <button
            className="language flex"
            onClick={() => i18n.changeLanguage(i18n.language === "en" ? "pt-BR" : "en")}
          >
            <Globe size={15} />
            {i18n.language === "en" ? t("settings.en") : t("settings.pt")}
          </button>
        </div>
      </div>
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
  const items = [
    { to: "/inicio" as const, label: t("nav.home"), icon: House },
    { to: "/ranking" as const, label: t("nav.ranking"), icon: Trophy },
    { to: "/jogar" as const, label: t("nav.play"), icon: GameController },
    { to: "/amigos" as const, label: t("nav.friends"), icon: UsersThree },
    { to: "/perfil" as const, label: t("nav.profile"), icon: null },
  ];
  async function theme() {
    if (!profile) return;
    const next = profile.theme === "light" ? "dark" : "light";
    const { error } = await supabase.rpc("update_settings", { fields: { theme: next } });
    if (error) {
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
        <Link to="/inicio">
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
                {Icon ? (
                  <Icon size={20} weight={active ? "fill" : "bold"} />
                ) : (
                  <Avatar
                    id={profile?.avatar_id ?? "avatar-01"}
                    name={profile?.public_name ?? ""}
                    size={24}
                  />
                )}
                <span>{item.label}</span>
                {active && <motion.span className="nav-indicator" layoutId="main-indicator" />}
              </Link>
            );
          })}
        </nav>
        <div className="flex">
          <Link to="/notificacoes" className="icon-btn" aria-label={t("nav.notifications")}>
            <Bell size={20} weight="bold" />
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
              <ThemeSwitch light={profile?.theme === "light"} onChange={() => void theme()} />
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
      pathname !== "/termos" &&
      pathname !== "/privacidade"
    )
      void navigate({ to: "/cadastro" });
    else if (profile.onboarding_completed && ["/", "/entrar", "/cadastro"].includes(pathname))
      void navigate({ to: "/inicio" });
  }, [user, profile, ready, pathname, navigate]);
  return null;
}
export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { profile } = useAuth();
  const app =
    profile?.onboarding_completed &&
    !["/", "/entrar", "/termos", "/privacidade"].includes(pathname) &&
    !pathname.startsWith("/u/");
  return (
    <>
      <AuthRedirect />
      {app ? <AppHeader /> : null}
      {children}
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
