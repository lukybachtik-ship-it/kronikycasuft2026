import { useState } from 'react';
import { Card } from '@/game/types';
import { canPlayCard } from '@/game/gameLogic';
import { GameCard } from './GameCard';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useIsLandscape } from '@/hooks/use-landscape';
import type { PlayerState } from '@/game/types';

interface CardHandProps {
  hand: Card[];
  player: PlayerState;
  isMyTurn: boolean;
  onPlayCard: (index: number) => void;
  onDiscardCard: (index: number) => void;
  onSetTrap?: (index: number) => void;
}

export function CardHand({ hand, player, isMyTurn, onPlayCard, onDiscardCard, onSetTrap }: CardHandProps) {
  const isMobile = useIsMobile();
  const isLandscape = useIsLandscape();

  if (isMobile || isLandscape) {
    // Scrollable grid layout - 2 columns portrait, horizontal scroll landscape
    return (
      <div className={cn(
        'px-2 pb-2 pt-1 shrink-0',
        isLandscape ? 'pb-1' : ''
      )}>
        <div className={cn(
          'grid gap-2',
          isLandscape ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'
        )}>
          {hand.map((card, i) => {
            const playable = isMyTurn && canPlayCard(player, card);
            return (
              <motion.div
                key={`${card.id}-${i}`}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: i * 0.03 }}
                className={cn(
                  'relative',
                  !playable && 'opacity-50',
                )}
              >
                <GameCard
                  card={card}
                  canPlay={playable}
                  onPlay={() => onPlayCard(i)}
                  onDiscard={() => onDiscardCard(i)}
                  onSetTrap={card.isReaction && onSetTrap ? () => onSetTrap(i) : undefined}
                  isSmall={isLandscape ? 'tiny' : undefined}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    );
  }

  // Desktop layout - standard row
  return (
    <div className="px-4 pb-4 pt-2 shrink-0">
      <div className="flex justify-center gap-2">
        {hand.map((card, i) => (
          <motion.div
            key={`${card.id}-${i}`}
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: i * 0.05 }}
          >
            <GameCard
              card={card}
              canPlay={isMyTurn && canPlayCard(player, card)}
              onPlay={() => onPlayCard(i)}
              onDiscard={() => onDiscardCard(i)}
              onSetTrap={card.isReaction && onSetTrap ? () => onSetTrap(i) : undefined}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
