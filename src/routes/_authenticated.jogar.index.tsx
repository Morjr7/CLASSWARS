import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { usePlayer } from "@/hooks/use-player";
import { ratingsOptions } from "@/lib/classwars-data";
import { meta } from "@/lib/i18n";
import { LobbyGrid, LobbyHeader } from "@/components/match/Lobby";

export const Route = createFileRoute("/_authenticated/jogar/")({
  head: () => meta("Jogar"),
  // Busca os ratings no preload/loader (não só ao renderizar), sem bloquear a troca de página.
  loader: ({ context }) => {
    const id = (context as { userId?: string }).userId;
    if (id) void context.queryClient.prefetchQuery(ratingsOptions(id));
  },
  component: LobbyPage,
});

function LobbyPage() {
  const p = usePlayer();
  // Sem suspense: o lobby aparece na hora e os ratings entram quando chegarem.
  const ratings = useQuery(ratingsOptions(p.id)).data ?? [];
  return (
    <main className="app-main">
      <LobbyHeader />
      <LobbyGrid ratings={ratings} />
    </main>
  );
}
