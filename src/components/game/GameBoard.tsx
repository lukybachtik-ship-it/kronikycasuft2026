import { GameState } from '@/game/types';
import { canPlayCard } from '@/game/gameLogic';
import { PlayerStats } from './PlayerStats';
import { TowerVisual } from './TowerVisual';
import { GameCard } from './GameCard';
import { motion, AnimatePresence } from 'framer-motion';

interface GameBoardProps {
  gameState: GameState;
  playerNumber: 1 | 2;
  onPlayCard: (cardIndex: number) => void;
  onDiscardCard: (cardIndex: number) => void;
}

export function GameBoard({ gameState, playerNumber, onPlayCard, onDiscardCard }: GameBoardProps) {
  const me = playerNumber === 1 ? gameState.player1 : gameState.player2;
  const opponent = playerNumber === 1 ? gameState.player2 : gameState.player1;
  const isMyTurn = gameState.currentTurn === playerNumber;

  return (
    <div className="flex flex-col h-screen stone-texture overflow-hidden">
      {/* Opponent stats */}
      <div className="p-3">
        <PlayerStats player={opponent} isOpponent isActive={!isMyTurn} />
      </div>

      {/* Battle field */}
      <div className="flex-1 flex items-center justify-center gap-16 relative px-8">
        {/* Left towers (opponent) */}
        <TowerVisual tower={opponent.tower} wall={opponent.wall} isLeft />

        {/* Center: last played card */}
        <div className="flex flex-col items-center gap-2">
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
        </div>

        {/* Right towers (me) */}
        <TowerVisual tower={me.tower} wall={me.wall} />
      </div>

      {/* My stats */}
      <div className="px-3 pb-1">
        <PlayerStats player={me} isActive={isMyTurn} />
      </div>

      {/* Hand */}
      <div className="px-4 pb-4 pt-2">
        <div className="flex justify-center gap-2 flex-wrap">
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
              />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
