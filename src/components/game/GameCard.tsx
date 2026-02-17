import { Card, ResourceType } from '@/game/types';
import { getResourceIcon, getResourceLabel } from '@/game/cards';
import { cn } from '@/lib/utils';

interface GameCardProps {
  card: Card;
  canPlay?: boolean;
  onPlay?: () => void;
  onDiscard?: () => void;
  isSmall?: boolean;
  faceDown?: boolean;
}

const factionBorderColors: Record<string, string> = {
  romans: 'border-faction-romans/70',
  teutonic: 'border-faction-teutonic/70',
  papal: 'border-faction-papal/70',
  philosophers: 'border-faction-philosophers/70',
  neutral: 'border-faction-neutral/70',
};

const factionBgGradients: Record<string, string> = {
  romans: 'from-[hsl(15,30%,14%)] to-[hsl(15,25%,10%)]',
  teutonic: 'from-[hsl(210,20%,14%)] to-[hsl(210,18%,10%)]',
  papal: 'from-[hsl(280,20%,14%)] to-[hsl(280,18%,10%)]',
  philosophers: 'from-[hsl(160,20%,14%)] to-[hsl(160,18%,10%)]',
  neutral: 'from-[hsl(38,12%,14%)] to-[hsl(38,10%,10%)]',
};

const resourceColors: Record<ResourceType, string> = {
  materials: 'text-resource-materials',
  faith: 'text-resource-faith',
  army: 'text-resource-army',
};

export function GameCard({ card, canPlay = true, onPlay, onDiscard, isSmall, faceDown }: GameCardProps) {
  if (faceDown) {
    return (
      <div className="w-28 h-40 rounded border-2 border-border bg-gradient-to-b from-secondary to-muted flex items-center justify-center">
        <span className="font-medieval text-2xl text-muted-foreground">?</span>
      </div>
    );
  }

  const faction = card.isReaction ? 'neutral' : card.faction;

  return (
    <div
      className={cn(
        'relative rounded border-2 flex flex-col cursor-pointer transition-all duration-200 select-none group',
        factionBorderColors[faction] || 'border-border',
        `bg-gradient-to-b ${factionBgGradients[faction] || factionBgGradients.neutral}`,
        isSmall ? 'w-24 h-36 text-[10px]' : 'w-32 h-48',
        canPlay
          ? 'hover:-translate-y-2 hover:shadow-lg hover:shadow-primary/20'
          : 'opacity-50 cursor-not-allowed',
      )}
      onClick={() => canPlay && onPlay?.()}
      onContextMenu={(e) => {
        e.preventDefault();
        onDiscard?.();
      }}
    >
      {/* Header: Name + Cost */}
      <div className={cn(
        'flex items-center justify-between px-1.5 py-1 border-b border-border/50',
        isSmall ? 'gap-0.5' : 'px-2 py-1.5'
      )}>
        <span className={cn('font-heading font-semibold truncate text-foreground', isSmall ? 'text-[9px]' : 'text-xs')}>
          {card.name}
        </span>
        <span className={cn('flex items-center gap-0.5 shrink-0', resourceColors[card.resourceType], isSmall ? 'text-[10px]' : 'text-sm font-bold')}>
          {getResourceIcon(card.resourceType)}{card.cost}
        </span>
      </div>

      {/* Effect */}
      <div className={cn('flex-1 px-1.5 py-1 overflow-hidden', isSmall ? '' : 'px-2 py-1.5')}>
        <p className={cn('text-foreground/90 leading-tight', isSmall ? 'text-[8px]' : 'text-[11px]')}>
          {card.specialRule !== '-' ? card.specialRule : `${card.effectType === 'attack' ? 'Útok' : card.effectType === 'defense' ? 'Obrana' : card.effectType === 'income' ? 'Příjem' : 'Efekt'}: ${card.effectValue}`}
        </p>
      </div>

      {/* Flavor text */}
      <div className={cn('px-1.5 pb-1 border-t border-border/30', isSmall ? '' : 'px-2 pb-1.5')}>
        <p className={cn('italic text-muted-foreground leading-tight', isSmall ? 'text-[7px]' : 'text-[9px]')}>
          {card.flavorText}
        </p>
      </div>

      {/* Discard button */}
      {onDiscard && (
        <button
          onClick={(e) => { e.stopPropagation(); onDiscard(); }}
          className={cn(
            'absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity',
            isSmall ? 'w-4 h-4 text-[8px]' : 'w-5 h-5 text-xs'
          )}
        >
          ✕
        </button>
      )}

      {/* Reaction badge */}
      {card.isReaction && (
        <div className="absolute top-0 left-0 bg-faction-reaction text-foreground text-[8px] px-1 rounded-br font-bold">
          PAST
        </div>
      )}
    </div>
  );
}
