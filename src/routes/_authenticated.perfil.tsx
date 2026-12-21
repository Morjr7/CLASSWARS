import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/classwars/profile";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/perfil")({
  head: () => meta("Seu perfil"),
  component: ProfilePage,
});
