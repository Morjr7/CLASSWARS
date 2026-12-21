import { createFileRoute } from "@tanstack/react-router";
import { Notifications } from "@/components/classwars/support";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/notificacoes")({
  head: () => meta("Notificações"),
  component: Notifications,
});
