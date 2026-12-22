import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { meta } from "@/lib/i18n";
import "@/components/match/match.css";
import { OnlineMatchView } from "@/components/match/OnlineMatch";

export const Route = createFileRoute("/_authenticated/partida/$id")({
  head: () => meta("Partida"),
  component: OnlineMatchPage,
});

function OnlineMatchPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  return (
    <OnlineMatchView
      key={id}
      matchId={id}
      onExit={() => void navigate({ to: "/jogar" })}
      onRematch={(next) => void navigate({ to: "/partida/$id", params: { id: next } })}
    />
  );
}
