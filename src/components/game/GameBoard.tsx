import { useState, useEffect } from 'react';
import { GameState, Card, FACTION_INFO } from '@/game/types';
import { PlayerStats } from './PlayerStats';
import { TowerVisual } from './TowerVisual';
import { GameCard } from './GameCard';
import { CardHand } from './CardHand';
import { EffectAnimation, EffectType } from './EffectAnimation';
import { CardLog } from './CardLog';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { FactionIcon } from './FactionIcon';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useIsLandscape } from '@/hooks/use-landscape';
import type { PendingAction } from '@/pages/Index';
import { getLeaderById } from '@/game/leaders';

interface GameBoardProps {
  gameState: GameState;
  playerNumber: 1 | 2;
  onPlayCard: (cardIndex: number) => void;
  onDiscardCard: (cardIndex: number) => void;
  onSetTrap?: (cardIndex: number) => void;
  effectAnim?: { type: EffectType; target: 'player' | 'opponent' } | null;
  triggeredReaction?: Card | null;
  triggeredReactionOwner?: 'me' | 'opponent';
  pendingAction?: PendingAction | null;
  onPendingDiscard?: (selectedIndices: number[]) => void;
  onOptionalPayment?: (accepted: boolean) => void;
  onSpyViewDismiss?: () => void;
  onUseLeaderAbility?: () => void;
  onLeaderResourceChoice?: (resource: string) => void;
  onLeaderCardChoice?: (cardIndex: number) => void;
  onLeaderSpyChoice?: (discardIdx: number, stealIdx: number) => void;
  onLeaderAutoPlay?: () => void;
}

export function GameBoard({ gameState, playerNumber, onPlayCard, onDiscardCard, onSetTrap, effectAnim, triggeredReaction, triggeredReactionOwner = 'opponent', pendingAction, onPendingDiscard, onOptionalPayment, onSpyViewDismiss, onUseLeaderAbility, onLeaderResourceChoice, onLeaderCardChoice, onLeaderSpyChoice, onLeaderAutoPlay }: GameBoardProps) {
  const me = playerNumber === 1 ? gameState.player1 : gameState.player2;
  const opponent = playerNumber === 1 ? gameState.player2 : gameState.player1;
  const isMyTurn = gameState.currentTurn === playerNumber;

  // Diagnostic logging — helps trace "both players see opponent's turn" bug reports
  useEffect(() => {
    const ct = gameState.currentTurn;
    if (ct !== 1 && ct !== 2) {
      console.error('[MP][GameBoard] Invalid currentTurn', { currentTurn: ct, playerNumber, turnNumber: gameState.turnNumber });
    }
    if (typeof playerNumber !== 'number' || (playerNumber !== 1 && playerNumber !== 2)) {
      console.error('[MP][GameBoard] Invalid playerNumber', { playerNumber, currentTurn: ct });
    }
    console.log('[MP][GameBoard]', {
      currentTurn: ct,
      playerNumber,
      isMyTurn: ct === playerNumber,
      turnNumber: gameState.turnNumber,
      stateVersion: (gameState as any).stateVersion,
      winner: gameState.winner,
    });
  }, [gameState.currentTurn, gameState.turnNumber, playerNumber, gameState.winner]);
  const [viewingTrap, setViewingTrap] = useState<Card | null>(null);
  const [selectedDiscardIndex, setSelectedDiscardIndex] = useState<number | null>(null);
  const [selectedStealIndex, setSelectedStealIndex] = useState<number | null>(null);
  const isLandscape = useIsLandscape();
  const myLeader = me.leaderId ? getLeaderById(me.leaderId) : null;
  const oppLeader = opponent.leaderId ? getLeaderById(opponent.leaderId) : null;

  const RESOURCE_LABELS: Record<string, string> = {
    materials: '🧱 Suroviny',
    faith: '✨ Víra',
    army: '⚔️ Armáda',
  };

  return (
    <div className="flex flex-col h-[100dvh] stone-texture overflow-y-auto overflow-x-hidden">
      {/* Opponent stats */}
      <div className={cn('relative shrink-0', isLandscape ? 'p-0.5 px-1' : 'p-1.5 sm:p-3', effectAnim?.target === 'opponent' && effectAnim.type === 'attack' && 'animate-shake')}>
        <div className="flex items-center gap-1">
          <div className="flex-1"><PlayerStats player={opponent} isOpponent isActive={!isMyTurn} showFaction={gameState.factionsEnabled} /></div>
          {oppLeader && gameState.leadersEnabled && (
            <div className="text-[8px] sm:text-[9px] font-heading text-muted-foreground shrink-0">
              👑 {oppLeader.name}
            </div>
          )}
        </div>
        {effectAnim?.target === 'opponent' && (
          <EffectAnimation effect={effectAnim.type} target="opponent" />
        )}
      </div>

      {/* Battle field */}
      <div className={cn('shrink-0 sm:flex-1 flex items-center justify-center gap-2 sm:gap-12 relative px-1 sm:px-8 min-h-[120px] sm:min-h-0', isLandscape && 'gap-4 min-h-[90px]')}>
        {/* Opponent's traps indicator */}
        {opponent.reactions.length > 0 && (
          <div className="absolute top-1 right-1 sm:top-2 sm:right-4 z-10">
            <div className="flex items-center gap-1 bg-faction-reaction/10 border border-faction-reaction/30 rounded px-1.5 py-0.5">
              <span className="text-[9px]">🪤</span>
              <span className="font-heading text-[8px] sm:text-[9px] text-faction-reaction">{opponent.reactions.length}</span>
            </div>
          </div>
        )}

        {/* Left towers (opponent) */}
        <div className={cn('shrink-0', effectAnim?.target === 'opponent' && effectAnim.type === 'destroy' && 'animate-shake')}>
          <TowerVisual tower={opponent.tower} wall={opponent.wall} isLeft label={opponent.name} />
        </div>

        {/* Center area */}
        <div className="flex flex-col items-center gap-1 sm:gap-3 min-w-0">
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
                  <p className="font-heading text-[9px] sm:text-[10px] text-faction-reaction font-bold">
                    🪤 {triggeredReactionOwner === 'me' ? 'TVÁ PAST AKTIVOVÁNA!' : 'PAST SOUPEŘE AKTIVOVÁNA!'}
                  </p>
                  <p className="font-heading text-[10px] sm:text-xs text-foreground">{triggeredReaction.name}</p>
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
            <p className="font-heading text-[10px] sm:text-xs text-muted-foreground">
              Tah {gameState.turnNumber}
            </p>
            <p className="font-heading text-xs sm:text-sm text-primary font-semibold">
              {isMyTurn ? 'Tvůj tah' : 'Soupeřův tah'}
            </p>
          </div>
        </div>

        {/* Right towers (me) + combo */}
        <div className={cn('shrink-0 flex flex-col items-center gap-0.5 sm:gap-1', effectAnim?.target === 'player' && effectAnim.type === 'attack' && 'animate-shake')}>
          <TowerVisual tower={me.tower} wall={me.wall} label={me.name} />
          {me.comboCounter > 0 && me.lastFactionPlayed && (
            <div className="border border-primary/40 rounded px-1 py-0.5 bg-primary/10 text-center">
              <p className="font-heading text-[8px] sm:text-[9px] text-muted-foreground">Combo</p>
              <p className="font-heading text-[10px] sm:text-xs text-primary font-bold">
                {me.comboCounter}/2 <FactionIcon faction={me.lastFactionPlayed} size="xs" />
              </p>
            </div>
          )}
          {/* Combo info popover + card log */}
          <div className="flex items-center gap-1">
          <Popover>
            <PopoverTrigger asChild>
              <button className="text-[8px] sm:text-[9px] font-heading text-muted-foreground hover:text-foreground transition-colors underline decoration-dotted touch-manipulation">
                ℹ️ Comba
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-56 sm:w-64 p-2 sm:p-3 text-xs" side="top">
              <p className="font-heading text-xs sm:text-sm text-primary mb-1.5">Combo efekty</p>
              <div className="space-y-1.5">
                <div>
                  <p className="font-heading font-semibold text-foreground text-[10px] sm:text-xs">
                    <FactionIcon faction={me.faction} size="xs" /> Tvoje: {FACTION_INFO[me.faction].comboName}
                  </p>
                  <p className="text-muted-foreground text-[9px] sm:text-[10px]">{FACTION_INFO[me.faction].comboEffect}</p>
                </div>
                <div className="border-t border-border pt-1.5">
                  <p className="font-heading font-semibold text-foreground text-[10px] sm:text-xs">
                    <FactionIcon faction={opponent.faction} size="xs" /> Soupeř: {FACTION_INFO[opponent.faction].comboName}
                  </p>
                  <p className="text-muted-foreground text-[9px] sm:text-[10px]">{FACTION_INFO[opponent.faction].comboEffect}</p>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <CardLog gameState={gameState} />
          </div>
          {/* Leader ability button */}
          {myLeader && gameState.leadersEnabled && (
            <Popover>
              <PopoverTrigger asChild>
                <button className={cn(
                  'text-[8px] sm:text-[9px] font-heading transition-colors underline decoration-dotted touch-manipulation',
                  me.leaderAbilityUsed ? 'text-muted-foreground/50' : 'text-accent-foreground hover:text-foreground'
                )}>
                  👑 {myLeader.name}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-60 sm:w-72 p-2 sm:p-3 text-xs" side="top">
                <p className="font-heading text-xs sm:text-sm text-primary mb-1">👑 {myLeader.name}</p>
                <div className="space-y-1.5">
                  <div>
                    <p className="font-heading font-semibold text-foreground text-[10px] sm:text-xs">⚡ {myLeader.passive.name}</p>
                    <p className="text-muted-foreground text-[9px] sm:text-[10px]">{myLeader.passive.description}</p>
                  </div>
                  <div className="border-t border-border pt-1.5">
                    <p className="font-heading font-semibold text-foreground text-[10px] sm:text-xs">🌟 {myLeader.ability.name}</p>
                    <p className="text-muted-foreground text-[9px] sm:text-[10px] mb-1">{myLeader.ability.description}</p>
                    {isMyTurn && !me.leaderAbilityUsed && onUseLeaderAbility && (
                      <Button size="sm" className="w-full text-[10px] font-heading" onClick={onUseLeaderAbility}>
                        🌟 Použít schopnost
                      </Button>
                    )}
                    {me.leaderAbilityUsed && (
                      <p className="text-[9px] text-muted-foreground/60 italic">Schopnost již použita</p>
                    )}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {/* Reaction traps zone */}
      {me.reactions.length > 0 && (
        <div className="px-1 sm:px-4 pb-0.5 shrink-0">
          <p className="font-heading text-[8px] sm:text-[9px] text-muted-foreground mb-0.5 text-center">🪤 Pasti</p>
          <div className="flex justify-center gap-0.5 sm:gap-1">
            {me.reactions.map((reaction, i) => (
              <button
                key={i}
                onClick={() => setViewingTrap(reaction)}
                className="w-6 h-8 sm:w-8 sm:h-12 rounded border border-faction-reaction/40 bg-faction-reaction/10 flex items-center justify-center hover:border-faction-reaction hover:bg-faction-reaction/20 transition-colors cursor-pointer touch-manipulation"
              >
                <span className="text-[8px] sm:text-[10px]">🪤</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* My stats */}
      <div className={cn('relative shrink-0', isLandscape ? 'px-1 pb-0' : 'px-1.5 sm:px-3 pb-0.5 sm:pb-1', effectAnim?.target === 'player' && effectAnim.type === 'defense' && 'animate-glow-pulse')}>
        <PlayerStats player={me} isActive={isMyTurn} showFaction={gameState.factionsEnabled} />
        {effectAnim?.target === 'player' && (
          <EffectAnimation effect={effectAnim.type} target="player" />
        )}
      </div>

      {/* Hand - using CardHand component */}
      <CardHand
        hand={me.hand}
        player={me}
        isMyTurn={isMyTurn}
        onPlayCard={onPlayCard}
        onDiscardCard={onDiscardCard}
        onSetTrap={onSetTrap ? (i) => onSetTrap(i) : undefined}
      />

      {/* Trap detail dialog */}
      <Dialog open={!!viewingTrap} onOpenChange={() => setViewingTrap(null)}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle className="font-heading">🪤 {viewingTrap?.name}</DialogTitle>
            <DialogDescription className="text-foreground/80">
              {viewingTrap?.specialRule}
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground italic">{viewingTrap?.flavorText}</p>
        </DialogContent>
      </Dialog>

      {/* Pending action: discard choice dialog */}
      <Dialog open={!!pendingAction && (pendingAction.type === 'discard_from_hand' || pendingAction.type === 'spy_discard')} onOpenChange={() => {}}>
        <DialogContent className="max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">{pendingAction?.description}</DialogTitle>
            <DialogDescription>Vyber kartu, kterou chceš zahodit</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 justify-center py-2">
            {pendingAction?.cards.map((card, i) => (
              <div
                key={`${card.id}-${i}`}
                className={cn(
                  'cursor-pointer transition-all touch-manipulation',
                  selectedDiscardIndex === i ? 'ring-2 ring-primary scale-105' : 'opacity-70 hover:opacity-100'
                )}
                onClick={() => setSelectedDiscardIndex(i)}
              >
                <GameCard card={card} canPlay={true} isSmall />
              </div>
            ))}
          </div>
          <Button
            disabled={selectedDiscardIndex === null}
            onClick={() => {
              if (selectedDiscardIndex !== null && onPendingDiscard) {
                onPendingDiscard([selectedDiscardIndex]);
                setSelectedDiscardIndex(null);
              }
            }}
            className="w-full font-heading"
          >
            Zahodit vybranou kartu
          </Button>
        </DialogContent>
      </Dialog>

      {/* Spy view: show opponent's hand (read-only) */}
      <Dialog open={!!pendingAction && pendingAction.type === 'spy_view'} onOpenChange={() => {}}>
        <DialogContent className="max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">🕵️ {pendingAction?.description}</DialogTitle>
            <DialogDescription>Prohlédni si soupeřovy karty</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 justify-center py-2 max-h-[50vh] overflow-y-auto">
            {pendingAction?.cards.map((card, i) => (
              <div key={`spy-view-${card.id}-${i}`}>
                <GameCard card={card} canPlay={false} isSmall />
              </div>
            ))}
          </div>
          {(pendingAction?.cards.length === 0) && (
            <p className="text-sm text-muted-foreground text-center py-4">Soupeř nemá žádné karty v ruce</p>
          )}
          <Button
            onClick={() => onSpyViewDismiss?.()}
            className="w-full font-heading"
          >
            ✅ Rozumím
          </Button>
        </DialogContent>
      </Dialog>

      {/* Pending action: optional payment dialog */}
      <Dialog open={!!pendingAction && pendingAction.type === 'optional_payment'} onOpenChange={() => {}}>
        <DialogContent className="max-w-sm" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">{pendingAction?.description}</DialogTitle>
            <DialogDescription>
              Máš {pendingAction?.paymentResource === 'materials' ? '🧱' : '✨'} {pendingAction?.paymentCost} na zaplacení?
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Button
              onClick={() => onOptionalPayment?.(true)}
              className="flex-1 font-heading"
            >
              ✅ Ano, zaplať
            </Button>
            <Button
              variant="secondary"
              onClick={() => onOptionalPayment?.(false)}
              className="flex-1 font-heading"
            >
              ❌ Ne, díky
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Leader ability: Choose resource */}
      <Dialog open={!!pendingAction && pendingAction.type === 'leader_choose_resource'} onOpenChange={() => {}}>
        <DialogContent className="max-w-sm" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">👑 {pendingAction?.description}</DialogTitle>
            <DialogDescription>Vyber zdroj</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {pendingAction?.resources?.map((resource) => (
              <Button
                key={resource}
                onClick={() => onLeaderResourceChoice?.(resource)}
                variant="secondary"
                className="w-full font-heading text-sm"
              >
                {RESOURCE_LABELS[resource] || resource}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Leader ability: Choose card (army card discount, discard from hand, pick from discard) */}
      <Dialog open={!!pendingAction && (pendingAction.type === 'leader_choose_army_card' || pendingAction.type === 'leader_choose_card' || pendingAction.type === 'leader_choose_from_discard' || pendingAction.type === 'leader_choose_from_revealed')} onOpenChange={() => {}}>
        <DialogContent className="max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">👑 {pendingAction?.description}</DialogTitle>
            <DialogDescription>Vyber kartu</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 justify-center py-2 max-h-[50vh] overflow-y-auto">
            {pendingAction?.cards.map((card, i) => (
              <div
                key={`leader-${card.id}-${i}`}
                className={cn(
                  'cursor-pointer transition-all touch-manipulation',
                  selectedDiscardIndex === i ? 'ring-2 ring-primary scale-105' : 'opacity-70 hover:opacity-100'
                )}
                onClick={() => setSelectedDiscardIndex(i)}
              >
                <GameCard card={card} canPlay={true} isSmall />
              </div>
            ))}
          </div>
          {pendingAction?.cards.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Žádné karty k výběru</p>
          )}
          <Button
            disabled={selectedDiscardIndex === null && (pendingAction?.cards.length || 0) > 0}
            onClick={() => {
              if (selectedDiscardIndex !== null) {
                onLeaderCardChoice?.(selectedDiscardIndex);
                setSelectedDiscardIndex(null);
              }
            }}
            className="w-full font-heading"
          >
            Potvrdit výběr
          </Button>
        </DialogContent>
      </Dialog>

      {/* Leader ability: Spy - discard 1 + steal 1 (Alexander VI) */}
      <Dialog open={!!pendingAction && pendingAction.type === 'leader_spy_discard_steal'} onOpenChange={() => {}}>
        <DialogContent className="max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">👑 {pendingAction?.description}</DialogTitle>
            <DialogDescription>
              {selectedDiscardIndex === null
                ? '1/2: Vyber kartu k ZAHOZENÍ'
                : selectedStealIndex === null
                  ? '2/2: Vyber kartu k UKRADENÍ'
                  : 'Potvrď výběr'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 justify-center py-2">
            {pendingAction?.cards.map((card, i) => {
              const isDiscard = selectedDiscardIndex === i;
              const isSteal = selectedStealIndex === i;
              return (
                <div
                  key={`spy-${card.id}-${i}`}
                  className={cn(
                    'cursor-pointer transition-all touch-manipulation relative',
                    isDiscard ? 'ring-2 ring-destructive scale-105' :
                    isSteal ? 'ring-2 ring-primary scale-105' :
                    'opacity-70 hover:opacity-100'
                  )}
                  onClick={() => {
                    if (selectedDiscardIndex === null) {
                      setSelectedDiscardIndex(i);
                    } else if (selectedDiscardIndex === i) {
                      setSelectedDiscardIndex(null); // deselect
                    } else if (selectedStealIndex === null) {
                      setSelectedStealIndex(i);
                    } else if (selectedStealIndex === i) {
                      setSelectedStealIndex(null); // deselect
                    }
                  }}
                >
                  <GameCard card={card} canPlay={true} isSmall />
                  {isDiscard && (
                    <div className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center text-[8px] font-bold">✕</div>
                  )}
                  {isSteal && (
                    <div className="absolute -top-1 -right-1 bg-primary text-primary-foreground rounded-full w-4 h-4 flex items-center justify-center text-[8px] font-bold">★</div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 text-[10px] text-muted-foreground justify-center">
            <span className="text-destructive">✕ = Zahodit</span>
            <span className="text-primary">★ = Ukrást</span>
          </div>
          <Button
            disabled={selectedDiscardIndex === null || selectedStealIndex === null}
            onClick={() => {
              if (selectedDiscardIndex !== null && selectedStealIndex !== null) {
                onLeaderSpyChoice?.(selectedDiscardIndex, selectedStealIndex);
                setSelectedDiscardIndex(null);
                setSelectedStealIndex(null);
              }
            }}
            className="w-full font-heading"
          >
            Potvrdit
          </Button>
        </DialogContent>
      </Dialog>

      {/* Leader ability: Auto-play (Roger Bacon) */}
      <Dialog open={!!pendingAction && pendingAction.type === 'leader_auto_play'} onOpenChange={() => {}}>
        <DialogContent className="max-w-sm" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading">👑 {pendingAction?.description}</DialogTitle>
            <DialogDescription>Tato karta bude zahrána zdarma</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-2">
            {pendingAction?.cards[0] && <GameCard card={pendingAction.cards[0]} canPlay={false} />}
          </div>
          <Button
            onClick={() => onLeaderAutoPlay?.()}
            className="w-full font-heading"
          >
            🌟 Zahrát
          </Button>
        </DialogContent>
      </Dialog>

      {/* Revealed top card (Alexander VI passive) */}
      {gameState.revealedTopCard && isMyTurn && myLeader?.id === 7 && (
        <div className="fixed bottom-2 right-2 z-50 bg-background/90 border border-primary/30 rounded p-1.5 shadow-lg">
          <p className="text-[8px] font-heading text-primary mb-0.5 text-center">👁 Vrchní karta soupeře</p>
          <GameCard card={gameState.revealedTopCard} canPlay={false} isSmall />
        </div>
      )}
    </div>
  );
}
