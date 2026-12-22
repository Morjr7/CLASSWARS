import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { usePlayer } from "@/hooks/use-player";
import { ratingsOptions } from "@/lib/classwars-data";
import { meta } from "@/lib/i18n";
import { LobbyGrid, LobbyHeader } from "@/components/match/Lobby";

export const Route = createFileRoute("/_authenticated/jogar/")({
  head: () => meta("Jogar"),
  component: LobbyPage,
});

function LobbyPage() {
  const p = usePlayer();
  const ratings = useSuspenseQuery(ratingsOptions(p.id)).data;
  return (
    <main className="app-main">
      <LobbyHeader />
      <LobbyGrid ratings={ratings} />
    </main>
  );
}
