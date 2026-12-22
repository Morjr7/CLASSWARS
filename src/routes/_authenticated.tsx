import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { profileOptions } from "@/lib/classwars-data";
import { Loading } from "@/components/classwars/ui";
// getUser() vai ao servidor de auth a cada chamada; rodava em TODA troca de página e segurava a
// navegação por uma ida e volta de rede. Valida uma vez por usuário; depois basta a sessão local.
let verifiedUserId: string | null = null;

async function currentUser() {
  const { data: s } = await supabase.auth.getSession();
  const local = s.session?.user ?? null;
  if (local && local.id === verifiedUserId) return local;
  const { data } = await supabase.auth.getUser();
  verifiedUserId = data.user?.id ?? null;
  return data.user;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location, context }) => {
    const user = await currentUser();
    if (!user) throw redirect({ to: "/entrar" });
    const data = { user };
    let profile = await context.queryClient.ensureQueryData(profileOptions(data.user.id));
    if (profile.status !== "active" && !profile.blocked_underage) {
      // Suspensão vencida: pede ao banco para reativar antes de deslogar (função da migração 0004;
      // se ainda não foi aplicada, o erro é ignorado e vale o comportamento antigo).
      const refreshed = await supabase.rpc("refresh_my_status");
      if (!refreshed.error) {
        profile = await context.queryClient.fetchQuery({ ...profileOptions(data.user.id), staleTime: 0 });
      }
    }
    if (profile.blocked_underage || profile.status !== "active") {
      verifiedUserId = null;
      await supabase.auth.signOut();
      throw redirect({ to: "/entrar" });
    }
    if (!profile.onboarding_completed && location.pathname !== "/cadastro")
      throw redirect({ to: "/cadastro" });
    if (profile.onboarding_completed && location.pathname === "/cadastro")
      throw redirect({ to: "/inicio" });
    return { userId: data.user.id };
  },
  component: () => <Outlet />,
  pendingComponent: Loading,
});
