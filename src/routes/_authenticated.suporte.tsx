import { createFileRoute } from "@tanstack/react-router";
import { Support } from "@/components/classwars/support";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/suporte")({
  head: () => meta("Suporte"),
  component: Support,
});
