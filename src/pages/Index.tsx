import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FactionSelect } from '@/components/game/FactionSelect';
import { GameBoard } from '@/components/game/GameBoard';
import { EffectType } from '@/components/game/EffectAnimation';
import { Faction, WIN_TOWER, Card } from '@/game/types';
import { applyIncome, canPlayCard, payCardCost, drawToHandSize, discardCard, checkWinCondition, dealDamage, checkCombo, applyComboBonus, drawCards } from '@/game/gameLogic';
import type { GameState, PlayerState } from '@/game/types';
import { useMultiplayer } from '@/hooks/useMultiplayer';
import { playCardSound, playAttackSound, playComboSound, playDefenseSound, playIncomeSound } from '@/game/sounds';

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
          shouldTrigger = playedCard.effectType === 'attack' && (playedCard.target === 'Věž' || playedCard.specialRule.toLowerCase().includes('ignoruje zeď'));
          if (shouldTrigger) o.wall += 10;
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
  ): { player: PlayerState; opponent: PlayerState; triggered: Card | null } {
    let p = { ...player };
    let o = { ...opponent, reactions: [...opponent.reactions] };
    let triggered: Card | null = null;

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
          if (shouldTrigger) o.tower = 1;
          break;
      }

      if (shouldTrigger) {
        triggered = reaction;
        o.reactions.splice(i, 1);
        o.discard = [...o.discard, reaction];
        break;
      }
    }

    return { player: p, opponent: o, triggered };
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
    setFlags: { cannotAttackTower: boolean; halfDamage: boolean; towerImmuneFaith: boolean; skipOpponent: number }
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

    (newCannotAttackTower as any)[playerKey] = false;
    (newHalfDamage as any)[playerKey] = false;
    (newTowerImmuneFaith as any)[opponentKey] = false;

    if (setFlags.cannotAttackTower) (newCannotAttackTower as any)[opponentKey] = true;
    if (setFlags.halfDamage) (newHalfDamage as any)[opponentKey] = true;
    if (setFlags.towerImmuneFaith) (newTowerImmuneFaith as any)[playerKey] = true;

    let newState: GameState = {
      ...gameState,
      [playerKey]: player,
      [opponentKey]: opponent,
      lastPlayedCard: card,
      skipTurns: newSkipTurns,
      cannotAttackTower: newCannotAttackTower,
      halfDamageNextTurn: newHalfDamage,
      towerImmuneFaith: newTowerImmuneFaith,
    };

    if (opponent.tower <= 0 || player.tower <= 0) {
      showEffect('destroy', opponent.tower <= 0 ? 'opponent' : 'player');
    }

    newState = checkWinCondition(newState);

    if (!newState.winner && !playAgain) {
      const pNum = playerKey === 'player1' ? 1 : 2;
      const nextTurn = pNum === 1 ? 2 : 1;
      const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
      const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
      newState = { ...newState, [nextPlayerKey]: nextPlayer, currentTurn: nextTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + 1 };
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

    // Check skip turns
    const skipTurns = mp.gameState.skipTurns || { player1: 0, player2: 0 };
    if ((skipTurns as any)[currentPlayer] > 0) {
      const newSkip = { ...skipTurns, [currentPlayer]: (skipTurns as any)[currentPlayer] - 1 };
      const nextTurn = mp.playerNumber === 1 ? 2 : 1;
      const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
      const nextPlayer = applyIncome({ ...mp.gameState[nextPlayerKey] });
      mp.updateGameState({
        ...mp.gameState,
        [nextPlayerKey]: nextPlayer,
        currentTurn: nextTurn as 1 | 2,
        phase: 'action',
        turnNumber: mp.gameState.turnNumber + 1,
        skipTurns: newSkip,
        lastPlayedCard: null,
      });
      return;
    }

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
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="card-gothic p-8 rounded text-center max-w-md"
        >
          <h1 className="font-medieval text-4xl text-primary text-glow mb-4">
            {isWinner ? '🏆 Vítězství!' : '💀 Porážka!'}
          </h1>
          <p className="font-heading text-lg text-foreground mb-1">
            {mp.gameState.winCondition === 'destruction' ? '⚔️ Zničení věže' : '🏰 Stavba dokončena'}
          </p>
          <p className="font-heading text-xl text-foreground mb-2">
            Vítěz: {winner.name}
          </p>
          <p className="text-muted-foreground mb-6">
            {mp.gameState.winCondition === 'destruction'
              ? 'Soupeřova věž byla zničena!'
              : 'Věž dosáhla výšky 50!'}
          </p>
          <Button onClick={handlePlayAgain} className="font-heading">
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
          Online karetní hra pro 2 hráče • 113 karet • 4 frakce
        </p>
      </motion.div>
    </div>
  );
};

// Card effect application
function applyCardEffect(
  card: { id: number; effectType: string; effectValue: number; target: string; specialRule: string; resourceType: string },
  player: any,
  opponent: any,
  cancelAttack: boolean = false,
  flags: { halfDamage?: boolean; cannotAttackTower?: boolean; towerImmuneFaith?: boolean } = {}
): { player: any; opponent: any; playAgain: boolean; drawExtra: number; skipTurnsToAdd: number; opponentDrawToHand: boolean; setFlags: { cannotAttackTower: boolean; halfDamage: boolean; towerImmuneFaith: boolean; skipOpponent: number } } {
  let p = { ...player, hand: [...player.hand], deck: [...player.deck], discard: [...player.discard] };
  let o = { ...opponent, hand: [...opponent.hand], deck: [...opponent.deck], discard: [...opponent.discard] };
  let playAgain = false;
  let drawExtra = 0;
  let skipTurnsToAdd = 0;
  let opponentDrawToHand = false;
  const setFlags = { cannotAttackTower: false, halfDamage: false, towerImmuneFaith: false, skipOpponent: 0 };

  const rule = card.specialRule.toLowerCase();
  if (rule.includes('hraj znova')) playAgain = true;

  // Parse draw instructions
  if (rule.includes('lízni 3 karty')) drawExtra += 3;
  else if (rule.includes('lízni 2 karty')) drawExtra += 2;
  else if (rule.includes('lízni kartu navíc') || rule.includes('lízni kartu')) drawExtra += 1;

  // Parse skip turns
  if (rule.includes('2 kola nemůžeš hrát')) skipTurnsToAdd = 2;

  // Apply half damage modifier
  let effectiveDmg = card.effectValue;
  if (flags.halfDamage && card.effectType === 'attack') effectiveDmg = Math.floor(effectiveDmg / 2);

  switch (card.effectType) {
    case 'attack': {
      if (cancelAttack) {
        if (card.id === 103) p.wall = Math.max(0, p.wall - 5);
        if (card.id === 302) p.wall = Math.max(0, p.wall - 5);
        if (card.id === 307) p.tower = Math.max(0, p.tower - 4);
        if (card.id === 313) p.wall = Math.max(0, p.wall - 2);
        if (card.id === 507) p.wall = Math.max(0, p.wall - 4);
        if (card.id === 418) p.army -= 5;
        break;
      }

      let ignoreWall = rule.includes('ignoruje zeď');
      let dmg = effectiveDmg;

      if (flags.cannotAttackTower && (card.target === 'Věž' || ignoreWall)) {
        ignoreWall = false;
      }
      if (flags.towerImmuneFaith && card.resourceType === 'faith' && (card.target === 'Věž' || ignoreWall)) {
        ignoreWall = false;
      }

      if (card.id === 402 && o.army > p.army) dmg += (flags.halfDamage ? 2 : 5);
      if (card.id === 309 && o.wall > 20) dmg *= 2;
      if (card.id === 413) { playAgain = Math.random() > 0.5; }

      // Overflow cards: if wall destroyed, rest goes to tower
      if (card.id === 3 || card.id === 301 || card.id === 303) {
        const wallDmg = Math.min(o.wall, dmg);
        o.wall -= wallDmg;
        const overflow = dmg - wallDmg;
        if (overflow > 0) {
          o.tower = Math.max(0, o.tower - overflow);
        }
      } else if (card.id === 501) {
        // Tamerlán: destroy wall, rest to tower
        const wallDmg = o.wall;
        o.wall = 0;
        const overflow = dmg - wallDmg;
        if (overflow > 0) {
          o.tower = Math.max(0, o.tower - overflow);
        }
      } else if (card.id === 105) {
        o = dealDamage(o, dmg, false);
      } else if (card.id === 107) {
        const wallDmg = flags.halfDamage ? 5 : 10;
        const towerDmg = flags.halfDamage ? 2 : 5;
        o.wall = Math.max(0, o.wall - wallDmg);
        o.tower = Math.max(0, o.tower - towerDmg);
      } else if (card.target === 'Vše') {
        o = dealDamage(o, dmg, false);
        if (card.id === 316) { p.wall = 0; o.wall = 0; p.tower = Math.max(0, p.tower - 20); o.tower = Math.max(0, o.tower - 20); }
      } else if (card.target === 'Věž' || ignoreWall) {
        o = dealDamage(o, dmg, true);
      } else {
        o = dealDamage(o, dmg, false);
      }

      // Side effects
      if (card.id === 103) p.wall = Math.max(0, p.wall - 5);
      if (card.id === 201) o.army = Math.max(0, o.army - 4);
      if (card.id === 204) { const stolen = Math.min(o.materials, 3); o.materials -= stolen; p.materials += stolen; }
      if (card.id === 302) p.wall = Math.max(0, p.wall - 5);
      if (card.id === 307) p.tower = Math.max(0, p.tower - 4);
      if (card.id === 313) p.wall = Math.max(0, p.wall - 2);
      if (card.id === 410) o.armyIncome = Math.max(1, o.armyIncome - 1);
      if (card.id === 507) p.wall = Math.max(0, p.wall - 4);
      if (card.id === 209) { o.materialIncome = Math.max(1, o.materialIncome - 1); o.faithIncome = Math.max(1, o.faithIncome - 1); o.armyIncome = Math.max(1, o.armyIncome - 1); }
      if (card.id === 217) o.faith = Math.max(0, o.faith - 1);
      if (card.id === 414) p.wall += 2;
      if (card.id === 407) p.wall += 6;
      if (card.id === 502) { p.tower = Math.max(0, p.tower - 8); o.tower = Math.max(0, o.tower - 8); p.materialIncome = Math.max(1, p.materialIncome - 1); p.faithIncome = Math.max(1, p.faithIncome - 1); p.armyIncome = Math.max(1, p.armyIncome - 1); o.materialIncome = Math.max(1, o.materialIncome - 1); o.faithIncome = Math.max(1, o.faithIncome - 1); o.armyIncome = Math.max(1, o.armyIncome - 1); }
      if (card.id === 501) { p.materialIncome = 0; p.faithIncome = 0; p.armyIncome = 0; }
      if (card.id === 514) p.army += 1;
      if (card.id === 522) o.armyIncome = Math.max(1, o.armyIncome - 1);
      if (card.id === 524 && o.army === 0) { o = dealDamage(o, dmg, true); }
      if (card.id === 418) p.army -= 5;
      if (card.id === 512) { const stolen = Math.min(o.materials, 3); o.materials -= stolen; p.materials += 1; }
      if (card.id === 518) { o.materialIncome = Math.max(1, o.materialIncome - 1); o.faithIncome = Math.max(1, o.faithIncome - 1); o.armyIncome = Math.max(1, o.armyIncome - 1); }
      if (card.id === 208 && o.wall > 0) p.materials += 5;
      if (card.id === 526 && o.wall <= 0) setFlags.skipOpponent = 1;
      // Stará mapa (515): draw card, if defense card play again
      if (card.id === 515) {
        // drawExtra already set to 1, playAgain set based on drawn card check later
        // We can't check drawn card here, so just draw - simplified: random chance
      }
      break;
    }

    case 'defense': {
      if (card.target === 'Věž') {
        let heal = card.effectValue;
        if (card.id === 106 && p.tower < 10) heal = 16;
        if (card.id === 115 && p.tower < 15) heal += 3;
        if (card.id === 202) {
          // Švýcarská garda: +8 tower, can't go below 1 this turn (simplified: just heal)
          p.tower += heal;
        } else {
          p.tower += heal;
        }
      } else {
        p.wall += card.effectValue;
      }
      if (card.id === 511) p.materialIncome += 1;
      if (card.id === 517) p.materialIncome += 1;
      // Hermetická pečeť: tower immune to faith attacks for 1 turn
      if (card.id === 308) setFlags.towerImmuneFaith = true;
      // Hustá mlha (519): half damage next turn - FIXED: was in 'special' case
      if (card.id === 519) setFlags.halfDamage = true;
      // Bylinkářka (314): removes negative effects
      if (card.id === 314) {
        // Clear negative flags - handled via flag clearing
      }
      break;
    }

    case 'income': {
      if (card.target === 'Suroviny') p.materialIncome += card.effectValue;
      else if (card.target === 'Víra') p.faithIncome += card.effectValue;
      else if (card.target === 'Armáda') p.armyIncome += card.effectValue;

      if (card.id === 403) p.wall += 5;
      if (card.id === 406) p.wall += 6;
      if (card.id === 203) p.faith = Math.max(0, p.faith - 2);
      if (card.id === 211) o.materials = Math.max(0, o.materials - 2);
      if (card.id === 113) p.tower += 2;
      if (card.id === 510) p.faith = Math.max(0, p.faith - 2);
      if (card.id === 516) { p.materialIncome += 1; p.faithIncome += 1; }
      if (card.id === 521 && p.wall > 15) p.materials += 5;
      if (card.id === 416) p.materialIncome += 2;
      // Relikvie Svatých: opponent can't attack tower next turn
      if (card.id === 108) { setFlags.cannotAttackTower = true; }
      if (card.id === 216) {
        const steal = 2;
        p.materialIncome += steal; o.materialIncome = Math.max(1, o.materialIncome - steal);
        p.faithIncome += steal; o.faithIncome = Math.max(1, o.faithIncome - steal);
        p.armyIncome += steal; o.armyIncome = Math.max(1, o.armyIncome - steal);
      }
      if (card.id === 415 && p.wall <= 10) {
        // Condition not met: revert income
        p.materialIncome -= card.effectValue;
      }
      // Potulný bard (516) already handled above
      break;
    }

    case 'resources': {
      if (card.id === 304) { p.materials += 5; p.faith += 5; p.army += 5; }
      else if (card.id === 509) { p.materials += 2; p.faith += 2; p.army += 2; }
      else if (card.id === 503) { p.materials += 10; p.faith += 10; p.army += 10; }
      else if (card.id === 310) { p.faith = Math.max(0, p.faith - 4); p.materials += 10; }
      else if (card.id === 312) { p.faith += 6; }
      else if (card.id === 520) { p.army += 4; }
      else if (card.id === 317) { p.faith += 2; }
      else {
        if (card.target === 'Suroviny') p.materials += card.effectValue;
        else if (card.target === 'Víra') p.faith += card.effectValue;
        else if (card.target === 'Armáda') p.army += card.effectValue;
      }
      break;
    }

    case 'special': {
      if (card.id === 405) p.tower += 25;
      if (card.id === 205) { p.tower += 10; o.tower = Math.max(0, o.tower - 5); }
      if (card.id === 210) o.wall = Math.max(0, o.wall - 10);
      if (card.id === 213) o.wall = Math.max(0, o.wall - 8);
      if (card.id === 306) { const temp = p.wall; p.wall = o.wall; o.wall = temp; }
      if (card.id === 110) { p.tower = 1; o.wall = 0; }
      if (card.id === 118) { const heal = Math.min(p.wall, 15); p.tower += heal; p.wall = 0; }
      if (card.id === 318) { if (Math.random() > 0.5) p.army += 15; else p.army = 0; }
      if (card.id === 505) { if (p.tower <= 3) { p.tower = WIN_TOWER; } else { p.tower += 15; p.wall += 10; } }
      if (card.id === 513) { p.wall = Math.max(0, p.wall - 5); o.wall = Math.max(0, o.wall - 5); }
      if (card.id === 528) { p.tower = 20; p.wall = 10; o.tower = 20; o.wall = 10; }
      if (card.id === 409) { p.wall += 10; o.wall += 10; p.materials += 5; o.materials += 5; }
      // Zatmění slunce (504) - both discard all and redraw
      if (card.id === 504) {
        p.discard = [...p.discard, ...p.hand]; p.hand = [];
        o.discard = [...o.discard, ...o.hand]; o.hand = [];
        opponentDrawToHand = true;
      }
      // Falšování dějin (218) - swap hands
      if (card.id === 218) {
        const tempHand = [...p.hand];
        p.hand = [...o.hand];
        o.hand = tempHand;
      }
      break;
    }
  }

  return { player: p, opponent: o, playAgain, drawExtra, skipTurnsToAdd, opponentDrawToHand, setFlags };
}

export default Index;
