import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { profileOptions } from "@/lib/classwars-data";
import { Loading } from "@/components/classwars/ui";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location, context }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/entrar" });
    const profile = await context.queryClient.ensureQueryData(profileOptions(data.user.id));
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
