
CREATE TABLE IF NOT EXISTS public.faction_wins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  faction TEXT NOT NULL,
  wins INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

INSERT INTO public.faction_wins (faction, wins) VALUES
  ('romans', 0),
  ('teutonic', 0),
  ('papal', 0),
  ('philosophers', 0)
ON CONFLICT DO NOTHING;

ALTER TABLE public.faction_wins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read faction wins"
  ON public.faction_wins
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can update faction wins"
  ON public.faction_wins
  FOR UPDATE
  USING (true);
