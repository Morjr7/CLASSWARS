import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type School = Database["public"]["Tables"]["schools"]["Row"];
export type PublicProfile = Database["public"]["Views"]["public_profiles"]["Row"];
export const gameIds = [
  "xadrez",
  "damas",
  "domino",
  "batalha-naval",
  "truco-paulista",
  "truco-mineiro",
] as const;
export const profileOptions = (id: string) =>
  queryOptions({
    queryKey: ["profile", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
    staleTime: 30_000,
  });
export const schoolOptions = (id: string | null) =>
  queryOptions({
    queryKey: ["school", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase.from("schools").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 300_000,
  });
export const ratingsOptions = (id: string, own = true) =>
  queryOptions({
    queryKey: ["ratings", id, own ? "private" : "public"],
    queryFn: async () => {
      if (own) {
        const { data, error } = await supabase.from("ratings").select("*").eq("user_id", id);
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase.from("public_player_ratings")
        .select("user_id,game_id,rating,games_played,wins,losses,draws,peak_rating").eq("user_id", id);
      if (error) throw error;
      return data.map((rating) => ({ ...rating, placement_games_left: null }));
    },
  });
export const friendsOptions = (id: string) =>
  queryOptions({
    queryKey: ["friends", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("friendships")
        .select("*")
        .or(`requester_id.eq.${id},addressee_id.eq.${id}`)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const ids = (data ?? [])
        .map((f) => (f.requester_id === id ? f.addressee_id : f.requester_id))
        .filter((s): s is string => !!s);
      const profiles = ids.length
        ? await supabase.from("public_profiles").select("*").in("id", ids)
        : { data: [], error: null };
      if (profiles.error) throw profiles.error;
      return { friendships: data ?? [], profiles: profiles.data ?? [] };
    },
  });
export const notificationOptions = (id: string) =>
  queryOptions({
    queryKey: ["notifications", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
export const medalsOptions = (id: string, own = true) =>
  queryOptions({
    queryKey: ["medals", id, own ? "private" : "public"],
    queryFn: async () => {
      const [all, awarded] = await Promise.all([
        supabase.from("medals").select("*"),
        own
          ? supabase.from("user_medals").select("user_id,medal_id,awarded_at").eq("user_id", id)
          : supabase.from("public_player_medals").select("user_id,medal_id,awarded_at").eq("user_id", id),
      ]);
      if (all.error) throw all.error;
      if (awarded.error) throw awarded.error;
      return { all: all.data, own: awarded.data };
    },
  });
export const historyOptions = (id: string, own = true) =>
  queryOptions({
    queryKey: ["history", id, own ? "private" : "public"],
    queryFn: async () => {
      if (!own) return [] as Database["public"]["Tables"]["matches"]["Row"][];
      const { data, error } = await supabase
        .from("matches")
        .select("*")
        .or(`player1_id.eq.${id},player2_id.eq.${id}`)
        .not("ended_at", "is", null)
        .order("ended_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
export const rankingOptions = (category: string, game: string, season: string, scope: string) =>
  queryOptions({
    queryKey: ["ranking", category, game, season, scope],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_ranking", {
        category,
        game_id: game,
        season_type: season,
        scope,
      });
      if (error) throw error;
      return data;
    },
  });
export const supportOptions = (id: string) =>
  queryOptions({
    queryKey: ["support", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("id,subject,message,status,created_at")
        .eq("user_id", id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
export const adminOptions = (id: string) =>
  queryOptions({
    queryKey: ["admin", id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: id, _role: "admin" });
      if (error) throw error;
      return data;
    },
  });
export const publicProfileOptions = (code: string) =>
  queryOptions({
    queryKey: ["public-profile", code],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("public_profiles")
        .select("*")
        .eq("user_code_slug", code.toUpperCase().replace("#", ""))
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
