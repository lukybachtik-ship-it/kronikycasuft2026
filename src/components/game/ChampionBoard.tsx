import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface PlayerStatRow {
  name: string;
  games: number;
  wins: number;
}

export function ChampionBoard() {
  const [rows, setRows] = useState<PlayerStatRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('player_stats')
      .select('name, games, wins')
      .order('games', { ascending: false })
      .order('wins', { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (data) setRows(data as PlayerStatRow[]);
        setLoading(false);
      });
  }, []);

  if (loading || rows.length === 0) return null;

  const champion = rows[0];

  return (
    <div className="mt-5 pt-4 border-t border-border/30">
      <p className="font-heading text-xs text-muted-foreground mb-2 text-center">
        👑 Šampion Kronik Času
      </p>
      <p className="font-heading text-sm text-foreground font-bold text-center mb-3">
        {champion.name} — {champion.games} {champion.games === 1 ? 'partie' : champion.games < 5 ? 'partie' : 'partií'}
        <span className="text-muted-foreground font-normal"> ({champion.wins} výher)</span>
      </p>
      {rows.length > 1 && (
        <div className="space-y-1">
          {rows.slice(1).map((r, i) => (
            <div key={r.name} className="flex items-center justify-between font-heading text-xs text-muted-foreground">
              <span>{i + 2}. {r.name}</span>
              <span>{r.games} / {r.wins} výher</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
