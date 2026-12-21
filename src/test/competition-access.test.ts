import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { ratingsOptions, medalsOptions, historyOptions } from "@/lib/classwars-data";

const { from, calls } = vi.hoisted(() => ({
  from: vi.fn(),
  calls: [] as { table: string; columns: string }[],
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));

beforeEach(() => {
  calls.length = 0;
  from.mockReset();
  from.mockImplementation((table: string) => {
    const chain = {
      select: (columns: string) => {
        calls.push({ table, columns });
        return chain;
      },
      eq: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    return chain;
  });
});

describe("Competition record access", () => {
  it("loads public ratings only from the public projection", async () => {
    await new QueryClient().fetchQuery(ratingsOptions("player", false));
    expect(calls).toEqual([{
      table: "public_player_ratings",
      columns: "user_id,game_id,rating,games_played,wins,losses,draws,peak_rating",
    }]);
    expect(ratingsOptions("player").queryKey).not.toEqual(ratingsOptions("player", false).queryKey);
  });

  it("loads public medals without their internal award context", async () => {
    await new QueryClient().fetchQuery(medalsOptions("player", false));
    expect(calls).toContainEqual({
      table: "public_player_medals", columns: "user_id,medal_id,awarded_at",
    });
    expect(from).not.toHaveBeenCalledWith("user_medals");
    expect(medalsOptions("player").queryKey).not.toEqual(medalsOptions("player", false).queryKey);
  });

  it("does not request match history on a public profile", async () => {
    expect(await new QueryClient().fetchQuery(historyOptions("player", false))).toEqual([]);
    expect(from).not.toHaveBeenCalled();
    expect(historyOptions("player").queryKey).not.toEqual(historyOptions("player", false).queryKey);
  });

  it("keeps owner ratings and medals on authenticated raw record paths", async () => {
    await new QueryClient().fetchQuery(ratingsOptions("player"));
    await new QueryClient().fetchQuery(medalsOptions("player"));
    expect(from).toHaveBeenCalledWith("ratings");
    expect(from).toHaveBeenCalledWith("user_medals");
  });
});