import { PlayerState } from '@/game/types';
import { cn } from '@/lib/utils';

interface PlayerStatsProps {
  player: PlayerState;
  isOpponent?: boolean;
  isActive?: boolean;
}

export function PlayerStats({ player, isOpponent, isActive }: PlayerStatsProps) {
  return (
    <div className={cn(
      'flex items-center gap-3 px-4 py-2 rounded card-gothic',
      isActive && 'ring-2 ring-primary/60',
      isOpponent && 'flex-row-reverse'
    )}>
      {/* Name */}
      <div className="flex flex-col items-center min-w-[60px]">
        <span className="font-heading text-sm font-semibold text-foreground">{player.name}</span>
        <span className="text-xs text-muted-foreground">{player.faction === 'romans' ? '⚔️' : player.faction === 'teutonic' ? '🛡️' : player.faction === 'papal' ? '🐍' : '🔮'}</span>
      </div>

      {/* Tower & Wall */}
      <div className="flex gap-2">
        <StatBox label="🏰" value={player.tower} color="text-tower" />
        <StatBox label="🧱" value={player.wall} color="text-wall" />
      </div>

      {/* Resources */}
      <div className="flex gap-2">
        <StatBox label="🧱" value={player.materials} sub={`+${player.materialIncome}`} color="text-resource-materials" />
        <StatBox label="✨" value={player.faith} sub={`+${player.faithIncome}`} color="text-resource-faith" />
        <StatBox label="⚔️" value={player.army} sub={`+${player.armyIncome}`} color="text-resource-army" />
      </div>
    </div>
  );
}

function StatBox({ label, value, sub, color }: { label: string; value: number; sub?: string; color?: string }) {
  return (
    <div className="flex flex-col items-center min-w-[40px] bg-background/30 rounded px-1.5 py-0.5">
      <span className="text-xs">{label}</span>
      <span className={cn('font-heading text-lg font-bold', color)}>{value}</span>
      {sub && <span className="text-[10px] text-muted-foreground">{sub}</span>}
    </div>
  );
}
