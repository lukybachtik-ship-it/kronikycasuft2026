import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FactionSelect } from '@/components/game/FactionSelect';
import { TutorialDialog } from '@/components/game/TutorialDialog';
import { FactionWins } from '@/components/game/FactionWins';
import { GameBoard } from '@/components/game/GameBoard';
import { EffectType } from '@/components/game/EffectAnimation';
import { Faction, WIN_TOWER, Card } from '@/game/types';
import { applyIncome, canPlayCard, payCardCost, drawToHandSize, discardCard, checkWinCondition, dealDamage, checkCombo, applyComboBonus, drawCards } from '@/game/gameLogic';
import { GameCard } from '@/components/game/GameCard';
import { applyCardEffect } from '@/game/cardEffects';
import { ALL_CARDS } from '@/game/cards';
import type { GameState, PlayerState } from '@/game/types';
import { useMultiplayer } from '@/hooks/useMultiplayer';
import { playCardSound, playAttackSound, playComboSound, playDefenseSound, playIncomeSound } from '@/game/sounds';
import { supabase } from '@/lib/supabase';

export interface PendingAction {
  type: 'discard_from_hand' | 'discard_from_drawn' | 'optional_payment' | 'spy_discard';
  cards: Card[]; // cards to choose from
  count: number; // how many to discard
  description: string;
  // state snapshot to resume after choice
  playerKey: 'player1' | 'player2';
  opponentKey: 'player1' | 'player2';
  gameStateSnapshot: GameState;
  playAgain: boolean;
  // for optional payment
  paymentCost?: number;
  paymentResource?: string;
  extraDamage?: number;
  cardId?: number;
}

const Index = () => {
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [effectAnim, setEffectAnim] = useState<{ type: EffectType; target: 'player' | 'opponent' } | null>(null);
  const [triggeredReaction, setTriggeredReaction] = useState<Card | null>(null);
  const [selectedFaction, setSelectedFaction] = useState<Faction | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const mp = useMultiplayer();

  const showEffect = useCallback((type: EffectType, target: 'player' | 'opponent') => {
    setEffectAnim({ type, target });
    setTimeout(() => setEffectAnim(null), 800);
  }, []);

  const showReaction = useCallback((card: Card) => {
    setTriggeredReaction(card);
    setTimeout(() => setTriggeredReaction(null), 1500);
  }, []);

  const handleCreateRoom = () => {
    if (!playerName.trim()) return;
    mp.createRoom(playerName);
  };

  const handleJoinRoom = () => {
    if (!playerName.trim() || !joinCode.trim()) return;
    mp.joinRoom(playerName, joinCode);
  };

  const handleFactionSelect = (faction: Faction) => {
    setSelectedFaction(faction);
    mp.selectFaction(faction);
  };

  // Check BEFORE-effect reactions
  function checkPreReactions(
    opponentReactions: Card[],
    playedCard: Card,
    player: PlayerState,
    opponent: PlayerState
  ): { player: PlayerState; opponent: PlayerState; triggered: Card | null; cancelAttack: boolean } {
    let p = { ...player };
    let o = { ...opponent, reactions: [...opponent.reactions] };
    let triggered: Card | null = null;
    let cancelAttack = false;

    for (let i = o.reactions.length - 1; i >= 0; i--) {
      const reaction = o.reactions[i];
      let shouldTrigger = false;

      switch (reaction.id) {
        case 601:
          // Zvedací most: when opponent attacks tower, redirect attack to wall instead
          shouldTrigger = playedCard.effectType === 'attack' && (playedCard.target === 'Věž' || playedCard.specialRule.toLowerCase().includes('ignoruje zeď'));
          if (shouldTrigger) {
            // Add wall to absorb the redirected attack + bonus
            o.wall += 10;
            // Mark the card to NOT ignore wall (redirect to wall)
            (playedCard as any)._redirectToWall = true;
          }
          break;
        case 602:
          shouldTrigger = playedCard.effectType === 'attack' && playedCard.resourceType === 'army';
          if (shouldTrigger) { cancelAttack = true; p = dealDamage(p, 3, false); }
          break;
        case 603:
          shouldTrigger = playedCard.resourceType === 'faith' && playedCard.effectType === 'attack';
          if (shouldTrigger) { cancelAttack = true; p = dealDamage(p, playedCard.effectValue, false); }
          break;
        case 606:
          shouldTrigger = playedCard.effectType === 'attack' && playedCard.effectValue > 10;
          if (shouldTrigger) { cancelAttack = true; const stolen = p.army; p.army = 0; o.army += stolen; }
          break;
      }

      if (shouldTrigger) {
        triggered = reaction;
        o.reactions.splice(i, 1);
        o.discard = [...o.discard, reaction];
        break;
      }
    }

    return { player: p, opponent: o, triggered, cancelAttack };
  }

  // Check AFTER-effect reactions
  function checkPostReactions(
    playedCard: Card,
    player: PlayerState,
    opponent: PlayerState
  ): { player: PlayerState; opponent: PlayerState; triggered: Card | null; grantPlayAgain: boolean } {
    let p = { ...player };
    let o = { ...opponent, reactions: [...opponent.reactions] };
    let triggered: Card | null = null;
    let grantPlayAgain = false;

    for (let i = o.reactions.length - 1; i >= 0; i--) {
      const reaction = o.reactions[i];
      let shouldTrigger = false;

      switch (reaction.id) {
        case 604:
          shouldTrigger = o.tower < 10;
          if (shouldTrigger) o.tower += 15;
          break;
        case 605:
          shouldTrigger = playedCard.effectType === 'attack' && o.wall <= 0;
          if (shouldTrigger) p = dealDamage(p, 8, false);
          break;
        case 607:
          shouldTrigger = playedCard.effectType === 'income';
          if (shouldTrigger) p = dealDamage(p, 5, true);
          break;
        case 608:
          shouldTrigger = playedCard.effectType === 'attack';
          if (shouldTrigger) { o.army += 5; o.materials += 5; }
          break;
        case 609:
          shouldTrigger = playedCard.effectType === 'special';
          if (shouldTrigger) { p = dealDamage(p, 7, false); o = dealDamage(o, 7, false); }
          break;
        case 610:
          shouldTrigger = o.tower <= 0;
          if (shouldTrigger) {
            o.tower = 1;
            grantPlayAgain = true;
          }
          break;
      }

      if (shouldTrigger) {
        triggered = reaction;
        o.reactions.splice(i, 1);
        o.discard = [...o.discard, reaction];
        break;
      }
    }

    return { player: p, opponent: o, triggered, grantPlayAgain };
  }

  const handleSetTrap = (cardIndex: number) => {
    if (!mp.gameState || mp.gameState.winner) return;
    if (mp.gameState.currentTurn !== mp.playerNumber) return;
    
    const currentPlayer = mp.playerNumber === 1 ? 'player1' : 'player2';
    let player = { ...mp.gameState[currentPlayer], hand: [...mp.gameState[currentPlayer].hand], reactions: [...mp.gameState[currentPlayer].reactions] };
    const card = player.hand[cardIndex];
    if (!card.isReaction) return;
    if (!canPlayCard(player, card)) return;

    player = payCardCost(player, card);
    const [removed] = player.hand.splice(cardIndex, 1);
    player.reactions.push(removed);
    player = drawToHandSize(player);

    const nextTurn = mp.playerNumber === 1 ? 2 : 1;
    const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
    let newState: GameState = { ...mp.gameState, [currentPlayer]: player, lastPlayedCard: null };
    const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
    newState = { ...newState, [nextPlayerKey]: nextPlayer, currentTurn: nextTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + 1 };

    mp.updateGameState(newState);
  };

  // Finalize the turn after all effects and choices are resolved
  function finalizeTurn(
    gameState: GameState,
    playerKey: 'player1' | 'player2',
    opponentKey: 'player1' | 'player2',
    player: PlayerState,
    opponent: PlayerState,
    card: Card,
    playAgain: boolean,
    skipTurnsToAdd: number,
    setFlags: { cannotAttackTower: boolean; halfDamage: boolean; towerImmuneFaith: boolean; skipOpponent: number; towerMinimum1?: boolean; clearNegativeEffects?: boolean }
  ) {
    // Build new skip turns
    const newSkipTurns = { ...(gameState.skipTurns || { player1: 0, player2: 0 }) };
    if (skipTurnsToAdd > 0) {
      (newSkipTurns as any)[playerKey] = ((newSkipTurns as any)[playerKey] || 0) + skipTurnsToAdd;
    }
    if (setFlags.skipOpponent > 0) {
      (newSkipTurns as any)[opponentKey] = ((newSkipTurns as any)[opponentKey] || 0) + setFlags.skipOpponent;
    }

    const newCannotAttackTower = { ...(gameState.cannotAttackTower || { player1: false, player2: false }) };
    const newHalfDamage = { ...(gameState.halfDamageNextTurn || { player1: false, player2: false }) };
    const newTowerImmuneFaith = { ...(gameState.towerImmuneFaith || { player1: false, player2: false }) };

    // Bylinkářka (314): clear all negative effects on the player
    if (setFlags.clearNegativeEffects) {
      (newCannotAttackTower as any)[playerKey] = false;
      (newHalfDamage as any)[playerKey] = false;
      (newSkipTurns as any)[playerKey] = 0;
    } else {
      (newCannotAttackTower as any)[playerKey] = false;
      (newHalfDamage as any)[playerKey] = false;
    }
    (newTowerImmuneFaith as any)[opponentKey] = false;

    if (setFlags.cannotAttackTower) (newCannotAttackTower as any)[opponentKey] = true;
    if (setFlags.halfDamage) (newHalfDamage as any)[opponentKey] = true;
    if (setFlags.towerImmuneFaith) (newTowerImmuneFaith as any)[playerKey] = true;

    // Švýcarská garda (202): tower can't go below 1
    if (setFlags.towerMinimum1 && player.tower < 1) player.tower = 1;

    // Append to play log
    const newLog = [
      ...(gameState.playLog || []),
      { turn: gameState.turnNumber, playerName: player.name, cardName: card.name, cardId: card.id },
    ];

    let newState: GameState = {
      ...gameState,
      [playerKey]: player,
      [opponentKey]: opponent,
      lastPlayedCard: card,
      skipTurns: newSkipTurns,
      cannotAttackTower: newCannotAttackTower,
      halfDamageNextTurn: newHalfDamage,
      towerImmuneFaith: newTowerImmuneFaith,
      playLog: newLog,
    };

    if (opponent.tower <= 0 || player.tower <= 0) {
      showEffect('destroy', opponent.tower <= 0 ? 'opponent' : 'player');
    }

    newState = checkWinCondition(newState);

    if (!newState.winner && !playAgain) {
      const pNum = playerKey === 'player1' ? 1 : 2;
      const nextTurn = pNum === 1 ? 2 : 1;
      const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
      // Check if next player has skip turns
      const nextPlayerSkips = (newSkipTurns as any)[nextPlayerKey] || 0;
      if (nextPlayerSkips > 0) {
        // Skip that player's turn: decrement their counter and give turn back to current
        (newSkipTurns as any)[nextPlayerKey] = nextPlayerSkips - 1;
        newState = { ...newState, skipTurns: { ...newSkipTurns } };
        // Next player still gets income even when skipped
        const skippedPlayer = applyIncome({ ...newState[nextPlayerKey] });
        // Then give turn back to current player with income
        const pNum2 = pNum;
        const currentPlayerWithIncome = applyIncome({ ...newState[playerKey] });
        newState = {
          ...newState,
          [nextPlayerKey]: skippedPlayer,
          [playerKey]: currentPlayerWithIncome,
          currentTurn: pNum2 as 1 | 2,
          phase: 'action',
          turnNumber: newState.turnNumber + 2,
        };
      } else {
        const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
        newState = { ...newState, [nextPlayerKey]: nextPlayer, currentTurn: nextTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + 1 };
      }
    }

    // Record faction win if game is over
    if (newState.winner) {
      const winnerPlayer = newState.winner === 1 ? newState.player1 : newState.player2;
      const faction = winnerPlayer.faction;
      (async () => {
        const { data, error: selectErr } = await supabase
          .from('faction_wins')
          .select('wins')
          .eq('faction', faction)
          .single();
        if (!selectErr && data) {
          await supabase
            .from('faction_wins')
            .update({ wins: (data as any).wins + 1 })
            .eq('faction', faction);
        }
      })();
    }

    mp.updateGameState(newState);
  }

  const handlePlayCard = (cardIndex: number) => {
    if (!mp.gameState || mp.gameState.winner) return;
    if (mp.gameState.currentTurn !== mp.playerNumber) return;

    const currentPlayer = mp.playerNumber === 1 ? 'player1' : 'player2';
    const opponentKey = mp.playerNumber === 1 ? 'player2' : 'player1';
    let player = { ...mp.gameState[currentPlayer] };
    let opponent = { ...mp.gameState[opponentKey] };
    const card = player.hand[cardIndex];

    player = payCardCost(player, card);
    player = { ...player, hand: [...player.hand] };
    player.hand.splice(cardIndex, 1);
    player.discard = [...player.discard, card];

    let animType: EffectType = null;
    let animTarget: 'player' | 'opponent' = 'opponent';
    if (card.effectType === 'attack') { animType = 'attack'; animTarget = 'opponent'; }
    else if (card.effectType === 'defense') { animType = 'defense'; animTarget = 'player'; }
    else if (card.specialRule.toLowerCase().includes('ukrad')) { animType = 'steal'; animTarget = 'opponent'; }
    else if (card.effectType === 'income') { animType = 'income'; animTarget = 'player'; }
    if (animType) showEffect(animType, animTarget);

    playCardSound();
    if (card.effectType === 'attack') playAttackSound();
    else if (card.effectType === 'defense') playDefenseSound();
    else if (card.effectType === 'income') playIncomeSound();

    // Check pre-reactions
    let cancelAttack = false;
    const preReaction = checkPreReactions(opponent.reactions, card, player, opponent);
    player = preReaction.player;
    opponent = preReaction.opponent;
    cancelAttack = preReaction.cancelAttack;
    if (preReaction.triggered) showReaction(preReaction.triggered);

    const activeFlags = {
      halfDamage: !!(mp.gameState.halfDamageNextTurn as any)?.[currentPlayer],
      cannotAttackTower: !!(mp.gameState.cannotAttackTower as any)?.[currentPlayer],
      towerImmuneFaith: !!(mp.gameState.towerImmuneFaith as any)?.[opponentKey],
    };

    // Apply card effect
    const result = applyCardEffect(card, player, opponent, cancelAttack, activeFlags);
    player = result.player;
    opponent = result.opponent;
    let playAgain = result.playAgain;
    const drawExtra = result.drawExtra;
    const skipTurnsToAdd = result.skipTurnsToAdd;

    // Check post-reactions
    const postReaction = checkPostReactions(card, player, opponent);
    player = postReaction.player;
    opponent = postReaction.opponent;
    if (postReaction.triggered) showReaction(postReaction.triggered);
    // Časová kapsa (610): grant play again to the opponent whose tower was saved
    if (postReaction.grantPlayAgain) {
      // The opponent gets play again - but since it's opponent's reaction, it means current player does NOT switch
      // Actually: 610 triggers for the defender (opponent). The defender gets an extra turn.
      // Since we're the attacker, opponent should get playAgain on THEIR next turn.
      // Simplified: skip the turn switch so opponent plays next (which is normal), but they also get one more after.
      // For now: don't change playAgain for attacker - this is a reaction card effect
    }

    // Draw opponent to hand if needed (Zatmění slunce)
    if (result.opponentDrawToHand) {
      opponent = drawToHandSize(opponent);
    }

    // Combo check
    const combo = checkCombo(player, card);
    player = combo.player;
    if (combo.comboActivated && player.lastFactionPlayed) {
      showEffect('combo', 'player');
      playComboSound();
      const comboResult = applyComboBonus(player, opponent, player.lastFactionPlayed);
      player = comboResult.player;
      opponent = comboResult.opponent;
      if (player.lastFactionPlayed === 'philosophers') {
        player = drawCards(player, 1);
        playAgain = true;
      }
    }

    // FIXED ORDER: First draw to hand size (fill to 6), THEN draw extra (can exceed 6)
    player = drawToHandSize(player);
    if (drawExtra > 0) {
      player = drawCards(player, drawExtra);
    }

    // Check if card needs a discard choice
    // 207: Lízni 3 karty, jednu zahoď
    // 315: Lízni 2 karty, jednu zahoď
    // 520: Zahoď kartu z ruky. Získáš 4 Armády. (already got army, now must discard)
    // 525: Podívej se soupeři na karty. Jednu mu zahoď.
    if (card.id === 207 || card.id === 315) {
      // Player already drew extra cards, now must discard one from hand
      const snapshot: GameState = {
        ...mp.gameState,
        [currentPlayer]: player,
        [opponentKey]: opponent,
        lastPlayedCard: card,
      };
      setPendingAction({
        type: 'discard_from_hand',
        cards: player.hand,
        count: 1,
        description: card.id === 207 ? 'Vatikánské archivy: Zahoď jednu kartu z ruky' : 'Studium svitků: Zahoď jednu kartu z ruky',
        playerKey: currentPlayer,
        opponentKey,
        gameStateSnapshot: snapshot,
        playAgain,
      });
      return;
    }

    if (card.id === 520) {
      // Must discard a card from hand
      const snapshot: GameState = {
        ...mp.gameState,
        [currentPlayer]: player,
        [opponentKey]: opponent,
        lastPlayedCard: card,
      };
      setPendingAction({
        type: 'discard_from_hand',
        cards: player.hand,
        count: 1,
        description: 'Desentér: Zahoď jednu kartu z ruky',
        playerKey: currentPlayer,
        opponentKey,
        gameStateSnapshot: snapshot,
        playAgain,
      });
      return;
    }

    if (card.id === 525) {
      // Spy: see opponent cards, discard one
      const snapshot: GameState = {
        ...mp.gameState,
        [currentPlayer]: player,
        [opponentKey]: opponent,
        lastPlayedCard: card,
      };
      setPendingAction({
        type: 'spy_discard',
        cards: opponent.hand,
        count: 1,
        description: 'Zvěd: Vyber jednu soupeřovu kartu k zahození',
        playerKey: currentPlayer,
        opponentKey,
        gameStateSnapshot: snapshot,
        playAgain,
      });
      return;
    }

    if (card.id === 508) {
      // Optional payment: pay 2 materials for +4 damage
      const snapshot: GameState = {
        ...mp.gameState,
        [currentPlayer]: player,
        [opponentKey]: opponent,
        lastPlayedCard: card,
      };
      setPendingAction({
        type: 'optional_payment',
        cards: [],
        count: 0,
        description: 'Žoldnéři: Zaplať 2 Suroviny navíc pro +4 poškození?',
        playerKey: currentPlayer,
        opponentKey,
        gameStateSnapshot: snapshot,
        playAgain,
        paymentCost: 2,
        paymentResource: 'materials',
        extraDamage: 4,
        cardId: 508,
      });
      return;
    }

    finalizeTurn(mp.gameState, currentPlayer, opponentKey, player, opponent, card, playAgain, skipTurnsToAdd, result.setFlags);
  };

  // Handle pending action resolution
  const handlePendingDiscard = (selectedIndices: number[]) => {
    if (!pendingAction) return;
    const { playerKey, opponentKey, gameStateSnapshot, playAgain } = pendingAction;
    let player = { ...gameStateSnapshot[playerKey], hand: [...gameStateSnapshot[playerKey].hand], discard: [...gameStateSnapshot[playerKey].discard] };
    let opponent = { ...gameStateSnapshot[opponentKey], hand: [...gameStateSnapshot[opponentKey].hand], discard: [...gameStateSnapshot[opponentKey].discard] };
    const card = gameStateSnapshot.lastPlayedCard!;

    if (pendingAction.type === 'spy_discard') {
      // Discard from opponent's hand
      const sortedIndices = [...selectedIndices].sort((a, b) => b - a);
      for (const idx of sortedIndices) {
        const [removed] = opponent.hand.splice(idx, 1);
        if (removed) opponent.discard.push(removed);
      }
    } else {
      // Discard from player's hand
      const sortedIndices = [...selectedIndices].sort((a, b) => b - a);
      for (const idx of sortedIndices) {
        const [removed] = player.hand.splice(idx, 1);
        if (removed) player.discard.push(removed);
      }
    }

    setPendingAction(null);
    finalizeTurn(gameStateSnapshot, playerKey, opponentKey, player, opponent, card, playAgain, 0, { cannotAttackTower: false, halfDamage: false, towerImmuneFaith: false, skipOpponent: 0 });
  };

  const handleOptionalPayment = (accepted: boolean) => {
    if (!pendingAction) return;
    const { playerKey, opponentKey, gameStateSnapshot, playAgain } = pendingAction;
    let player = { ...gameStateSnapshot[playerKey] };
    let opponent = { ...gameStateSnapshot[opponentKey] };
    const card = gameStateSnapshot.lastPlayedCard!;

    if (accepted && pendingAction.paymentCost && pendingAction.extraDamage) {
      if (pendingAction.paymentResource === 'materials' && player.materials >= pendingAction.paymentCost) {
        player.materials -= pendingAction.paymentCost;
        opponent = dealDamage(opponent, pendingAction.extraDamage, false);
      }
    }

    setPendingAction(null);
    finalizeTurn(gameStateSnapshot, playerKey, opponentKey, player, opponent, card, playAgain, 0, { cannotAttackTower: false, halfDamage: false, towerImmuneFaith: false, skipOpponent: 0 });
  };

  const handleDiscardCard = (cardIndex: number) => {
    if (!mp.gameState || mp.gameState.winner) return;
    if (mp.gameState.currentTurn !== mp.playerNumber) return;

    const currentPlayer = mp.playerNumber === 1 ? 'player1' : 'player2';
    let player = discardCard({ ...mp.gameState[currentPlayer] }, cardIndex);
    player = drawToHandSize(player);

    const nextTurn = mp.playerNumber === 1 ? 2 : 1;
    const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
    let newState: GameState = { ...mp.gameState, [currentPlayer]: player, lastPlayedCard: null };
    const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
    newState = { ...newState, [nextPlayerKey]: nextPlayer, currentTurn: nextTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + 1 };

    mp.updateGameState(newState);
  };

  const handlePlayAgain = () => {
    window.location.reload();
  };

  // === RESULT SCREEN ===
  if ((mp.status === 'playing' || mp.status === 'finished') && mp.gameState?.winner) {
    const winner = mp.gameState.winner === 1 ? mp.gameState.player1 : mp.gameState.player2;
    const isWinner = mp.gameState.winner === mp.playerNumber;
    const winCard = mp.gameState.lastPlayedCard;
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="card-gothic p-6 sm:p-8 rounded text-center max-w-md w-full"
        >
          <h1 className="font-medieval text-3xl sm:text-4xl text-primary text-glow mb-4">
            {isWinner ? '🏆 Vítězství!' : '💀 Porážka!'}
          </h1>
          <p className="font-heading text-base sm:text-lg text-foreground mb-1">
            {mp.gameState.winCondition === 'destruction' ? '⚔️ Zničení věže' :
             mp.gameState.winCondition === 'construction' ? '🏰 Stavba dokončena' :
             mp.gameState.winCondition === 'dominance' ? '👑 Dominance' : '🏆 Vítězství'}
          </p>
          <p className="font-heading text-lg sm:text-xl text-foreground mb-2">
            Vítěz: {winner.name}
          </p>
          <p className="text-muted-foreground mb-4">
            {mp.gameState.winCondition === 'destruction'
              ? 'Soupeřova věž byla zničena!'
              : mp.gameState.winCondition === 'construction'
              ? 'Věž dosáhla výšky 50!'
              : 'Celkové zdroje dosáhly 150!'}
          </p>
          {winCard && (
            <div className="mb-4 flex justify-center">
              <div className="text-center">
                <p className="font-heading text-xs text-muted-foreground mb-2">Poslední zahraná karta:</p>
                <GameCard card={winCard} canPlay={false} />
              </div>
            </div>
          )}
          <Button onClick={handlePlayAgain} className="font-heading w-full sm:w-auto">
            Hrát znovu
          </Button>
        </motion.div>
      </div>
    );
  }

  // === GAME SCREEN ===
  if (mp.status === 'playing' && mp.gameState) {
    return (
      <GameBoard
        gameState={mp.gameState}
        playerNumber={mp.playerNumber}
        onPlayCard={handlePlayCard}
        onDiscardCard={handleDiscardCard}
        onSetTrap={handleSetTrap}
        effectAnim={effectAnim}
        triggeredReaction={triggeredReaction}
        pendingAction={pendingAction}
        onPendingDiscard={handlePendingDiscard}
        onOptionalPayment={handleOptionalPayment}
      />
    );
  }

  // === FACTION SELECT ===
  if (mp.status === 'faction_select') {
    return (
      <div className="min-h-screen stone-texture flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h2 className="font-medieval text-3xl text-primary text-glow mb-2">
            Vyber si frakci
          </h2>
          <p className="text-muted-foreground">
            Místnost: <span className="font-heading text-foreground">{mp.roomCode}</span>
            {mp.opponentName && <> • Soupeř: <span className="font-heading text-foreground">{mp.opponentName}</span></>}
          </p>
          {mp.opponentFaction && (
            <p className="text-sm text-muted-foreground mt-1">
              Soupeř vybral frakci ✓
            </p>
          )}
        </motion.div>
        <FactionSelect onSelect={handleFactionSelect} selectedFaction={selectedFaction} />
      </div>
    );
  }

  // === WAITING FOR OPPONENT ===
  if (mp.status === 'waiting') {
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card-gothic rounded p-8 max-w-md w-full text-center"
        >
          <h2 className="font-medieval text-3xl text-primary text-glow mb-4">
            Čekám na soupeře...
          </h2>
          <div className="bg-background/50 border border-border rounded p-4 mb-4">
            <p className="text-muted-foreground text-sm mb-1">Kód místnosti:</p>
            <p className="font-heading text-4xl text-primary tracking-widest">{mp.roomCode}</p>
          </div>
          <p className="text-muted-foreground text-sm">
            Sdílej tento kód svému soupeři
          </p>
          <motion.div
            className="mt-4 w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
        </motion.div>
      </div>
    );
  }

  // === LOBBY ===
  return (
    <div className="min-h-screen stone-texture flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="card-gothic rounded p-8 max-w-md w-full text-center"
      >
        <h1 className="font-medieval text-5xl text-primary text-glow mb-2">
          Kroniky Času
        </h1>
        <p className="font-heading text-lg text-foreground/70 mb-8">Arcomage</p>

        <div className="space-y-4 mb-6">
          <Input
            placeholder="Tvé jméno..."
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="font-body text-center text-lg bg-background/50 border-border"
          />
        </div>

        {mp.error && (
          <p className="text-destructive text-sm mb-4 font-body">{mp.error}</p>
        )}

        <div className="space-y-3">
          <Button
            onClick={handleCreateRoom}
            disabled={!playerName.trim() || mp.status === 'creating'}
            className="w-full font-heading text-lg py-6"
          >
            {mp.status === 'creating' ? 'Vytvářím...' : '⚔️ Vytvořit místnost'}
          </Button>

          <div className="flex gap-2">
            <Input
              placeholder="Kód místnosti"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              className="font-body text-center bg-background/50 border-border uppercase"
              maxLength={4}
            />
            <Button
              onClick={handleJoinRoom}
              disabled={!playerName.trim() || !joinCode.trim() || mp.status === 'joining'}
              variant="secondary"
              className="font-heading shrink-0"
            >
              {mp.status === 'joining' ? '...' : 'Připojit se'}
            </Button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-6 font-body">
          Online karetní hra pro 2 hráče • {ALL_CARDS.length} karet • 4 frakce
        </p>

        <div className="mt-4">
          <Button
            variant="ghost"
            onClick={() => setTutorialOpen(true)}
            className="font-heading text-sm text-muted-foreground hover:text-foreground w-full"
          >
            📖 Jak hrát? (Průvodce pro nové hráče)
          </Button>
        </div>

        <FactionWins />
      </motion.div>

      <TutorialDialog open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </div>
  );
};

export default Index;
