import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/components/classwars/settings";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => meta("Configurações"),
  component: Settings,
});
