import { createFileRoute } from "@tanstack/react-router";
import { Ranking } from "@/components/classwars/ranking";
import { meta } from "@/lib/i18n";
export const Route = createFileRoute("/_authenticated/ranking")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { category?: string; game?: string; season?: string; scope?: string; demo?: string } => ({
    ...(typeof s["category"] === "string" ? { category: s["category"] } : {}),
    ...(typeof s["game"] === "string" ? { game: s["game"] } : {}),
    ...(typeof s["season"] === "string" ? { season: s["season"] } : {}),
    ...(typeof s["scope"] === "string" ? { scope: s["scope"] } : {}),
    ...(typeof s["demo"] === "string" ? { demo: s["demo"] } : {}),
  }),
  head: () => meta("Ranking"),
  component: Ranking,
});
