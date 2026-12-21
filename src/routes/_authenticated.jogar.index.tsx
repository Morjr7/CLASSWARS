import { createFileRoute } from "@tanstack/react-router";
import { Play } from "@/components/classwars/dashboard";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/jogar/")({
  head: () => meta("Jogar"),
  component: Play,
});
