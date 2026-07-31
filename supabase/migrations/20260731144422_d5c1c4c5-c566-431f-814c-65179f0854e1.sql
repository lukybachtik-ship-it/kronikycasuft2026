CREATE TABLE public.player_stats (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  name_key text NOT NULL UNIQUE,
  games integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.player_stats TO anon;
GRANT SELECT, INSERT, UPDATE ON public.player_stats TO authenticated;
GRANT ALL ON public.player_stats TO service_role;

ALTER TABLE public.player_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read player stats" ON public.player_stats FOR SELECT USING (true);
CREATE POLICY "Anyone can create player stats" ON public.player_stats FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update player stats" ON public.player_stats FOR UPDATE USING (true) WITH CHECK (true);

CREATE TRIGGER update_player_stats_updated_at BEFORE UPDATE ON public.player_stats FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.record_player_result(_name text, _won boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  key text := lower(btrim(_name));
BEGIN
  IF key = '' OR key IS NULL THEN RETURN; END IF;
  INSERT INTO public.player_stats (name, name_key, games, wins)
  VALUES (btrim(_name), key, 1, CASE WHEN _won THEN 1 ELSE 0 END)
  ON CONFLICT (name_key) DO UPDATE
    SET games = public.player_stats.games + 1,
        wins = public.player_stats.wins + CASE WHEN _won THEN 1 ELSE 0 END,
        name = btrim(_name);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_player_result(text, boolean) TO anon, authenticated, service_role;