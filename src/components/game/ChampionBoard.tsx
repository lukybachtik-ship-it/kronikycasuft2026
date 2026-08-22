import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';

interface PlayerStatRow {
  name: string;
  games: number;
  wins: number;
}

export function ChampionBoard() {
  const [rows, setRows] = useState<PlayerStatRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    supabase
      .from('player_stats')
      .select('name, games, wins')
      .order('games', { ascending: false })
      .order('wins', { ascending: false })
      .limit(10)
      .then(({ data }) => {
        if (data) setRows(data as PlayerStatRow[]);
        setLoading(false);
      });
  }, []);

  if (loading || rows.length === 0) return null;

  const champion = rows[0];
  const visibleRows = expanded ? rows.slice(1, 10) : rows.slice(1, 3);

  const winRate = (wins: number, games: number) => {
    if (games === 0) return '0%';
    return `${Math.round((wins / games) * 100)}%`;
  };

  return (
    <div className="mt-5 pt-4 border-t border-border/30">
      <p className="font-heading text-xs text-muted-foreground mb-2 text-center">
        Šampion Kronik Času
      </p>
      <p className="font-heading text-sm text-foreground font-bold text-center mb-3">
        {champion.name} — {champion.games} {champion.games === 1 ? 'partie' : champion.games < 5 ? 'partie' : 'partií'}
        <span className="text-muted-foreground font-normal"> ({champion.wins} výher, {winRate(champion.wins, champion.games)})</span>
      </p>
      {visibleRows.length > 0 && (
        <div className="space-y-1">
          {visibleRows.map((r, i) => (
            <div key={r.name} className="flex items-center justify-between font-heading text-xs text-muted-foreground">
              <span>{i + 2}. {r.name}</span>
              <span>{r.games} / {r.wins} výher ({winRate(r.wins, r.games)})</span>
            </div>
          ))}
        </div>
      )}
      {rows.length > 3 && (
        <div className="mt-2 flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((e) => !e)}
            className="h-auto py-1 px-2 text-xs font-heading text-muted-foreground hover:text-foreground"
          >
            {expanded ? 'Skrýt' : 'Zobrazit top 10'}
          </Button>
        </div>
      )}
    </div>
  );
}
