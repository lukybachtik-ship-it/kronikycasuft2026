import { Faction, FACTION_INFO } from '@/game/types';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { FactionIcon } from './FactionIcon';

interface FactionSelectProps {
  onSelect: (faction: Faction) => void;
  selectedFaction?: Faction | null;
}

const factionStyles: Record<Faction, string> = {
  romans: 'border-faction-romans hover:bg-faction-romans/10',
  teutonic: 'border-faction-teutonic hover:bg-faction-teutonic/10',
  papal: 'border-faction-papal hover:bg-faction-papal/10',
  philosophers: 'border-faction-philosophers hover:bg-faction-philosophers/10',
};

export function FactionSelect({ onSelect, selectedFaction }: FactionSelectProps) {
  const factions: Faction[] = ['romans', 'teutonic', 'papal', 'philosophers'];

  return (
    <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
      {factions.map((faction, i) => {
        const info = FACTION_INFO[faction];
        const isSelected = selectedFaction === faction;

        return (
          <motion.button
            key={faction}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => onSelect(faction)}
            className={cn(
              'card-gothic border-2 rounded p-4 text-left transition-all duration-200',
              factionStyles[faction],
              isSelected
                ? 'border-[hsl(38,60%,50%)] ring-2 ring-[hsl(38,60%,50%)] shadow-[0_0_16px_hsl(38,60%,50%,0.4)] bg-[hsl(38,60%,50%)]/5'
                : ''
            )}
          >
            <div className="flex items-center gap-2 mb-2">
              <FactionIcon faction={faction} size="lg" />
              <h3 className="font-heading font-bold text-foreground">{info.name}</h3>
            </div>
            <p className="text-sm text-foreground/80 mb-2">{info.description}</p>
            <div className="text-xs space-y-1">
              <p className="text-accent-foreground">✦ {info.strength}</p>
              <p className="text-destructive">✦ {info.weakness}</p>
            </div>
            <div className="mt-2 text-xs text-primary/80 border-t border-border/30 pt-1">
              <span className="font-heading">Combo: {info.comboName}</span> — {info.comboEffect}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
