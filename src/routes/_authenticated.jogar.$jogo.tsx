import { createFileRoute } from "@tanstack/react-router";
import { Game } from "@/components/classwars/dashboard";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/jogar/$jogo")({
  head: () => meta("Seu próximo jogo"),
  component: Game,
});
