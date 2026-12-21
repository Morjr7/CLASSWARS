ALTER POLICY public_read ON public.user_medals TO authenticated USING (user_id = (select auth.uid()));
ALTER POLICY public_read ON public.titles TO authenticated USING (user_id = (select auth.uid()));
ALTER POLICY public_read ON public.ratings TO authenticated USING (user_id = (select auth.uid()));
ALTER POLICY public_read ON public.matches TO authenticated USING (player1_id = (select auth.uid()) OR player2_id = (select auth.uid()));
REVOKE SELECT ON public.user_medals, public.titles, public.ratings, public.matches FROM anon;
CREATE VIEW public.public_player_medals WITH (security_barrier = true) AS
SELECT m.user_id, m.medal_id, m.awarded_at FROM public.user_medals m
WHERE m.user_id IN (SELECT p.id FROM public.public_profiles p);
CREATE VIEW public.public_player_ratings WITH (security_barrier = true) AS
SELECT r.user_id, r.game_id, r.rating, r.games_played, r.wins, r.losses, r.draws, r.peak_rating FROM public.ratings r
WHERE r.user_id IN (SELECT p.id FROM public.public_profiles p);
CREATE VIEW public.public_player_titles WITH (security_barrier = true) AS
SELECT t.id, t.user_id, t.game_id, t.scope, t.season_type, t.season_key, t.position FROM public.titles t
WHERE t.user_id IN (SELECT p.id FROM public.public_profiles p);
GRANT SELECT ON public.public_player_medals, public.public_player_ratings, public.public_player_titles TO anon, authenticated;
GRANT ALL ON public.public_player_medals, public.public_player_ratings, public.public_player_titles TO service_role;
COMMENT ON VIEW public.public_player_medals IS 'Public medal display only; internal award context remains owner-only. Rows inherit public profile visibility.';
COMMENT ON VIEW public.public_player_ratings IS 'Public player statistics only; placement state remains owner-only. Rows inherit public profile visibility.';
COMMENT ON VIEW public.public_player_titles IS 'Public honors only; internal class keys remain owner-only. Rows inherit public profile visibility.';