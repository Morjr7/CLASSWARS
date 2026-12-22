import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { profileOptions } from "@/lib/classwars-data";
import { Loading } from "@/components/classwars/ui";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location, context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/entrar" });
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
