import { motion } from 'framer-motion';
import { Faction } from '@/game/types';
import { Leader, getLeadersForFaction } from '@/game/leaders';
import { FactionIcon } from './FactionIcon';
import { cn } from '@/lib/utils';

interface LeaderSelectProps {
  faction: Faction;
  onSelect: (leader: Leader) => void;
  selectedLeaderId?: number | null;
}

export function LeaderSelect({ faction, onSelect, selectedLeaderId }: LeaderSelectProps) {
  const leaders = getLeadersForFaction(faction);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
      {leaders.map((leader, i) => {
        const isSelected = selectedLeaderId === leader.id;

        return (
          <motion.button
            key={leader.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.12 }}
            onClick={() => onSelect(leader)}
            className={cn(
              'card-gothic border-2 rounded p-4 text-left transition-all duration-200',
              `border-faction-${faction} hover:bg-faction-${faction}/10`,
              isSelected
                ? 'border-[hsl(38,60%,50%)] ring-2 ring-[hsl(38,60%,50%)] shadow-[0_0_16px_hsl(38,60%,50%,0.4)] bg-[hsl(38,60%,50%)]/5'
                : ''
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <FactionIcon faction={faction} size="md" />
              <h3 className="font-heading font-bold text-foreground text-sm">{leader.name}</h3>
            </div>
            
            <p className="text-xs italic text-muted-foreground mb-3">„{leader.flavorText}"</p>

            <div className="space-y-2">
              <div className="bg-background/30 rounded p-2">
                <p className="text-xs font-heading text-primary mb-0.5">⚡ {leader.passive.name}</p>
                <p className="text-[11px] text-foreground/80">{leader.passive.description}</p>
              </div>

              <div className="bg-background/30 rounded p-2">
                <p className="text-xs font-heading text-accent-foreground mb-0.5">🌟 {leader.ability.name} <span className="text-muted-foreground">(1× za hru)</span></p>
                <p className="text-[11px] text-foreground/80">{leader.ability.description}</p>
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
