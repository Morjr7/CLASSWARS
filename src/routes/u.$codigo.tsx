import { createFileRoute } from "@tanstack/react-router";
import { PublicProfilePage } from "@/components/classwars/profile";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/u/$codigo")({
  head: () => meta("Perfil público"),
  component: PublicProfilePage,
});
