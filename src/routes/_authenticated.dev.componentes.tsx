import { createFileRoute } from "@tanstack/react-router";
import { DevComponents } from "@/components/classwars/dev";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/dev/componentes")({
  head: () => meta("Componentes"),
  component: DevComponents,
});
