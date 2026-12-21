import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/classwars/dashboard";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/inicio")({
  head: () => meta("Início"),
  component: Home,
});
