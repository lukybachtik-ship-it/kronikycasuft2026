
-- Drop restrictive policies and recreate as permissive
DROP POLICY IF EXISTS "Anyone can read faction wins" ON public.faction_wins;
DROP POLICY IF EXISTS "Anyone can update faction wins" ON public.faction_wins;

-- Recreate as PERMISSIVE (default)
CREATE POLICY "Anyone can read faction wins"
  ON public.faction_wins
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can update faction wins"
  ON public.faction_wins
  FOR UPDATE
  USING (true)
  WITH CHECK (true);
