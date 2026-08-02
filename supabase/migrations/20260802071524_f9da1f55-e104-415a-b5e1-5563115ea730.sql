ALTER TABLE public.match_card_plays
  ADD COLUMN IF NOT EXISTS self_tower_before integer,
  ADD COLUMN IF NOT EXISTS self_wall_before integer,
  ADD COLUMN IF NOT EXISTS self_tower_after integer,
  ADD COLUMN IF NOT EXISTS self_wall_after integer,
  ADD COLUMN IF NOT EXISTS opp_tower_before integer,
  ADD COLUMN IF NOT EXISTS opp_wall_before integer,
  ADD COLUMN IF NOT EXISTS opp_tower_after integer,
  ADD COLUMN IF NOT EXISTS opp_wall_after integer;

CREATE OR REPLACE FUNCTION public.record_match_log(_match jsonb, _plays jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_id uuid;
BEGIN
  INSERT INTO public.match_logs (
    game_key, mode, ai_difficulty, room_code,
    player1_name, player2_name, player1_faction, player2_faction,
    factions_enabled, leaders_enabled, winner, win_condition, turns
  )
  VALUES (
    _match->>'game_key',
    _match->>'mode',
    _match->>'ai_difficulty',
    _match->>'room_code',
    _match->>'player1_name',
    _match->>'player2_name',
    _match->>'player1_faction',
    _match->>'player2_faction',
    COALESCE((_match->>'factions_enabled')::boolean, false),
    COALESCE((_match->>'leaders_enabled')::boolean, false),
    (_match->>'winner')::int,
    _match->>'win_condition',
    (_match->>'turns')::int
  )
  RETURNING id INTO new_id;

  IF _plays IS NOT NULL AND jsonb_typeof(_plays) = 'array' THEN
    INSERT INTO public.match_card_plays (
      match_id, turn, play_index, card_id, card_name,
      player_name, player_number, player_faction, player_won,
      self_tower_before, self_wall_before, self_tower_after, self_wall_after,
      opp_tower_before, opp_wall_before, opp_tower_after, opp_wall_after
    )
    SELECT
      new_id,
      COALESCE((p->>'turn')::int, 0),
      COALESCE((p->>'play_index')::int, 0),
      COALESCE((p->>'card_id')::int, 0),
      COALESCE(p->>'card_name', ''),
      p->>'player_name',
      (p->>'player_number')::int,
      p->>'player_faction',
      COALESCE((p->>'player_won')::boolean, false),
      (p->>'self_tower_before')::int,
      (p->>'self_wall_before')::int,
      (p->>'self_tower_after')::int,
      (p->>'self_wall_after')::int,
      (p->>'opp_tower_before')::int,
      (p->>'opp_wall_before')::int,
      (p->>'opp_tower_after')::int,
      (p->>'opp_wall_after')::int
    FROM jsonb_array_elements(_plays) AS p;
  END IF;
END;
$function$;