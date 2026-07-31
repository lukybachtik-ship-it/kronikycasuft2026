import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { FactionIcon } from './FactionIcon';
import { Faction } from '@/game/types';

interface FactionWinRow {
  faction: string;
  wins: number;
}

const FACTIONS: Faction[] = ['romans', 'teutonic', 'papal', 'philosophers'];

export function FactionWins() {
  const [wins, setWins] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('faction_wins')
      .select('faction, wins')
      .then(({ data }) => {
        if (data) {
          const map: Record<string, number> = {};
          (data as FactionWinRow[]).forEach(row => { map[row.faction] = row.wins; });
          setWins(map);
        }
        setLoading(false);
      });
  }, []);

  const total = FACTIONS.reduce((sum, f) => sum + (wins[f] || 0), 0);

  if (loading || total === 0) return null;

  return (
    <div className="mt-5 pt-4 border-t border-border/30">
      <p className="font-heading text-xs text-muted-foreground mb-1 text-center">📊 Statistika výher (celkem {total} bodů)</p>
      <p className="font-heading text-[9px] text-muted-foreground/70 mb-2 text-center">
        Výhra proti živému soupeři = 3 body · výhra proti AI = 1 bod
      </p>
      <div className="grid grid-cols-4 gap-1">
        {FACTIONS.map(faction => {
          const w = wins[faction] || 0;
          const pct = total > 0 ? Math.round((w / total) * 100) : 0;
          return (
            <div key={faction} className="flex flex-col items-center gap-0.5">
              <FactionIcon faction={faction} size="sm" />
              <span className="font-heading text-xs text-foreground font-bold">{w}</span>
              <div className="w-full h-1 bg-muted/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary/70 rounded-full transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-heading text-[9px] text-muted-foreground">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
