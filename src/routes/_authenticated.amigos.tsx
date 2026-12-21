import { createFileRoute } from "@tanstack/react-router";
import { Friends } from "@/components/classwars/friends";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/amigos")({
  head: () => meta("Amigos"),
  component: Friends,
});
