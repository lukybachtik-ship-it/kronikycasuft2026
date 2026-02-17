import { cn } from '@/lib/utils';
import { WIN_TOWER } from '@/game/types';

interface TowerVisualProps {
  tower: number;
  wall: number;
  isLeft?: boolean;
  label?: string;
}

export function TowerVisual({ tower, wall, isLeft, label }: TowerVisualProps) {
  const towerHeight = Math.min((tower / WIN_TOWER) * 100, 100);
  const wallHeight = Math.min((wall / 30) * 100, 100);

  return (
    <div className={cn('flex flex-col items-center gap-1')}>
      {label && (
        <span className="font-heading text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">{label}</span>
      )}
      <div className={cn('flex items-end gap-1', isLeft ? 'flex-row' : 'flex-row-reverse')}>
      {/* Wall */}
      <div className="flex flex-col items-center">
        <span className="text-[10px] text-muted-foreground mb-1">{wall}</span>
        <div className="w-6 h-32 bg-muted/30 rounded-t relative overflow-hidden border border-border/30">
          <div
            className="absolute bottom-0 w-full bg-wall/70 transition-all duration-500 rounded-t"
            style={{ height: `${wallHeight}%` }}
          />
        </div>
      </div>

      {/* Tower */}
      <div className="flex flex-col items-center">
        <span className="text-[10px] text-muted-foreground mb-1">{tower}</span>
        <div className="w-10 h-32 bg-muted/30 rounded-t relative overflow-hidden border border-border/30">
          {/* Tower crenellations */}
          <div className="absolute top-0 left-0 right-0 flex justify-between px-0.5">
            <div className="w-2 h-2 bg-tower/50" />
            <div className="w-2 h-2 bg-tower/50" />
            <div className="w-2 h-2 bg-tower/50" />
          </div>
          <div
            className="absolute bottom-0 w-full bg-tower/70 transition-all duration-500"
            style={{ height: `${towerHeight}%` }}
          />
        </div>
      </div>
    </div>
    </div>
  );
}
