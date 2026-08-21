import { PlayerState, FACTION_INFO } from '@/game/types';
import { cn } from '@/lib/utils';
import { FactionIcon } from './FactionIcon';

interface PlayerStatsProps {
  player: PlayerState;
  isOpponent?: boolean;
  isActive?: boolean;
  showFaction?: boolean;
}

export function PlayerStats({ player, isOpponent, isActive, showFaction = true }: PlayerStatsProps) {
  const factionInfo = FACTION_INFO[player.faction];

  return (
    <div className={cn(
      'rounded card-gothic px-2 py-1.5 sm:px-4 sm:py-2',
      isActive && 'ring-2 ring-primary/60',
    )}>
      {/* Row 1: Name + Tower + Wall */}
      <div className={cn('flex items-center gap-2 sm:gap-3', isOpponent && 'flex-row-reverse')}>
        <div className="flex items-center gap-1 min-w-0">
          {showFaction && <FactionIcon faction={player.faction} size="sm" />}
          <span className="font-heading text-xs sm:text-sm font-semibold text-foreground truncate max-w-[60px] sm:max-w-none">
            {player.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
          <InlineStat icon="🏰" value={player.tower} color="text-tower" />
          <InlineStat icon="🧱" value={player.wall} color="text-wall" />
        </div>
      </div>

      {/* Row 2: Resources with income */}
      <div className={cn(
        'flex items-center gap-2 sm:gap-3 mt-1 pt-1 border-t border-border/30',
        isOpponent && 'flex-row-reverse'
      )}>
        <ResourceStat icon="🧱" value={player.materials} income={player.materialIncome} color="text-resource-materials" />
        <ResourceStat icon="✨" value={player.faith} income={player.faithIncome} color="text-resource-faith" />
        <ResourceStat icon="⚔️" value={player.army} income={player.armyIncome} color="text-resource-army" />
        <div className="flex items-center gap-0.5 ml-auto pl-1 border-l border-border/30" title="Celkem surovin">
          <span className="text-[9px] sm:text-[10px] text-muted-foreground uppercase tracking-wide">Σ</span>
          <span className="font-heading text-sm sm:text-base font-bold text-foreground">
            {player.materials + player.faith + player.army}
          </span>
        </div>

      </div>
    </div>
  );
}

function InlineStat({ icon, value, color }: { icon: string; value: number; color?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      <span className="text-xs">{icon}</span>
      <span className={cn('font-heading text-sm sm:text-lg font-bold', color)}>{value}</span>
    </div>
  );
}

function ResourceStat({ icon, value, income, color }: { icon: string; value: number; income: number; color?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      <span className="text-[10px] sm:text-xs">{icon}</span>
      <span className={cn('font-heading text-sm sm:text-base font-bold', color)}>{value}</span>
      <span className="text-[9px] sm:text-[10px] text-muted-foreground">+{income}</span>
    </div>
  );
}
