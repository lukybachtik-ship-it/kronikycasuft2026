CREATE TABLE public.match_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  game_key text NOT NULL,
  mode text NOT NULL,
  ai_difficulty text,
  room_code text,
  player1_name text,
  player2_name text,
  player1_faction text,
  player2_faction text,
  factions_enabled boolean NOT NULL DEFAULT false,
  leaders_enabled boolean NOT NULL DEFAULT false,
  winner integer,
  win_condition text,
  turns integer,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.match_card_plays (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id uuid NOT NULL REFERENCES public.match_logs(id) ON DELETE CASCADE,
  turn integer NOT NULL,
  play_index integer NOT NULL,
  card_id integer NOT NULL,
  card_name text NOT NULL,
  player_name text,
  player_number integer,
  player_faction text,
  player_won boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_match_card_plays_match_id ON public.match_card_plays(match_id);
CREATE INDEX idx_match_card_plays_card_id ON public.match_card_plays(card_id);
CREATE INDEX idx_match_logs_created_at ON public.match_logs(created_at);

GRANT INSERT ON public.match_logs TO anon, authenticated;
GRANT INSERT ON public.match_card_plays TO anon, authenticated;
GRANT ALL ON public.match_logs TO service_role;
GRANT ALL ON public.match_card_plays TO service_role;

ALTER TABLE public.match_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_card_plays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert match logs" ON public.match_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Anyone can insert match card plays" ON public.match_card_plays FOR INSERT TO anon, authenticated WITH CHECK (true);