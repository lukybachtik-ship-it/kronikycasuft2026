WITH p AS (
  SELECT lower(btrim(player1_name)) k, (winner=1) w FROM public.match_logs WHERE player1_name IS NOT NULL AND btrim(player1_name) <> ''
  UNION ALL
  SELECT lower(btrim(player2_name)), (winner=2) FROM public.match_logs WHERE mode='multiplayer' AND player2_name IS NOT NULL AND btrim(player2_name) <> ''
), l AS (
  SELECT k, max(btrim(k)) n, count(*) g, count(*) FILTER (WHERE w) w FROM p GROUP BY 1
)
UPDATE public.player_stats s
SET games = l.g
FROM l
WHERE s.name_key = l.k AND l.g > s.games;

WITH p AS (
  SELECT lower(btrim(player1_name)) k, btrim(player1_name) n, (winner=1) w FROM public.match_logs WHERE player1_name IS NOT NULL AND btrim(player1_name) <> ''
  UNION ALL
  SELECT lower(btrim(player2_name)), btrim(player2_name), (winner=2) FROM public.match_logs WHERE mode='multiplayer' AND player2_name IS NOT NULL AND btrim(player2_name) <> ''
), l AS (
  SELECT k, max(n) n, count(*) g, count(*) FILTER (WHERE w) w FROM p GROUP BY 1
)
INSERT INTO public.player_stats (name, name_key, games, wins)
SELECT l.n, l.k, l.g, l.w FROM l
WHERE NOT EXISTS (SELECT 1 FROM public.player_stats s WHERE s.name_key = l.k);