import { useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { FactionSelect } from '@/components/game/FactionSelect';
import { LeaderSelect } from '@/components/game/LeaderSelect';
import { TutorialDialog } from '@/components/game/TutorialDialog';
import { CardListDialog } from '@/components/game/CardListDialog';
import { FactionWins } from '@/components/game/FactionWins';
import { ChampionBoard } from '@/components/game/ChampionBoard';
import { GameBoard } from '@/components/game/GameBoard';
import { EffectType } from '@/components/game/EffectAnimation';
import { Faction, WIN_TOWER, Card } from '@/game/types';
import { applyIncome, canPlayCard, payCardCost, drawToHandSize, discardCard, checkWinCondition, dealDamage, checkCombo, applyComboBonus, drawCards, createGameState } from '@/game/gameLogic';
import { GameCard } from '@/components/game/GameCard';
import { applyCardEffect } from '@/game/cardEffects';
import { ALL_CARDS } from '@/game/cards';
import { getFactionWinIncrement, shouldRecordFactionWin } from '@/game/winStats';
import { saveMatchLog } from '@/game/matchLog';
import type { GameState, PlayerState } from '@/game/types';
import { useMultiplayer } from '@/hooks/useMultiplayer';
import { playCardSound, playAttackSound, playComboSound, playDefenseSound, playIncomeSound } from '@/game/sounds';
import { supabase } from '@/lib/supabase';
import { getAIDecision, getAIDiscardChoice, getAISpyDiscardChoice, getAIOptionalPayment, shouldAIUseLeaderAbility, resolveAILeaderAbility, AIDifficulty } from '@/game/aiOpponent';
import { Leader, getLeaderById, getLeadersForFaction } from '@/game/leaders';
import { applyTurnStartPassive, applyCardPlayedPassive, applyEndTurnPassive, applyOpponentCardPassive, getLeaderCostDiscount, useLeaderAbility, resolveAbilityInteraction } from '@/game/leaderEffects';
import { useFeatureFlags } from '@/hooks/useFeatureFlags';
import { loadLastPlayerName, saveLastPlayerName } from '@/game/playerName';

export interface PendingAction {
  type: 'discard_from_hand' | 'discard_from_drawn' | 'optional_payment' | 'spy_discard' | 'spy_view' |
    'leader_choose_resource' | 'leader_choose_card' | 'leader_spy_discard_steal' |
    'leader_choose_army_card' | 'leader_choose_from_revealed' | 'leader_auto_play' |
    'leader_choose_from_discard';
  cards: Card[];
  count: number;
  description: string;
  playerKey: 'player1' | 'player2';
  opponentKey: 'player1' | 'player2';
  gameStateSnapshot: GameState;
  playAgain: boolean;
  paymentCost?: number;
  paymentResource?: string;
  extraDamage?: number;
  cardId?: number;
  resources?: string[];
  leaderId?: number;
}

const AI_NAMES = ['Brutus', 'Saladin', 'Hildegarda', 'Avicenna', 'Marco Polo'];

const Index = () => {
  const [playerName, setPlayerName] = useState(() => loadLastPlayerName());
  const [joinCode, setJoinCode] = useState('');
  const [effectAnim, setEffectAnim] = useState<{ type: EffectType; target: 'player' | 'opponent' } | null>(null);
  const [triggeredReaction, setTriggeredReaction] = useState<Card | null>(null);
  const [triggeredReactionOwner, setTriggeredReactionOwner] = useState<'me' | 'opponent'>('opponent');
  const [selectedFaction, setSelectedFaction] = useState<Faction | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [cardListOpen, setCardListOpen] = useState(false);

  // Singleplayer state
  const [singleplayerMode, setSingleplayerMode] = useState(false);
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty | null>(null);
  const [localGameState, setLocalGameState] = useState<GameState | null>(null);
  const [showDifficultySelect, setShowDifficultySelect] = useState(false);
  const [showFactionSelect, setShowFactionSelect] = useState(false);
  const aiTurnRef = useRef(false);
  const aiLastCardsRef = useRef<number[]>([]);
  // Tracks which room codes we've already recorded a faction win for (prevents double-count
  // across re-renders or repeated calls into the same finished game).
  const recordedWinRoomsRef = useRef<Set<string>>(new Set());
  const spGameIdRef = useRef<string | null>(null);

  // Leaders mode state
  const [leadersEnabled, setLeadersEnabled] = useState(false);
  const [showLeaderSelect, setShowLeaderSelect] = useState(false);
  const [selectedLeader, setSelectedLeader] = useState<Leader | null>(null);
  const [pendingLeaderAbility, setPendingLeaderAbility] = useState<any>(null);

  const mp = useMultiplayer();
  const { factionsEnabled, leadersEnabled: leadersFlagEnabled } = useFeatureFlags();

  // Record end-of-game stats exactly once per finished game:
  // - faction_wins for the winning faction (in singleplayer only human wins count)
  // - player_stats (games/wins) for the local human player
  const recordFactionWin = useCallback(async (newState: GameState) => {
    if (!newState.winner) return;
    const roomKey = mp.roomCode || spGameIdRef.current || 'unknown';
    if (recordedWinRoomsRef.current.has(roomKey)) return;
    recordedWinRoomsRef.current.add(roomKey);

    // Player stats: each client records only its own player, so games aren't double counted
    const myNumber: 1 | 2 = singleplayerMode ? 1 : mp.playerNumber;
    const myName = (myNumber === 1 ? newState.player1.name : newState.player2.name)?.trim();
    if (myName) {
      await supabase.rpc('record_player_result', {
        _name: myName,
        _won: newState.winner === myNumber,
      });
    }

    // Match log for balance analysis. In multiplayer only the winner's client writes,
    // otherwise the same match would be stored twice.
    if (singleplayerMode || newState.winner === myNumber) {
      void saveMatchLog({
        state: newState,
        gameKey: roomKey,
        singleplayerMode,
        aiDifficulty,
        roomCode: mp.roomCode,
        factionsEnabled,
      });
    }


    // Faction stats are weighted: multiplayer win = 3 points, win over AI = 1 point.
    // In multiplayer only the winner's client writes, otherwise points would double.
    if (!shouldRecordFactionWin({ singleplayerMode, winner: newState.winner, myPlayerNumber: myNumber })) return;
    const increment = getFactionWinIncrement(singleplayerMode);
    const winnerPlayer = newState.winner === 1 ? newState.player1 : newState.player2;
    const faction = winnerPlayer.faction;
    if (!faction) return;
    const { data, error: selectErr } = await supabase
      .from('faction_wins')
      .select('wins')
      .eq('faction', faction)
      .single();
    if (!selectErr && data) {
      await supabase
        .from('faction_wins')
        .update({ wins: (data as any).wins + increment })
        .eq('faction', faction);
    }
  }, [mp.roomCode, mp.playerNumber, singleplayerMode, aiDifficulty, factionsEnabled]);


  // If admin disables leaders mid-session, force-off
  useEffect(() => {
    if (!leadersFlagEnabled && leadersEnabled) setLeadersEnabled(false);
  }, [leadersFlagEnabled, leadersEnabled]);

  const showEffect = useCallback((type: EffectType, target: 'player' | 'opponent') => {
    setEffectAnim({ type, target });
    setTimeout(() => setEffectAnim(null), 800);
  }, []);

  const showReaction = useCallback((card: Card, owner: 'me' | 'opponent') => {
    setTriggeredReaction(card);
    setTriggeredReactionOwner(owner);
    setTimeout(() => setTriggeredReaction(null), 1500);
  }, []);

  // Get active game state (local for singleplayer, mp for multiplayer)
  const activeGameState = singleplayerMode ? localGameState : mp.gameState;
  const activePlayerNumber: 1 | 2 = singleplayerMode ? 1 : mp.playerNumber;
  const activeStatus = singleplayerMode
    ? (localGameState ? (localGameState.winner ? 'finished' : 'playing') : 'idle')
    : mp.status;

  const updateActiveGameState = useCallback((state: GameState) => {
    // Bump monotonic version on every write — helps detect/reject stale realtime echoes
    const versioned: GameState = { ...state, stateVersion: (state.stateVersion ?? 0) + 1 };

    // Sanity assertions
    if (versioned.currentTurn !== 1 && versioned.currentTurn !== 2) {
      console.error('[MP] Invalid currentTurn in new state, forcing to 1', versioned.currentTurn);
      versioned.currentTurn = 1;
    }
    if (versioned.phase !== 'production' && versioned.phase !== 'action' && versioned.phase !== 'draw') {
      console.warn('[MP] Invalid phase, forcing to action', versioned.phase);
      versioned.phase = 'action';
    }

    if (singleplayerMode) {
      setLocalGameState(versioned);
    } else {
      mp.updateGameState(versioned);
    }
  }, [singleplayerMode, mp]);

  // Inject leader data into multiplayer game state when game starts
  useEffect(() => {
    if (!leadersEnabled || !selectedLeader || singleplayerMode) return;
    if (mp.status !== 'playing' || !mp.gameState) return;
    // Only inject once - check if leader data is already present
    const myKey = mp.playerNumber === 1 ? 'player1' : 'player2';
    if (mp.gameState[myKey].leaderId) return;
    
    const updatedState = {
      ...mp.gameState,
      leadersEnabled: true,
      [myKey]: {
        ...mp.gameState[myKey],
        leaderId: selectedLeader.id,
        leaderAbilityUsed: false,
        leaderPassiveStacks: 0,
        leaderWallAtTurnStart: mp.gameState[myKey].wall,
      },
    };
    updateActiveGameState(updatedState);
  }, [mp.status, mp.gameState?.turnNumber, leadersEnabled, selectedLeader, singleplayerMode]);

  // Auto-start basic game (no factions) in multiplayer when both players are in the room
  useEffect(() => {
    if (factionsEnabled) return;
    if (singleplayerMode) return;
    if (mp.status !== 'faction_select') return;
    if (mp.playerNumber !== 1) return;
    // Host starts the basic game immediately
    mp.startBasicGame();
  }, [mp.status, mp.playerNumber, factionsEnabled, singleplayerMode]);

  const handleCreateRoom = () => {
    if (!playerName.trim()) return;
    saveLastPlayerName(playerName);
    mp.createRoom(playerName);
  };

  const handleJoinRoom = () => {
    if (!playerName.trim() || !joinCode.trim()) return;
    saveLastPlayerName(playerName);
    mp.joinRoom(playerName, joinCode);
  };

  const handleFactionSelect = (faction: Faction) => {
    setSelectedFaction(faction);
    if (leadersEnabled) {
      // Go to leader select after faction (both SP and MP)
      setShowFactionSelect(false);
      setShowLeaderSelect(true);
    } else if (singleplayerMode) {
      // Start singleplayer game without leaders
      const factions: Faction[] = ['romans', 'teutonic', 'papal', 'philosophers'];
      const aiFaction = factions[Math.floor(Math.random() * factions.length)];
      const aiName = AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)];
      const state = createGameState('AI', playerName, faction, aiName, aiFaction);
      const withPhase = { ...state, phase: 'action' as const };
      spGameIdRef.current = `sp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setLocalGameState(withPhase);
      setShowFactionSelect(false);
    } else {
      mp.selectFaction(faction);
    }
  };

  const handleLeaderSelect = (leader: Leader) => {
    setSelectedLeader(leader);
    if (!selectedFaction) return;

    if (singleplayerMode) {
      // Start singleplayer game with leaders
      const factions: Faction[] = ['romans', 'teutonic', 'papal', 'philosophers'];
      const aiFaction = factions[Math.floor(Math.random() * factions.length)];
      const aiName = AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)];
      const state = createGameState('AI', playerName, selectedFaction, aiName, aiFaction);
      // Pick random AI leader from its faction (avoid the exact same leader as the player)
      const allAiLeaders = getLeadersForFaction(aiFaction);
      const aiLeaders = allAiLeaders.filter(l => l.id !== leader.id);
      const pool = aiLeaders.length > 0 ? aiLeaders : allAiLeaders;
      const aiLeader = pool[Math.floor(Math.random() * pool.length)];
      const withLeaders: GameState = {
        ...state,
        phase: 'action' as const,
        leadersEnabled: true,
        player1: {
          ...state.player1,
          leaderId: leader.id,
          leaderAbilityUsed: false,
          leaderPassiveStacks: 0,
          leaderWallAtTurnStart: state.player1.wall,
        },
        player2: {
          ...state.player2,
          leaderId: aiLeader.id,
          leaderAbilityUsed: false,
          leaderPassiveStacks: 0,
          leaderWallAtTurnStart: state.player2.wall,
        },
      };
      spGameIdRef.current = `sp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setLocalGameState(withLeaders);
      setShowLeaderSelect(false);
    } else {
      // Multiplayer: select faction + store leader
      mp.selectFaction(selectedFaction);
      setShowLeaderSelect(false);
    }
  };

  // === Singleplayer handlers ===
  const handleStartSingleplayer = () => {
    if (!playerName.trim()) return;
    saveLastPlayerName(playerName);
    setSingleplayerMode(true);
    setShowDifficultySelect(true);
  };

  const handleSelectDifficulty = (diff: AIDifficulty) => {
    setAiDifficulty(diff);
    setShowDifficultySelect(false);
    if (!factionsEnabled) {
      // Basic mode – start immediately with neutral-only deck
      const aiName = AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)];
      const state = createGameState('AI', playerName, 'romans', aiName, 'romans', false);
      spGameIdRef.current = `sp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setLocalGameState({ ...state, phase: 'action' as const });
    } else {
      setShowFactionSelect(true);
    }
  };

  // Poškození, které respektuje blok Věže (Relikvie Svatých apod.) pro daný cíl
  function dmgRespectBlock(target: PlayerState, amount: number, ignoreWall: boolean, blocked: boolean): PlayerState {
    if (!blocked) return dealDamage(target, amount, ignoreWall);
    const towerBefore = target.tower;
    const r = dealDamage(target, amount, false);
    r.tower = towerBefore;
    return r;
  }

  // Check BEFORE-effect reactions
  function checkPreReactions(
    opponentReactions: Card[],
    playedCard: Card,
    player: PlayerState,
    opponent: PlayerState,
    attackerTowerBlocked: boolean = false
  ): { player: PlayerState; opponent: PlayerState; triggered: Card | null; cancelAttack: boolean; redirectToWall: boolean } {
    let p = { ...player };
    let o = { ...opponent, reactions: [...opponent.reactions] };
    let triggered: Card | null = null;
    let cancelAttack = false;
    let redirectToWall = false;

    for (let i = o.reactions.length - 1; i >= 0; i--) {
      const reaction = o.reactions[i];
      let shouldTrigger = false;

      switch (reaction.id) {
        case 601:
          // Triggers on ANY attack that could damage the tower (direct or overflow)
          shouldTrigger = playedCard.effectType === 'attack';
          if (shouldTrigger) {
            o.wall += 10;
            // Force attack to go through wall (not bypass it) — local flag only, never mutate the card
            redirectToWall = true;
          }
          break;
        case 602:
          shouldTrigger = playedCard.effectType === 'attack' && playedCard.resourceType === 'army';
          if (shouldTrigger) { cancelAttack = true; p = dmgRespectBlock(p, 3, false, attackerTowerBlocked); }
          break;
        case 603:
          shouldTrigger = playedCard.resourceType === 'faith' && playedCard.effectType === 'attack';
          if (shouldTrigger) { cancelAttack = true; p = dmgRespectBlock(p, playedCard.effectValue, false, attackerTowerBlocked); }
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

    return { player: p, opponent: o, triggered, cancelAttack, redirectToWall };
  }


  // Check AFTER-effect reactions
  function checkPostReactions(
    playedCard: Card,
    player: PlayerState,
    opponent: PlayerState,
    attackerTowerBlocked: boolean = false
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
          if (shouldTrigger) p = dmgRespectBlock(p, 8, false, attackerTowerBlocked);
          break;
        case 607:
          shouldTrigger = playedCard.effectType === 'income';
          if (shouldTrigger) p = dmgRespectBlock(p, 5, true, attackerTowerBlocked);
          break;
        case 608:
          shouldTrigger = playedCard.effectType === 'attack';
          if (shouldTrigger) { o.army += 5; o.materials += 5; }
          break;
        case 609:
          shouldTrigger = playedCard.effectType === 'special';
          if (shouldTrigger) { p = dmgRespectBlock(p, 7, false, attackerTowerBlocked); o = dealDamage(o, 7, false); }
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
    const gs = activeGameState;
    if (!gs || gs.winner) return;
    if (gs.currentTurn !== activePlayerNumber) return;
    
    const currentPlayer = activePlayerNumber === 1 ? 'player1' : 'player2';
    let player = { ...gs[currentPlayer], hand: [...gs[currentPlayer].hand], reactions: [...gs[currentPlayer].reactions] };
    const card = player.hand[cardIndex];
    if (!card.isReaction) return;
    if (!canPlayCard(player, card)) return;

    player = payCardCost(player, card);
    const [removed] = player.hand.splice(cardIndex, 1);
    player.reactions.push(removed);
    player = drawToHandSize(player);

    const nextTurn = activePlayerNumber === 1 ? 2 : 1;
    const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
    let newState: GameState = { ...gs, [currentPlayer]: player, lastPlayedCard: null };
    const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
    newState = { ...newState, [nextPlayerKey]: nextPlayer, currentTurn: nextTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + 1 };

    updateActiveGameState(newState);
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

    if (setFlags.towerMinimum1 && player.tower < 1) player.tower = 1;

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

    // Apply leader end-of-turn passive (konec_tahu)
    if (newState.leadersEnabled && player.leaderId) {
      const ls = { leaderId: player.leaderId, abilityUsed: player.leaderAbilityUsed || false, passiveStacks: player.leaderPassiveStacks || 0, wallAtTurnStart: player.leaderWallAtTurnStart || 0 };
      const endResult = applyEndTurnPassive(player, ls, player.leaderWallAtTurnStart || player.wall);
      player = endResult.player;
      player.leaderPassiveStacks = endResult.leaderState.passiveStacks;
      newState = { ...newState, [playerKey]: player };
    }

    if (opponent.tower <= 0 || player.tower <= 0) {
      showEffect('destroy', opponent.tower <= 0 ? 'opponent' : 'player');
    }

    newState = checkWinCondition(newState);

    if (!newState.winner && playAgain) {
      // Play again: keep same player's turn but increment turnNumber so AI useEffect re-triggers
      newState = { ...newState, turnNumber: newState.turnNumber + 1 };
    } else if (!newState.winner && !playAgain) {
      const pNum = playerKey === 'player1' ? 1 : 2;
      let candidateTurn = pNum === 1 ? 2 : 1;
      let turnIncrements = 1;

      // Loop to handle mutual skip turns (e.g. both players played Smlouva s Ďáblem)
      let resolved = false;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const candidateKey = candidateTurn === 1 ? 'player1' : 'player2';
        const candidateSkips = (newSkipTurns as any)[candidateKey] || 0;

        if (candidateSkips > 0) {
          // This player's turn is skipped — they still get income
          (newSkipTurns as any)[candidateKey] = candidateSkips - 1;
          const skippedPlayer = applyIncome({ ...newState[candidateKey] });
          newState = { ...newState, [candidateKey]: skippedPlayer, skipTurns: { ...newSkipTurns } };
          turnIncrements++;
          // Try the other player
          candidateTurn = candidateTurn === 1 ? 2 : 1;

          // Safety: too many iterations — force-advance to candidate, clear all skips
          if (turnIncrements > 5) {
            console.warn('[MP] skip-turn loop exceeded safety limit, force-advancing to', candidateTurn);
            (newSkipTurns as any).player1 = 0;
            (newSkipTurns as any).player2 = 0;
            const fallbackKey = candidateKey;
            const forced = applyIncome({ ...newState[fallbackKey] });
            newState = {
              ...newState,
              [fallbackKey]: forced,
              skipTurns: { ...newSkipTurns },
              currentTurn: candidateTurn as 1 | 2,
              phase: 'action',
              turnNumber: newState.turnNumber + turnIncrements,
            };
            resolved = true;
            break;
          }
        } else {
          // This player can play — apply income and leader passives
          let nextPlayer = applyIncome({ ...newState[candidateKey] });
          const otherKey = candidateTurn === 1 ? 'player2' : 'player1';
          if (newState.leadersEnabled && nextPlayer.leaderId) {
            const nls = { leaderId: nextPlayer.leaderId, abilityUsed: nextPlayer.leaderAbilityUsed || false, passiveStacks: nextPlayer.leaderPassiveStacks || 0, wallAtTurnStart: nextPlayer.wall };
            const startResult = applyTurnStartPassive(nextPlayer, newState[otherKey], nls);
            nextPlayer = startResult.player;
            nextPlayer.leaderPassiveStacks = startResult.leaderState.passiveStacks;
            nextPlayer.leaderWallAtTurnStart = nextPlayer.wall;
            newState = { ...newState, revealedTopCard: startResult.revealTopCard || null };
          }
          newState = { ...newState, [candidateKey]: nextPlayer, currentTurn: candidateTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + turnIncrements };
          resolved = true;
          break;
        }
      }

      if (!resolved) {
        console.error('[MP] finalizeTurn exited loop without resolving turn — forcing fallback');
      }

      // Re-check after income was applied — resource dominance (150) can be reached by income
      newState = checkWinCondition(newState);
    }

    // Record faction win + player stats if game just ended (once per game)
    void recordFactionWin(newState);


    updateActiveGameState(newState);
  }

  // Process a card play for a given player (used by both human and AI)
  function processCardPlay(
    gs: GameState,
    playerKey: 'player1' | 'player2',
    opponentKey: 'player1' | 'player2',
    cardIndex: number,
    isAI: boolean = false
  ): boolean {
    let player = { ...gs[playerKey] };
    let opponent = { ...gs[opponentKey] };
    const card = player.hand[cardIndex];

    // Save pre-cost army for condition checks (e.g., Válečný slon, Katapulta)
    const preCostArmy = player.army;

    player = payCardCost(player, card);
    player = { ...player, hand: [...player.hand] };
    player.hand.splice(cardIndex, 1);
    player.discard = [...player.discard, card];

    let animType: EffectType = null;
    let animTarget: 'player' | 'opponent' = isAI ? 'player' : 'opponent';
    if (card.effectType === 'attack') { animType = 'attack'; animTarget = isAI ? 'player' : 'opponent'; }
    else if (card.effectType === 'defense') { animType = 'defense'; animTarget = isAI ? 'opponent' : 'player'; }
    else if (card.specialRule.toLowerCase().includes('ukrad')) { animType = 'steal'; animTarget = isAI ? 'player' : 'opponent'; }
    else if (card.effectType === 'income') { animType = 'income'; animTarget = isAI ? 'opponent' : 'player'; }
    if (animType) showEffect(animType, animTarget);

    playCardSound();
    if (card.effectType === 'attack') playAttackSound();
    else if (card.effectType === 'defense') playDefenseSound();
    else if (card.effectType === 'income') playIncomeSound();

    // Check pre-reactions
    let cancelAttack = false;
    // Obránce (majitel pasti) taky nesmí útočit na Věž, pokud je útočník chráněn
    const attackerTowerBlocked = !!(gs.cannotAttackTower as any)?.[opponentKey];
    const preReaction = checkPreReactions(opponent.reactions, card, player, opponent, attackerTowerBlocked);
    player = preReaction.player;
    opponent = preReaction.opponent;
    cancelAttack = preReaction.cancelAttack;
    const trapLog: NonNullable<GameState['playLog']> = [];
    const myKey = (singleplayerMode ? 1 : mp.playerNumber) === 1 ? 'player1' : 'player2';
    // A trap always belongs to the defender (the player who did NOT play the card)
    const trapOwnerView: 'me' | 'opponent' = opponentKey === myKey ? 'me' : 'opponent';
    if (preReaction.triggered) {
      showReaction(preReaction.triggered, trapOwnerView);
      trapLog.push({ turn: gs.turnNumber, playerName: opponent.name, cardName: `🪤 ${preReaction.triggered.name}`, cardId: preReaction.triggered.id });
    }

    const activeFlags = {
      halfDamage: !!(gs.halfDamageNextTurn as any)?.[playerKey],
      cannotAttackTower: !!(gs.cannotAttackTower as any)?.[playerKey],
      towerImmuneFaith: !!(gs.towerImmuneFaith as any)?.[opponentKey],
      preCostArmy,
      redirectToWall: preReaction.redirectToWall,
    };

    const result = applyCardEffect(card, player, opponent, cancelAttack, activeFlags);
    player = result.player;
    opponent = result.opponent;
    let playAgain = result.playAgain;
    let drawExtra = result.drawExtra;
    const skipTurnsToAdd = result.skipTurnsToAdd;

    // Apply leader passive: karta_zahrana (for the player who played the card)
    if (gs.leadersEnabled && player.leaderId) {
      const ls = { leaderId: player.leaderId, abilityUsed: player.leaderAbilityUsed || false, passiveStacks: player.leaderPassiveStacks || 0, wallAtTurnStart: player.leaderWallAtTurnStart || 0 };
      const passiveResult = applyCardPlayedPassive(player, opponent, ls, card);
      player = passiveResult.player;
      opponent = passiveResult.opponent;
      player.leaderPassiveStacks = passiveResult.leaderState.passiveStacks;
      // Apply bonus damage from leader
      if (passiveResult.bonusDamage > 0 && !cancelAttack) {
        // Respektuj blok Věže (Relikvie Svatých / Zvedací most)
        if (activeFlags.cannotAttackTower || activeFlags.redirectToWall) {
          const towerBefore = opponent.tower;
          opponent = dealDamage(opponent, passiveResult.bonusDamage, false);
          opponent.tower = towerBefore;
        } else {
          opponent = dealDamage(opponent, passiveResult.bonusDamage, false);
        }
      }
      if (passiveResult.extraDraw > 0) {
        drawExtra += passiveResult.extraDraw;
      }
    }

    // Apply leader passive: souperova_karta_zahrana (for the opponent)
    if (gs.leadersEnabled && opponent.leaderId) {
      const ols = { leaderId: opponent.leaderId, abilityUsed: opponent.leaderAbilityUsed || false, passiveStacks: opponent.leaderPassiveStacks || 0, wallAtTurnStart: opponent.leaderWallAtTurnStart || 0 };
      const oppPassive = applyOpponentCardPassive(opponent, ols, card);
      opponent = oppPassive.player;
      opponent.leaderPassiveStacks = oppPassive.leaderState.passiveStacks;
    }

    const postReaction = checkPostReactions(card, player, opponent, attackerTowerBlocked);
    player = postReaction.player;
    opponent = postReaction.opponent;
    if (postReaction.triggered) {
      showReaction(postReaction.triggered, trapOwnerView);
      trapLog.push({ turn: gs.turnNumber, playerName: opponent.name, cardName: `🪤 ${postReaction.triggered.name}`, cardId: postReaction.triggered.id });
    }
    if (trapLog.length > 0) {
      gs = { ...gs, playLog: [...(gs.playLog || []), ...trapLog] };
    }

    if (result.opponentDrawToHand) {
      opponent = drawToHandSize(opponent);
    }

    const combo = checkCombo(player, card);
    player = combo.player;
    if (combo.comboActivated && player.lastFactionPlayed) {
      showEffect('combo', isAI ? 'opponent' : 'player');
      playComboSound();
      const comboResult = applyComboBonus(player, opponent, player.lastFactionPlayed);
      player = comboResult.player;
      opponent = comboResult.opponent;
      if (player.lastFactionPlayed === 'philosophers') {
        player = drawCards(player, 1);
        playAgain = true;
      }
    }

    // Card 504 (Zatmění slunce): draw exactly 5, don't refill to hand size
    if (card.id === 504) {
      player = drawCards(player, 5);
    } else {
      player = drawToHandSize(player);
      if (drawExtra > 0) {
        player = drawCards(player, drawExtra);
      }
    }

    // Handle cards that need discard choices
    if (!isAI && (card.id === 207 || card.id === 315)) {
      const snapshot: GameState = { ...gs, [playerKey]: player, [opponentKey]: opponent, lastPlayedCard: card };
      setPendingAction({
        type: 'discard_from_hand', cards: player.hand, count: 1,
        description: card.id === 207 ? 'Vatikánské archivy: Zahoď jednu kartu z ruky' : 'Studium svitků: Zahoď jednu kartu z ruky',
        playerKey, opponentKey, gameStateSnapshot: snapshot, playAgain,
      });
      return true;
    }

    if (!isAI && (card.id === 520 || card.id === 552)) {
      const snapshot: GameState = { ...gs, [playerKey]: player, [opponentKey]: opponent, lastPlayedCard: card };
      setPendingAction({
        type: 'discard_from_hand', cards: player.hand, count: 1,
        description: card.id === 520 ? 'Dezertér: Zahoď jednu kartu z ruky' : 'Holubí pošta: Zahoď jednu kartu z ruky',
        playerKey, opponentKey, gameStateSnapshot: snapshot, playAgain,
      });
      return true;
    }

    if (!isAI && card.id === 525) {
      const snapshot: GameState = { ...gs, [playerKey]: player, [opponentKey]: opponent, lastPlayedCard: card };
      setPendingAction({
        type: 'spy_discard', cards: opponent.hand, count: 1,
        description: 'Zvěd: Vyber jednu soupeřovu kartu k zahození',
        playerKey, opponentKey, gameStateSnapshot: snapshot, playAgain,
      });
      return true;
    }

    if (!isAI && card.id === 508) {
      const snapshot: GameState = { ...gs, [playerKey]: player, [opponentKey]: opponent, lastPlayedCard: card };
      setPendingAction({
        type: 'optional_payment', cards: [], count: 0,
        description: 'Žoldnéři: Zaplať 2 Suroviny navíc pro +4 poškození?',
        playerKey, opponentKey, gameStateSnapshot: snapshot, playAgain,
        paymentCost: 2, paymentResource: 'materials', extraDamage: 4, cardId: 508,
      });
      return true;
    }

    // Spy cards: show opponent's hand before continuing
    if (!isAI && (card.id === 542 || card.id === 220)) {
      const snapshot: GameState = { ...gs, [playerKey]: player, [opponentKey]: opponent, lastPlayedCard: card };
      setPendingAction({
        type: 'spy_view', cards: [...opponent.hand], count: 0,
        description: card.id === 542 ? 'Špión: Soupeřova ruka' : 'Papežský agent: Soupeřova ruka',
        playerKey, opponentKey, gameStateSnapshot: snapshot, playAgain,
      });
      return true;
    }

    // AI handles special cards immediately
    if (isAI) {
      if (card.id === 207 || card.id === 315) {
        const discardIdx = getAIDiscardChoice(player.hand, player, opponent, aiDifficulty || 'medium');
        const [removed] = player.hand.splice(discardIdx, 1);
        if (removed) player.discard = [...player.discard, removed];
      }
      if (card.id === 520 || card.id === 552) {
        const discardIdx = getAIDiscardChoice(player.hand, player, opponent, aiDifficulty || 'medium');
        const [removed] = player.hand.splice(discardIdx, 1);
        if (removed) player.discard = [...player.discard, removed];
      }
      if (card.id === 525) {
        const discardIdx = getAISpyDiscardChoice(opponent.hand, player, opponent, aiDifficulty || 'medium');
        const [removed] = opponent.hand.splice(discardIdx, 1);
        if (removed) opponent.discard = [...opponent.discard, removed];
      }
      if (card.id === 508) {
        if (getAIOptionalPayment(player, opponent, 2)) {
          player.materials -= 2;
          opponent = dealDamage(opponent, 4, false);
        }
      }
    }

    finalizeTurn(gs, playerKey, opponentKey, player, opponent, card, playAgain, skipTurnsToAdd, result.setFlags);
    return false;
  }

  const handlePlayCard = (cardIndex: number) => {
    const gs = activeGameState;
    if (!gs || gs.winner) return;
    if (gs.currentTurn !== activePlayerNumber) return;

    const currentPlayer = activePlayerNumber === 1 ? 'player1' : 'player2';
    const opponentKey = activePlayerNumber === 1 ? 'player2' : 'player1';
    const card = gs[currentPlayer].hand[cardIndex];
    if (!card) return;

    processCardPlay(gs, currentPlayer, opponentKey, cardIndex, false);
  };

  // Handle pending action resolution
  const handlePendingDiscard = (selectedIndices: number[]) => {
    if (!pendingAction) return;
    const { playerKey, opponentKey, gameStateSnapshot, playAgain } = pendingAction;
    let player = { ...gameStateSnapshot[playerKey], hand: [...gameStateSnapshot[playerKey].hand], discard: [...gameStateSnapshot[playerKey].discard] };
    let opponent = { ...gameStateSnapshot[opponentKey], hand: [...gameStateSnapshot[opponentKey].hand], discard: [...gameStateSnapshot[opponentKey].discard] };
    const card = gameStateSnapshot.lastPlayedCard!;

    if (pendingAction.type === 'spy_discard') {
      const sortedIndices = [...selectedIndices].sort((a, b) => b - a);
      for (const idx of sortedIndices) {
        const [removed] = opponent.hand.splice(idx, 1);
        if (removed) opponent.discard.push(removed);
      }
    } else {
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

  const handleSpyViewDismiss = () => {
    if (!pendingAction || pendingAction.type !== 'spy_view') return;
    const { playerKey, opponentKey, gameStateSnapshot, playAgain } = pendingAction;
    const player = { ...gameStateSnapshot[playerKey] };
    const opponent = { ...gameStateSnapshot[opponentKey] };
    const card = gameStateSnapshot.lastPlayedCard!;
    setPendingAction(null);
    finalizeTurn(gameStateSnapshot, playerKey, opponentKey, player, opponent, card, playAgain, 0, { cannotAttackTower: false, halfDamage: false, towerImmuneFaith: false, skipOpponent: 0 });
  };

  const handleDiscardCard = (cardIndex: number) => {
    const gs = activeGameState;
    if (!gs || gs.winner) return;
    if (gs.currentTurn !== activePlayerNumber) return;

    const currentPlayer = activePlayerNumber === 1 ? 'player1' : 'player2';
    let player = discardCard({ ...gs[currentPlayer] }, cardIndex);
    player = drawToHandSize(player);

    const nextTurn = activePlayerNumber === 1 ? 2 : 1;
    const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
    // Odhozením hráč spotřebuje svůj tah → jednorázové debuffy na něj vyprší
    const clearedCannotAttack = { ...(gs.cannotAttackTower || { player1: false, player2: false }), [currentPlayer]: false };
    const clearedHalfDamage = { ...(gs.halfDamageNextTurn || { player1: false, player2: false }), [currentPlayer]: false };
    let newState: GameState = { ...gs, [currentPlayer]: player, lastPlayedCard: null, cannotAttackTower: clearedCannotAttack as any, halfDamageNextTurn: clearedHalfDamage as any };
    const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
    newState = { ...newState, [nextPlayerKey]: nextPlayer, currentTurn: nextTurn as 1 | 2, phase: 'action', turnNumber: newState.turnNumber + 1 };

    updateActiveGameState(newState);
  };

  // === AI Turn Logic ===
  useEffect(() => {
    if (!singleplayerMode || !localGameState || localGameState.winner) return;
    if (localGameState.currentTurn !== 2) return; // AI is player 2
    if (aiTurnRef.current) return;

    aiTurnRef.current = true;
    const delay = 800 + Math.random() * 600; // 0.8-1.4s delay for realism

    const timer = setTimeout(() => {
      const gs = localGameState;
      if (!gs || gs.winner || gs.currentTurn !== 2) {
        aiTurnRef.current = false;
        return;
      }

      let ai = { ...gs.player2 };
      let human = { ...gs.player1 };
      let currentGs = gs;

      // AI considers using leader ability before playing a card
      if (gs.leadersEnabled && shouldAIUseLeaderAbility(ai, human, aiDifficulty || 'medium')) {
        const abilityResult = resolveAILeaderAbility(ai, human, aiDifficulty || 'medium');
        ai = abilityResult.player;
        human = abilityResult.opponent;
        currentGs = { ...gs, player2: ai, player1: human };

        // If auto-play card (Caesar/Roger Bacon), play it via processCardPlay
        if (abilityResult.autoPlayCard) {
          const autoIdx = ai.hand.findIndex(c => c.id === abilityResult.autoPlayCard!.id);
          if (autoIdx >= 0) {
            const autoResult = applyCardEffect(abilityResult.autoPlayCard, ai, human, false, {
              halfDamage: !!(gs.halfDamageNextTurn as any)?.player2,
              cannotAttackTower: !!(gs.cannotAttackTower as any)?.player2,
              towerImmuneFaith: !!(gs.towerImmuneFaith as any)?.player1,
            });
            const autoState: GameState = {
              ...currentGs,
              player2: { ...autoResult.player, leaderAbilityUsed: true },
              player1: autoResult.opponent,
              lastPlayedCard: abilityResult.autoPlayCard,
            };
            aiTurnRef.current = false;
            const autoChecked = checkWinCondition(autoState);
            updateActiveGameState(autoChecked);
            void recordFactionWin(autoChecked);
            return;
          }
        }
      }

      const decision = getAIDecision(ai, human, aiDifficulty || 'medium', aiLastCardsRef.current);

      if (decision.action === 'play') {
        const card = ai.hand[decision.cardIndex];
        if (card) {
          // Track AI's played cards for hard difficulty
          aiLastCardsRef.current = [...aiLastCardsRef.current.slice(-2), card.id];

          // Check if it's a reaction card - set as trap instead
          if (card.isReaction) {
            // Set trap
            let player = { ...ai, hand: [...ai.hand], reactions: [...ai.reactions] };
            if (!canPlayCard(player, card)) {
              // Can't play, discard instead
              let p2 = discardCard({ ...ai }, decision.cardIndex);
              p2 = drawToHandSize(p2);
              const nextPlayer = applyIncome({ ...currentGs.player1 });
              const newState: GameState = { ...currentGs, player2: p2, player1: nextPlayer, lastPlayedCard: null, currentTurn: 1, phase: 'action', turnNumber: currentGs.turnNumber + 1 };
              aiTurnRef.current = false;
              updateActiveGameState(newState);
              return;
            }
            player = payCardCost(player, card);
            const [removed] = player.hand.splice(decision.cardIndex, 1);
            player.reactions.push(removed);
            player = drawToHandSize(player);
            const nextPlayer = applyIncome({ ...currentGs.player1 });
            const newState: GameState = { ...currentGs, player2: player, player1: nextPlayer, lastPlayedCard: null, currentTurn: 1, phase: 'action', turnNumber: currentGs.turnNumber + 1 };
            aiTurnRef.current = false;
            updateActiveGameState(newState);
            return;
          }

          processCardPlay(currentGs, 'player2', 'player1', decision.cardIndex, true);
        }
      } else {
        // Discard
        let player = discardCard({ ...ai }, decision.cardIndex);
        player = drawToHandSize(player);
        const nextPlayer = applyIncome({ ...currentGs.player1 });
        const newState: GameState = { ...currentGs, player2: player, player1: nextPlayer, lastPlayedCard: null, currentTurn: 1, phase: 'action', turnNumber: currentGs.turnNumber + 1 };
        updateActiveGameState(newState);
      }

      aiTurnRef.current = false;
    }, delay);

    return () => {
      clearTimeout(timer);
      aiTurnRef.current = false;
    };
  }, [localGameState?.currentTurn, localGameState?.turnNumber, singleplayerMode]);

  const handlePlayAgain = () => {
    if (singleplayerMode) {
      setLocalGameState(null);
      setSingleplayerMode(false);
      setAiDifficulty(null);
      setShowDifficultySelect(false);
      setShowFactionSelect(false);
      setSelectedFaction(null);
      setSelectedLeader(null);
      setShowLeaderSelect(false);
      setLeadersEnabled(false);
      aiLastCardsRef.current = [];
    } else {
      window.location.reload();
    }
  };

  // === RESULT SCREEN ===
  if ((activeStatus === 'playing' || activeStatus === 'finished') && activeGameState?.winner) {
    const winner = activeGameState.winner === 1 ? activeGameState.player1 : activeGameState.player2;
    const isWinner = activeGameState.winner === activePlayerNumber;
    const winCard = activeGameState.lastPlayedCard;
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
            {activeGameState.winCondition === 'destruction' ? '⚔️ Zničení věže' :
             activeGameState.winCondition === 'construction' ? '🏰 Stavba dokončena' :
             activeGameState.winCondition === 'dominance' ? '👑 Dominance' : '🏆 Vítězství'}
          </p>
          <p className="font-heading text-lg sm:text-xl text-foreground mb-2">
            Vítěz: {winner.name}
          </p>
          <p className="text-muted-foreground mb-4">
            {activeGameState.winCondition === 'destruction'
              ? 'Soupeřova věž byla zničena!'
              : activeGameState.winCondition === 'construction'
              ? 'Věž dosáhla výšky 50!'
              : 'Celkové zdroje dosáhly 150!'}
          </p>
          {singleplayerMode && aiDifficulty && (
            <p className="text-xs text-muted-foreground mb-2">
              Obtížnost: {aiDifficulty === 'easy' ? '🟢 Lehká' : aiDifficulty === 'medium' ? '🟡 Střední' : '🔴 Těžká'}
            </p>
          )}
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

  // === LEADER ABILITY HANDLER ===
  const handleUseLeaderAbility = () => {
    const gs = activeGameState;
    if (!gs || gs.winner || !gs.leadersEnabled) return;
    if (gs.currentTurn !== activePlayerNumber) return;

    const playerKey = activePlayerNumber === 1 ? 'player1' : 'player2';
    const opponentKey = activePlayerNumber === 1 ? 'player2' : 'player1';
    const player = gs[playerKey];
    if (!player.leaderId || player.leaderAbilityUsed) return;

    const ls = { leaderId: player.leaderId, abilityUsed: player.leaderAbilityUsed || false, passiveStacks: player.leaderPassiveStacks || 0, wallAtTurnStart: player.leaderWallAtTurnStart || 0 };
    const result = useLeaderAbility({ ...player }, { ...gs[opponentKey] }, ls);

    // Create snapshot with ability marked as used
    const snapshot: GameState = {
      ...gs,
      [playerKey]: { ...result.player, leaderAbilityUsed: result.leaderState.abilityUsed, leaderPassiveStacks: result.leaderState.passiveStacks },
      [opponentKey]: result.opponent,
    };

    if (result.needsInteraction) {
      const interaction = result.needsInteraction;
      let pendingType: PendingAction['type'];

      switch (interaction.type) {
        case 'choose_resource':
          pendingType = 'leader_choose_resource';
          break;
        case 'choose_army_card_discount':
          pendingType = 'leader_choose_army_card';
          break;
        case 'spy_choose_discard_and_steal':
          pendingType = 'leader_spy_discard_steal';
          break;
        case 'choose_card_from_hand':
          pendingType = 'leader_choose_card';
          break;
        case 'choose_card_from_discard':
          pendingType = 'leader_choose_from_discard';
          break;
        case 'choose_card_from_revealed':
          // Check if it's Roger Bacon (auto-play) or Leonardo (pick)
          if (player.leaderId === 11) {
            pendingType = 'leader_auto_play';
          } else {
            pendingType = 'leader_choose_from_revealed';
          }
          break;
        default:
          pendingType = 'leader_choose_card';
      }

      setPendingAction({
        type: pendingType,
        cards: interaction.cards || [],
        count: 1,
        description: interaction.description,
        playerKey,
        opponentKey,
        gameStateSnapshot: snapshot,
        playAgain: false,
        resources: interaction.resources,
        leaderId: player.leaderId,
      });
      return;
    }

    // No interaction needed, apply directly
    updateActiveGameState(snapshot);
  };

  // === LEADER ABILITY RESOLUTION HANDLERS ===
  const handleLeaderResourceChoice = (resource: string) => {
    if (!pendingAction || !pendingAction.leaderId) return;
    const { playerKey, opponentKey, gameStateSnapshot, leaderId } = pendingAction;
    const ls = { leaderId, abilityUsed: true, passiveStacks: gameStateSnapshot[playerKey].leaderPassiveStacks || 0, wallAtTurnStart: 0 };
    const result = resolveAbilityInteraction(leaderId, gameStateSnapshot[playerKey], gameStateSnapshot[opponentKey], ls, { resource });
    
    const newState: GameState = {
      ...gameStateSnapshot,
      [playerKey]: { ...result.player, leaderAbilityUsed: true, leaderPassiveStacks: result.leaderState.passiveStacks },
      [opponentKey]: result.opponent,
    };
    setPendingAction(null);
    updateActiveGameState(newState);
  };

  const handleLeaderCardChoice = (cardIndex: number) => {
    if (!pendingAction || !pendingAction.leaderId) return;
    const { playerKey, opponentKey, gameStateSnapshot, leaderId } = pendingAction;
    const ls = { leaderId, abilityUsed: true, passiveStacks: gameStateSnapshot[playerKey].leaderPassiveStacks || 0, wallAtTurnStart: 0 };
    const result = resolveAbilityInteraction(leaderId, gameStateSnapshot[playerKey], gameStateSnapshot[opponentKey], ls, { cardIndex });
    
    const newState: GameState = {
      ...gameStateSnapshot,
      [playerKey]: { ...result.player, leaderAbilityUsed: true, leaderPassiveStacks: result.leaderState.passiveStacks },
      [opponentKey]: result.opponent,
    };

    // Handle auto-play cards (Caesar, Roger Bacon)
    if (result.autoPlayCard) {
      // Find the card in hand and play it
      const handIdx = result.player.hand.findIndex(c => c.id === result.autoPlayCard!.id);
      if (handIdx >= 0) {
        setPendingAction(null);
        // Apply the card effect with cost already paid
        const cardResult = applyCardEffect(result.autoPlayCard, result.player, result.opponent, false, {});
        const finalState: GameState = {
          ...newState,
          [playerKey]: { ...cardResult.player, leaderAbilityUsed: true },
          [opponentKey]: cardResult.opponent,
          lastPlayedCard: result.autoPlayCard,
        };
        const finalChecked = checkWinCondition(finalState);
        updateActiveGameState(finalChecked);
        void recordFactionWin(finalChecked);
        return;
      }
    }

    setPendingAction(null);
    updateActiveGameState(newState);
  };

  const handleLeaderSpyChoice = (discardIdx: number, stealIdx: number) => {
    if (!pendingAction || !pendingAction.leaderId) return;
    const { playerKey, opponentKey, gameStateSnapshot, leaderId } = pendingAction;
    const ls = { leaderId, abilityUsed: true, passiveStacks: gameStateSnapshot[playerKey].leaderPassiveStacks || 0, wallAtTurnStart: 0 };
    const result = resolveAbilityInteraction(leaderId, gameStateSnapshot[playerKey], gameStateSnapshot[opponentKey], ls, { cardIndex: discardIdx, secondCardIndex: stealIdx });
    
    const newState: GameState = {
      ...gameStateSnapshot,
      [playerKey]: { ...result.player, leaderAbilityUsed: true, leaderPassiveStacks: result.leaderState.passiveStacks },
      [opponentKey]: result.opponent,
    };
    setPendingAction(null);
    updateActiveGameState(newState);
  };

  const handleLeaderAutoPlay = () => {
    if (!pendingAction || !pendingAction.leaderId) return;
    // Roger Bacon - auto-play the revealed card
    handleLeaderCardChoice(0);
  };

  // === GAME SCREEN ===
  if (activeStatus === 'playing' && activeGameState) {
    return (
      <GameBoard
        gameState={activeGameState}
        playerNumber={activePlayerNumber}
        onPlayCard={handlePlayCard}
        onDiscardCard={handleDiscardCard}
        onSetTrap={handleSetTrap}
        effectAnim={effectAnim}
        triggeredReaction={triggeredReaction}
        triggeredReactionOwner={triggeredReactionOwner}
        pendingAction={pendingAction}
        onPendingDiscard={handlePendingDiscard}
        onOptionalPayment={handleOptionalPayment}
        onSpyViewDismiss={handleSpyViewDismiss}
        onUseLeaderAbility={activeGameState.leadersEnabled ? handleUseLeaderAbility : undefined}
        onLeaderResourceChoice={handleLeaderResourceChoice}
        onLeaderCardChoice={handleLeaderCardChoice}
        onLeaderSpyChoice={handleLeaderSpyChoice}
        onLeaderAutoPlay={handleLeaderAutoPlay}
      />
    );
  }

  // === LEADER SELECT (singleplayer or multiplayer with leaders enabled) ===
  if (showLeaderSelect && selectedFaction) {
    return (
      <div className="min-h-screen stone-texture flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h2 className="font-medieval text-3xl text-primary text-glow mb-2">
            Vyber si vůdce
          </h2>
          {singleplayerMode ? (
            <p className="text-muted-foreground">
              Obtížnost: {aiDifficulty === 'easy' ? '🟢 Lehká' : aiDifficulty === 'medium' ? '🟡 Střední' : '🔴 Těžká'}
            </p>
          ) : (
            <p className="text-muted-foreground">
              Místnost: <span className="font-heading text-foreground">{mp.roomCode}</span>
            </p>
          )}
        </motion.div>
        <LeaderSelect faction={selectedFaction} onSelect={handleLeaderSelect} selectedLeaderId={selectedLeader?.id} />
      </div>
    );
  }

  // === BASIC MODE: waiting for host to start game (guest only) ===
  if (!factionsEnabled && !singleplayerMode && mp.status === 'faction_select') {
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card-gothic rounded p-8 max-w-md w-full text-center">
          <h2 className="font-medieval text-3xl text-primary text-glow mb-4">Hra začíná...</h2>
          <motion.div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />
        </motion.div>
      </div>
    );
  }

  // === FACTION SELECT (singleplayer or multiplayer) ===
  if (factionsEnabled && (showFactionSelect || mp.status === 'faction_select')) {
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
          {singleplayerMode ? (
            <p className="text-muted-foreground">
              Obtížnost: {aiDifficulty === 'easy' ? '🟢 Lehká' : aiDifficulty === 'medium' ? '🟡 Střední' : '🔴 Těžká'}
            </p>
          ) : (
            <p className="text-muted-foreground">
              Místnost: <span className="font-heading text-foreground">{mp.roomCode}</span>
              {mp.opponentName && <> • Soupeř: <span className="font-heading text-foreground">{mp.opponentName}</span></>}
            </p>
          )}
          {leadersEnabled && !singleplayerMode && (
            <p className="text-sm text-accent-foreground mt-1">👑 Hra s vůdci</p>
          )}
          {!singleplayerMode && mp.opponentFaction && (
            <p className="text-sm text-muted-foreground mt-1">
              Soupeř vybral frakci ✓
            </p>
          )}
        </motion.div>
        <FactionSelect onSelect={handleFactionSelect} selectedFaction={selectedFaction} />
      </div>
    );
  }

  // === DIFFICULTY SELECT (singleplayer) ===
  if (showDifficultySelect) {
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card-gothic rounded p-8 max-w-md w-full text-center"
        >
          <h2 className="font-medieval text-3xl text-primary text-glow mb-6">
            Obtížnost AI
          </h2>
          <div className="space-y-3">
            <Button
              onClick={() => handleSelectDifficulty('easy')}
              variant="secondary"
              className="w-full font-heading text-lg py-6"
            >
              🟢 Lehká
              <span className="block text-xs text-muted-foreground font-body mt-1">Náhodné rozhodování, žádné combo</span>
            </Button>
            <Button
              onClick={() => handleSelectDifficulty('medium')}
              className="w-full font-heading text-lg py-6"
            >
              🟡 Střední
              <span className="block text-xs text-muted-foreground font-body mt-1">Combo systém, obranné reakce</span>
            </Button>
            <Button
              onClick={() => handleSelectDifficulty('hard')}
              variant="destructive"
              className="w-full font-heading text-lg py-6"
            >
              🔴 Těžká
              <span className="block text-xs text-muted-foreground font-body mt-1">Přesné výpočty, adaptace na soupeře</span>
            </Button>
          </div>
          <Button
            variant="ghost"
            onClick={() => { setShowDifficultySelect(false); setSingleplayerMode(false); }}
            className="mt-4 font-heading text-sm text-muted-foreground"
          >
            ← Zpět
          </Button>
        </motion.div>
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
        <div className="mb-8" />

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
          {/* Singleplayer button */}
          <Button
            onClick={handleStartSingleplayer}
            disabled={!playerName.trim()}
            variant="secondary"
            className="w-full font-heading text-lg py-6"
          >
            🤖 Hrát proti AI
          </Button>

          {/* Leaders mode checkbox – only if both flags are on */}
          {leadersFlagEnabled && factionsEnabled && (
            <div className="flex items-center justify-center gap-2">
              <Checkbox
                id="leaders-mode"
                checked={leadersEnabled}
                onCheckedChange={(checked) => setLeadersEnabled(!!checked)}
              />
              <label htmlFor="leaders-mode" className="text-sm font-heading text-foreground/80 cursor-pointer">
                👑 Hra s vůdci
              </label>
            </div>
          )}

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
          {factionsEnabled
            ? `Online karetní hra pro 2 hráče • ${ALL_CARDS.length} karet • 4 frakce`
            : `Online karetní hra pro 2 hráče • klasický režim`}
        </p>


        <div className="mt-4 space-y-1">
          <Button
            variant="ghost"
            onClick={() => setTutorialOpen(true)}
            className="font-heading text-sm text-muted-foreground hover:text-foreground w-full"
          >
            📖 Jak hrát? (Průvodce pro nové hráče)
          </Button>
          <Button
            variant="ghost"
            onClick={() => setCardListOpen(true)}
            className="font-heading text-sm text-muted-foreground hover:text-foreground w-full"
          >
            📜 Seznam všech karet
          </Button>
        </div>

        <ChampionBoard />
        {factionsEnabled && <FactionWins />}
      </motion.div>

      <TutorialDialog open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
      <CardListDialog open={cardListOpen} onClose={() => setCardListOpen(false)} />
    </div>
  );
};

export default Index;
