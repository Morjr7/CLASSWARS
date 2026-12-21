import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { profileOptions, type Profile } from "@/lib/classwars-data";
import i18n from "@/lib/i18n";
const Auth = createContext<{
  user: User | null;
  profile: Profile | null;
  ready: boolean;
  refresh: () => Promise<void>;
}>({ user: null, profile: null, ready: false, refresh: async () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const query = useQueryClient();
  async function refresh() {
    try {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
      if (data.user) {
        const p = await query.fetchQuery(profileOptions(data.user.id));
        setProfile(p);
        document.documentElement.dataset["theme"] = p.theme ?? "dark";
        if (p.locale) i18n.changeLanguage(p.locale);
      } else setProfile(null);
    } finally {
      setReady(true);
    }
  }
  useEffect(() => {
    document.documentElement.dataset["theme"] = localStorage.getItem("classwars-theme") ?? "dark";
    void refresh();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => {
        void refresh();
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, []);
  return <Auth.Provider value={{ user, profile, ready, refresh }}>{children}</Auth.Provider>;
}
export function useAuth() {
  return useContext(Auth);
}
