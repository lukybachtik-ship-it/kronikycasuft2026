import { useState } from 'react';
import { GameState } from '@/game/types';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardLogProps {
  gameState: GameState;
}

export function CardLog({ gameState }: CardLogProps) {
  const [open, setOpen] = useState(false);
  const log = gameState.playLog || [];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="font-heading text-[9px] sm:text-[10px] text-muted-foreground hover:text-foreground transition-colors underline decoration-dotted touch-manipulation"
      >
        📜 Log ({log.length})
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 8 }}
            className="absolute bottom-6 left-0 z-50 w-52 sm:w-64 bg-card border border-border rounded shadow-lg p-2 max-h-48 overflow-y-auto"
          >
            <p className="font-heading text-xs text-primary mb-1.5 border-b border-border/40 pb-1">Log zahraných karet</p>
            {log.length === 0 ? (
              <p className="text-[10px] text-muted-foreground italic">Žádné karty nebyly zahrány</p>
            ) : (
              <div className="space-y-0.5">
                {[...log].reverse().map((entry, i) => (
                  <div key={i} className={cn('text-[9px] sm:text-[10px] py-0.5 border-b border-border/20 last:border-0')}>
                    <span className="text-muted-foreground">T{entry.turn} </span>
                    <span className="text-foreground/80 font-semibold">{entry.playerName}:</span>
                    <span className="text-foreground"> {entry.cardName}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
