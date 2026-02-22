import React from 'react';
import { Card, ResourceType } from '@/game/types';
import { getResourceIcon, getResourceLabel } from '@/game/cards';
import { cn } from '@/lib/utils';

const KEYWORDS = ['ÚTOK', 'PRŮRAZ', 'LÉČENÍ', 'KRÁDEŽ', 'POSÍLENÍ', 'PŘÍJEM', 'ZISK', 'ZTRÁTA', 'OBĚŤ', 'SEBEPOŠKOZENÍ', 'PODMÍNKA', 'HRAJ ZNOVA', 'LÍZNI', 'ZAHOĎ', 'REAKCE', 'SPUSTÍ SE'];

function formatKeywords(text: string): React.ReactNode {
  const pattern = new RegExp(`(${KEYWORDS.join('|')})`, 'g');
  const parts = text.split(pattern);
  return parts.map((part, i) =>
    KEYWORDS.includes(part)
      ? <span key={i} className="font-bold text-foreground">{part}</span>
      : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

interface GameCardProps {
  card: Card;
  canPlay?: boolean;
  onPlay?: () => void;
  onDiscard?: () => void;
  onSetTrap?: () => void;
  isSmall?: boolean | 'tiny';
  faceDown?: boolean;
}

const factionAccentColors: Record<string, string> = {
  romans: 'border-faction-romans/70',
  teutonic: 'border-faction-teutonic/70',
  papal: 'border-faction-papal/70',
  philosophers: 'border-faction-philosophers/70',
  neutral: 'border-faction-neutral/70',
};

const factionHeaderBg: Record<string, string> = {
  romans: 'bg-faction-romans/20',
  teutonic: 'bg-faction-teutonic/20',
  papal: 'bg-faction-papal/20',
  philosophers: 'bg-faction-philosophers/20',
  neutral: 'bg-faction-neutral/20',
};

const factionBgGradients: Record<string, string> = {
  romans: 'from-[hsl(15,30%,14%)] to-[hsl(15,25%,10%)]',
  teutonic: 'from-[hsl(210,20%,14%)] to-[hsl(210,18%,10%)]',
  papal: 'from-[hsl(280,20%,14%)] to-[hsl(280,18%,10%)]',
  philosophers: 'from-[hsl(160,20%,14%)] to-[hsl(160,18%,10%)]',
  neutral: 'from-[hsl(38,12%,14%)] to-[hsl(38,10%,10%)]',
};

const resourceBgColors: Record<ResourceType, string> = {
  materials: 'bg-resource-materials/20 border-resource-materials/40',
  faith: 'bg-resource-faith/20 border-resource-faith/40',
  army: 'bg-resource-army/20 border-resource-army/40',
};

const resourceTextColors: Record<ResourceType, string> = {
  materials: 'text-resource-materials',
  faith: 'text-resource-faith',
  army: 'text-resource-army',
};

const effectTypeIcons: Record<string, string> = {
  attack: '⚔️',
  defense: '🛡️',
  income: '📈',
  resources: '💰',
  special: '✦',
};

const effectTypeLabels: Record<string, string> = {
  attack: 'Útok',
  defense: 'Obrana',
  income: 'Příjem',
  resources: 'Zdroje',
  special: 'Speciální',
};

export function GameCard({ card, canPlay = true, onPlay, onDiscard, onSetTrap, isSmall, faceDown }: GameCardProps) {
  const isTiny = isSmall === 'tiny';
  const isCompact = isSmall === true || isTiny;

  if (faceDown) {
    return (
      <div className={cn(
        'rounded border-2 border-border bg-gradient-to-b from-secondary to-muted flex items-center justify-center relative',
        isTiny ? 'w-14 h-20' : isCompact ? 'w-[4.5rem] h-[6.5rem] sm:w-24 sm:h-36' : 'w-32 h-52'
      )}>
        <span className="font-medieval text-2xl text-muted-foreground">⚙</span>
        <span className="font-heading text-[8px] text-muted-foreground absolute bottom-1">PAST</span>
      </div>
    );
  }

  const faction = card.isReaction ? 'neutral' : (card.faction as string);
  const hasSpecialRule = card.specialRule !== '-';

  return (
    <div
      className={cn(
        'relative rounded-sm border-2 flex flex-col cursor-pointer transition-all duration-200 select-none group overflow-hidden',
        factionAccentColors[faction] || 'border-border',
        `bg-gradient-to-b ${factionBgGradients[faction] || factionBgGradients.neutral}`,
        isTiny ? 'w-14 h-20 text-[8px]' : isCompact ? 'w-[4.5rem] h-[6.5rem] sm:w-24 sm:h-36 text-[10px]' : 'w-full aspect-[2/3] max-w-[8.5rem] sm:w-[8.5rem] sm:h-[13.5rem] sm:aspect-auto sm:max-w-none',
        canPlay
          ? 'hover:-translate-y-3 hover:shadow-lg hover:shadow-primary/30 hover:border-primary/50 active:-translate-y-1'
          : 'opacity-50 cursor-not-allowed',
      )}
      onClick={() => canPlay && onPlay?.()}
      onContextMenu={(e) => {
        e.preventDefault();
        onDiscard?.();
      }}
    >
      {/* === HEADER: Name === */}
      <div className={cn(
        'px-1.5 py-1 border-b border-border/40',
        factionHeaderBg[faction],
        isCompact ? 'py-0.5' : 'px-2 py-1'
      )}>
        <span className={cn(
          'font-heading font-semibold text-foreground block truncate',
          isTiny ? 'text-[6px]' : isCompact ? 'text-[8px]' : 'text-[11px]'
        )}>
          {card.name}
        </span>
      </div>

      {/* === COST BADGE (top-right, prominent) === */}
      <div className={cn(
        'absolute top-0 right-0 border-b border-l rounded-bl flex items-center gap-0.5 font-heading font-bold',
        resourceBgColors[card.resourceType],
        resourceTextColors[card.resourceType],
        isTiny ? 'px-0.5 py-0 text-[8px]' : isCompact ? 'px-1 py-0.5 text-[10px]' : 'px-1.5 py-0.5 text-sm'
      )}>
        <span className={isTiny ? 'text-[7px]' : isCompact ? 'text-[9px]' : 'text-xs'}>{getResourceIcon(card.resourceType)}</span>
        {card.cost}
      </div>

      {/* === EFFECT TYPE BADGE === */}
      {!isTiny && (
        <div className={cn(
          'mx-1.5 mt-1 flex items-center gap-1 rounded px-1 py-0.5 bg-background/40 border border-border/30',
          isCompact ? 'mx-1 mt-0.5' : ''
        )}>
          <span className={isCompact ? 'text-[8px]' : 'text-[10px]'}>{effectTypeIcons[card.effectType]}</span>
          <span className={cn('font-heading uppercase tracking-wider text-muted-foreground', isCompact ? 'text-[6px]' : 'text-[8px]')}>
            {effectTypeLabels[card.effectType]}
          </span>
          {card.effectValue > 0 && (
            <span className={cn('font-heading font-bold text-foreground ml-auto', isCompact ? 'text-[9px]' : 'text-xs')}>
              {card.effectValue}
            </span>
          )}
        </div>
      )}

      {/* === EFFECT DESCRIPTION === */}
      {!isTiny && (
        <div className={cn('flex-1 px-1.5 py-1 overflow-hidden', isCompact ? 'px-1' : 'px-2 py-1.5')}>
          <p className={cn('text-foreground/90 leading-tight', isCompact ? 'text-[7px]' : 'text-[10px]')}>
            {hasSpecialRule ? formatKeywords(card.specialRule) : card.target !== '-' ? `Cíl: ${card.target}` : ''}
          </p>
        </div>
      )}

      {/* === FLAVOR TEXT === */}
      {!isTiny && (
        <div className={cn(
          'px-1.5 pb-1 border-t border-border/20',
          isCompact ? 'px-1' : 'px-2 pb-1.5'
        )}>
          <p className={cn('italic text-muted-foreground/70 leading-tight', isCompact ? 'text-[7px]' : 'text-[10px]')}>
            {card.flavorText}
          </p>
        </div>
      )}

      {/* === ACTION BUTTONS (always visible for touch support) === */}
      {(onDiscard || onSetTrap) && canPlay && (
        <div className={cn(
          'absolute inset-x-0 bottom-0 flex justify-center gap-1 pb-1 bg-gradient-to-t from-black/80 to-transparent pt-3',
        )}>
          {card.isReaction && onSetTrap && (
            <button
              onClick={(e) => { e.stopPropagation(); onSetTrap(); }}
              className={cn(
                'rounded px-2 py-1 bg-accent text-accent-foreground font-heading touch-manipulation',
                isCompact ? 'text-[7px]' : 'text-[9px]'
              )}
            >
              🪤 Past
            </button>
          )}
          {onDiscard && (
            <button
              onClick={(e) => { e.stopPropagation(); onDiscard(); }}
              className={cn(
                'rounded px-2 py-1 bg-destructive/80 text-destructive-foreground font-heading touch-manipulation',
                isCompact ? 'text-[7px]' : 'text-[9px]'
              )}
            >
              ✕ Zahodit
            </button>
          )}
        </div>
      )}

      {/* === REACTION BADGE === */}
      {card.isReaction && (
        <div className={cn(
          'absolute top-0 left-0 bg-faction-reaction text-foreground font-heading font-bold rounded-br',
          isTiny ? 'text-[5px] px-0.5' : isCompact ? 'text-[6px] px-0.5' : 'text-[7px] px-1 py-0.5'
        )}>
          🪤 PAST
        </div>
      )}
    </div>
  );
}
