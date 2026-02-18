import { GameState, Card } from '@/game/types';
import { canPlayCard } from '@/game/gameLogic';
import { PlayerStats } from './PlayerStats';
import { TowerVisual } from './TowerVisual';
import { GameCard } from './GameCard';
import { EffectAnimation, EffectType } from './EffectAnimation';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface GameBoardProps {
  gameState: GameState;
  playerNumber: 1 | 2;
  onPlayCard: (cardIndex: number) => void;
  onDiscardCard: (cardIndex: number) => void;
  onSetTrap?: (cardIndex: number) => void;
  effectAnim?: { type: EffectType; target: 'player' | 'opponent' } | null;
  triggeredReaction?: Card | null;
}

export function GameBoard({ gameState, playerNumber, onPlayCard, onDiscardCard, onSetTrap, effectAnim, triggeredReaction }: GameBoardProps) {
  const me = playerNumber === 1 ? gameState.player1 : gameState.player2;
  const opponent = playerNumber === 1 ? gameState.player2 : gameState.player1;
  const isMyTurn = gameState.currentTurn === playerNumber;

  return (
    <div className="flex flex-col h-[100dvh] stone-texture overflow-auto">
      {/* Opponent stats */}
      <div className={cn('p-2 sm:p-3 relative shrink-0', effectAnim?.target === 'opponent' && effectAnim.type === 'attack' && 'animate-shake')}>
        <PlayerStats player={opponent} isOpponent isActive={!isMyTurn} />
        {effectAnim?.target === 'opponent' && (
          <EffectAnimation effect={effectAnim.type} target="opponent" />
        )}
      </div>

      {/* Battle field */}
      <div className="flex-1 flex items-center justify-center gap-4 sm:gap-12 relative px-2 sm:px-8 min-h-0">
        {/* Left towers (opponent) */}
        <div className={cn('shrink-0', effectAnim?.target === 'opponent' && effectAnim.type === 'destroy' && 'animate-shake')}>
          <TowerVisual tower={opponent.tower} wall={opponent.wall} isLeft label={opponent.name} />
        </div>

        {/* Center area */}
        <div className="flex flex-col items-center gap-2 sm:gap-3 min-w-0">
          {/* Triggered reaction notification */}
          <AnimatePresence>
            {triggeredReaction && (
              <motion.div
                initial={{ scale: 0, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, opacity: 0 }}
                className="mb-1"
              >
                <div className="border-2 border-faction-reaction/60 rounded px-2 py-1 bg-faction-reaction/10 text-center">
                  <p className="font-heading text-[10px] text-faction-reaction font-bold">🪤 PAST AKTIVOVÁNA!</p>
                  <p className="font-heading text-xs text-foreground">{triggeredReaction.name}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Last played card */}
          <AnimatePresence mode="wait">
            {gameState.lastPlayedCard && (
              <motion.div
                key={gameState.lastPlayedCard.id + '-' + gameState.turnNumber}
                initial={{ scale: 0.5, opacity: 0, y: -20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <GameCard card={gameState.lastPlayedCard} canPlay={false} isSmall />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="text-center">
            <p className="font-heading text-xs text-muted-foreground">
              Tah {gameState.turnNumber}
            </p>
            <p className="font-heading text-sm text-primary font-semibold">
              {isMyTurn ? 'Tvůj tah' : 'Soupeřův tah'}
            </p>
          </div>

          {/* Combo counter */}
          {me.comboCounter > 0 && me.lastFactionPlayed && (
            <div className="border border-primary/40 rounded px-2 py-1 bg-primary/10 text-center">
              <p className="font-heading text-[10px] text-muted-foreground">Combo</p>
              <p className="font-heading text-sm text-primary font-bold">
                {me.comboCounter}/2 {me.lastFactionPlayed === 'romans' ? '⚔️' : me.lastFactionPlayed === 'teutonic' ? '🛡️' : me.lastFactionPlayed === 'papal' ? '🐍' : '🔮'}
              </p>
              <p className="font-heading text-[9px] text-muted-foreground">
                ještě {2 - me.comboCounter} {2 - me.comboCounter === 1 ? 'karta' : 'karty'}
              </p>
            </div>
          )}
        </div>

        {/* Right towers (me) */}
        <div className={cn('shrink-0', effectAnim?.target === 'player' && effectAnim.type === 'attack' && 'animate-shake')}>
          <TowerVisual tower={me.tower} wall={me.wall} label={me.name} />
        </div>
      </div>

      {/* Reaction traps zone */}
      {me.reactions.length > 0 && (
        <div className="px-2 sm:px-4 pb-1 shrink-0">
          <p className="font-heading text-[9px] text-muted-foreground mb-1 text-center">🪤 Nastražené pasti</p>
          <div className="flex justify-center gap-1">
            {me.reactions.map((_, i) => (
              <div key={i} className="w-7 h-10 sm:w-8 sm:h-12 rounded border border-faction-reaction/40 bg-faction-reaction/10 flex items-center justify-center">
                <span className="text-[10px]">🪤</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Opponent's visible traps count */}
      {opponent.reactions.length > 0 && (
        <div className="absolute top-14 sm:top-16 right-2 sm:right-4">
          <div className="flex items-center gap-1 bg-faction-reaction/10 border border-faction-reaction/30 rounded px-2 py-0.5">
            <span className="text-[10px]">🪤</span>
            <span className="font-heading text-[9px] text-faction-reaction">{opponent.reactions.length} past{opponent.reactions.length > 1 ? 'í' : ''}</span>
          </div>
        </div>
      )}

      {/* My stats */}
      <div className={cn('px-2 sm:px-3 pb-1 relative shrink-0', effectAnim?.target === 'player' && effectAnim.type === 'defense' && 'animate-glow-pulse')}>
        <PlayerStats player={me} isActive={isMyTurn} />
        {effectAnim?.target === 'player' && (
          <EffectAnimation effect={effectAnim.type} target="player" />
        )}
      </div>

      {/* Hand */}
      <div className="px-2 sm:px-4 pb-3 sm:pb-4 pt-1 sm:pt-2 shrink-0">
        <div className="flex justify-center gap-1.5 sm:gap-2 flex-wrap">
          {me.hand.map((card, i) => (
            <motion.div
              key={`${card.id}-${i}`}
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: i * 0.05 }}
            >
              <GameCard
                card={card}
                canPlay={isMyTurn && canPlayCard(me, card)}
                onPlay={() => onPlayCard(i)}
                onDiscard={() => onDiscardCard(i)}
                onSetTrap={card.isReaction && onSetTrap ? () => onSetTrap(i) : undefined}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
