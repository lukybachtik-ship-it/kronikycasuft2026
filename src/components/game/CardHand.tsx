import { useState } from 'react';
import { Card } from '@/game/types';
import { canPlayCard } from '@/game/gameLogic';
import { GameCard } from './GameCard';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import type { PlayerState } from '@/game/types';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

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
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const expandedCard = expandedIndex !== null ? hand[expandedIndex] : null;
  const canPlayExpanded = expandedCard ? isMyTurn && canPlayCard(player, expandedCard) : false;

  if (isMobile) {
    // Fan layout for mobile
    const totalCards = hand.length;
    const fanAngle = Math.min(8, 40 / totalCards); // degrees per card
    const totalAngle = fanAngle * (totalCards - 1);
    const startAngle = -totalAngle / 2;

    return (
      <>
        <div className="px-1 pb-2 pt-1 shrink-0">
          <div className="flex justify-center items-end relative" style={{ height: '110px' }}>
            {hand.map((card, i) => {
              const angle = startAngle + i * fanAngle;
              const yOffset = Math.abs(angle) * 0.4; // arc effect
              const playable = isMyTurn && canPlayCard(player, card);

              return (
                <motion.div
                  key={`${card.id}-${i}`}
                  initial={{ y: 60, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className={cn(
                    'absolute cursor-pointer transition-transform duration-150 touch-manipulation',
                    !playable && 'opacity-50',
                  )}
                  style={{
                    transform: `rotate(${angle}deg) translateY(${yOffset}px)`,
                    transformOrigin: 'bottom center',
                    zIndex: i,
                    left: `calc(50% - 36px + ${(i - (totalCards - 1) / 2) * 28}px)`,
                  }}
                  onClick={() => setExpandedIndex(i)}
                  whileTap={{ scale: 1.05, y: -10 }}
                >
                  <GameCard card={card} canPlay={playable} isSmall />
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Expanded card dialog for mobile */}
        <Dialog open={expandedIndex !== null} onOpenChange={() => setExpandedIndex(null)}>
          <DialogContent className="max-w-[200px] p-3 flex flex-col items-center gap-2 bg-transparent border-none shadow-none [&>button]:hidden">
            {expandedCard && (
              <>
                <GameCard card={expandedCard} canPlay={canPlayExpanded} />
                <div className="flex gap-2 w-full">
                  {canPlayExpanded && (
                    <Button
                      size="sm"
                      className="flex-1 font-heading text-xs"
                      onClick={() => {
                        const idx = expandedIndex!;
                        setExpandedIndex(null);
                        onPlayCard(idx);
                      }}
                    >
                      ▶ Hrát
                    </Button>
                  )}
                  {expandedCard.isReaction && onSetTrap && canPlayExpanded && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1 font-heading text-xs"
                      onClick={() => {
                        const idx = expandedIndex!;
                        setExpandedIndex(null);
                        onSetTrap(idx);
                      }}
                    >
                      🪤 Past
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="destructive"
                    className="flex-1 font-heading text-xs"
                    onClick={() => {
                      const idx = expandedIndex!;
                      setExpandedIndex(null);
                      onDiscardCard(idx);
                    }}
                    disabled={!isMyTurn}
                  >
                    ✕ Zahodit
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </>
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
