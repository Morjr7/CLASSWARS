import { createFileRoute } from "@tanstack/react-router";
import { Legal } from "@/components/classwars/legal";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/privacidade")({
  head: () => meta("Política de Privacidade"),
  component: () => <Legal privacy />,
});
