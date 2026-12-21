import { createFileRoute } from "@tanstack/react-router";
import { Onboarding } from "@/components/classwars/onboarding";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/cadastro")({
  head: () => meta("Cadastro"),
  component: Onboarding,
});
