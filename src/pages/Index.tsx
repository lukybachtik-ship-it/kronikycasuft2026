import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FactionSelect } from '@/components/game/FactionSelect';
import { GameBoard } from '@/components/game/GameBoard';
import { EffectType } from '@/components/game/EffectAnimation';
import { Faction, WIN_TOWER, Card } from '@/game/types';
import { createGameState, applyIncome, payCardCost, drawToHandSize, discardCard, checkWinCondition, dealDamage, checkCombo, applyComboBonus, drawCards } from '@/game/gameLogic';
import type { GameState, PlayerState } from '@/game/types';

type Screen = 'lobby' | 'faction_select' | 'game' | 'result';

const Index = () => {
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [selectedFaction, setSelectedFaction] = useState<Faction | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [player2Name] = useState('Soupeř');
  const [player2Faction, setPlayer2Faction] = useState<Faction | null>(null);
  const [selectingPlayer, setSelectingPlayer] = useState<1 | 2>(1);
  const [effectAnim, setEffectAnim] = useState<{ type: EffectType; target: 'player' | 'opponent' } | null>(null);
  const [triggeredReaction, setTriggeredReaction] = useState<Card | null>(null);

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
    const code = Math.random().toString(36).substring(2, 6).toUpperCase();
    setRoomCode(code);
    setScreen('faction_select');
  };

  const handleJoinRoom = () => {
    if (!playerName.trim() || !joinCode.trim()) return;
    setRoomCode(joinCode.toUpperCase());
    setScreen('faction_select');
  };

  const handleFactionSelect = (faction: Faction) => {
    if (selectingPlayer === 1) {
      setSelectedFaction(faction);
      setSelectingPlayer(2);
    } else {
      setPlayer2Faction(faction);
      const state = createGameState(roomCode, playerName, selectedFaction!, player2Name, faction);
      const withIncome = { ...state, player1: applyIncome(state.player1), phase: 'action' as const };
      setGameState(withIncome);
      setScreen('game');
    }
  };

  // Check if any opponent reactions should trigger
  function checkReactions(
    opponentReactions: Card[],
    playedCard: Card,
    player: PlayerState,
    opponent: PlayerState
  ): { player: PlayerState; opponent: PlayerState; reactions: Card[]; triggered: Card | null } {
    let p = { ...player };
    let o = { ...opponent, reactions: [...opponent.reactions] };
    let triggered: Card | null = null;

    for (let i = o.reactions.length - 1; i >= 0; i--) {
      const reaction = o.reactions[i];
      let shouldTrigger = false;

      switch (reaction.id) {
        case 601: // Zvedací most - when attack targets tower
          shouldTrigger = playedCard.effectType === 'attack' && (playedCard.target === 'Věž' || playedCard.specialRule.toLowerCase().includes('ignoruje zeď'));
          if (shouldTrigger) {
            // Redirect: restore tower damage, apply to wall instead (simplified: +10 wall)
            o.wall += 10;
          }
          break;
        case 602: // Vlčí jáma - when army attack
          shouldTrigger = playedCard.effectType === 'attack' && playedCard.resourceType === 'army';
          if (shouldTrigger) {
            p = dealDamage(p, 3, false);
          }
          break;
        case 603: // Nastavené zrcadlo - when faith card used
          shouldTrigger = playedCard.resourceType === 'faith' && playedCard.effectType === 'attack';
          if (shouldTrigger) {
            p = dealDamage(p, playedCard.effectValue, false);
          }
          break;
        case 604: // Mučednictví - when tower < 10
          shouldTrigger = o.tower < 10;
          if (shouldTrigger) {
            o.tower += 15;
          }
          break;
        case 605: // Protiútok Legie - when wall destroyed
          shouldTrigger = playedCard.effectType === 'attack' && o.wall <= 0;
          if (shouldTrigger) {
            p = dealDamage(p, 8, false);
          }
          break;
        case 606: // Úplatek generálovi - when attack > 10
          shouldTrigger = playedCard.effectType === 'attack' && playedCard.effectValue > 10;
          if (shouldTrigger) {
            const stolen = p.army;
            p.army = 0;
            o.army += stolen;
          }
          break;
        case 607: // Skrytá dýka - when income card played
          shouldTrigger = playedCard.effectType === 'income';
          if (shouldTrigger) {
            p = dealDamage(p, 5, true);
          }
          break;
        case 608: // Falešný ústup - when attack
          shouldTrigger = playedCard.effectType === 'attack';
          if (shouldTrigger) {
            o.army += 5;
            o.materials += 5;
          }
          break;
        case 609: // Boží hněv - when special card
          shouldTrigger = playedCard.effectType === 'special';
          if (shouldTrigger) {
            p = dealDamage(p, 7, false);
            o = dealDamage(o, 7, false);
          }
          break;
        case 610: // Časová kapsa - when tower would reach 0
          shouldTrigger = o.tower <= 0;
          if (shouldTrigger) {
            o.tower = 1;
          }
          break;
      }

      if (shouldTrigger) {
        triggered = reaction;
        o.reactions.splice(i, 1);
        o.discard = [...o.discard, reaction];
        break; // Only one reaction per action
      }
    }

    return { player: p, opponent: o, reactions: o.reactions, triggered };
  }

  const handleSetTrap = (cardIndex: number) => {
    if (!gameState || gameState.winner) return;
    const currentPlayer = gameState.currentTurn === 1 ? 'player1' : 'player2';
    let player = { ...gameState[currentPlayer], hand: [...gameState[currentPlayer].hand], reactions: [...gameState[currentPlayer].reactions] };
    const card = player.hand[cardIndex];

    if (!card.isReaction) return;

    // Pay cost
    player = payCardCost(player, card);
    const [removed] = player.hand.splice(cardIndex, 1);
    player.reactions.push(removed);
    player = drawToHandSize(player);

    // End turn
    const nextTurn = gameState.currentTurn === 1 ? 2 : 1;
    const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
    let newState: GameState = {
      ...gameState,
      [currentPlayer]: player,
      lastPlayedCard: null,
    };
    const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
    newState = {
      ...newState,
      [nextPlayerKey]: nextPlayer,
      currentTurn: nextTurn as 1 | 2,
      phase: 'action',
      turnNumber: newState.turnNumber + 1,
    };

    setGameState(newState);
  };

  const handlePlayCard = (cardIndex: number) => {
    if (!gameState || gameState.winner) return;
    const currentPlayer = gameState.currentTurn === 1 ? 'player1' : 'player2';
    const opponentKey = gameState.currentTurn === 1 ? 'player2' : 'player1';
    let player = { ...gameState[currentPlayer] };
    let opponent = { ...gameState[opponentKey] };
    const card = player.hand[cardIndex];

    player = payCardCost(player, card);
    player = { ...player, hand: [...player.hand] };
    player.hand.splice(cardIndex, 1);
    player.discard = [...player.discard, card];

    // Determine animation type
    let animType: EffectType = null;
    let animTarget: 'player' | 'opponent' = 'opponent';
    if (card.effectType === 'attack') { animType = 'attack'; animTarget = 'opponent'; }
    else if (card.effectType === 'defense') { animType = 'defense'; animTarget = 'player'; }
    else if (card.specialRule.toLowerCase().includes('ukrad')) { animType = 'steal'; animTarget = 'opponent'; }
    else if (card.effectType === 'income') { animType = 'income'; animTarget = 'player'; }

    if (animType) showEffect(animType, animTarget);

    const result = applyCardEffect(card, player, opponent);
    player = result.player;
    opponent = result.opponent;
    let playAgain = result.playAgain;

    // Check opponent's reactions
    const reactionResult = checkReactions(opponent.reactions, card, player, opponent);
    player = reactionResult.player;
    opponent = reactionResult.opponent;
    if (reactionResult.triggered) {
      showReaction(reactionResult.triggered);
    }

    // Combo check
    const combo = checkCombo(player, card);
    player = combo.player;
    if (combo.comboActivated && player.lastFactionPlayed) {
      showEffect('combo', 'player');
      const comboResult = applyComboBonus(player, opponent, player.lastFactionPlayed);
      player = comboResult.player;
      opponent = comboResult.opponent;
      if (player.lastFactionPlayed === 'philosophers') {
        player = drawToHandSize(player);
        playAgain = true;
      }
    }

    player = drawToHandSize(player);

    let newState: GameState = {
      ...gameState,
      [currentPlayer]: player,
      [opponentKey]: opponent,
      lastPlayedCard: card,
    };

    // Check if tower was destroyed → show destroy animation
    if (opponent.tower <= 0 || player.tower <= 0) {
      showEffect('destroy', opponent.tower <= 0 ? 'opponent' : 'player');
    }

    newState = checkWinCondition(newState);

    if (newState.winner) {
      setGameState(newState);
      setTimeout(() => setScreen('result'), 1000);
      return;
    }

    if (!playAgain) {
      const nextTurn = gameState.currentTurn === 1 ? 2 : 1;
      const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';
      const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
      newState = {
        ...newState,
        [nextPlayerKey]: nextPlayer,
        currentTurn: nextTurn as 1 | 2,
        phase: 'action',
        turnNumber: newState.turnNumber + 1,
      };
    }

    setGameState(newState);
  };

  const handleDiscardCard = (cardIndex: number) => {
    if (!gameState || gameState.winner) return;
    const currentPlayer = gameState.currentTurn === 1 ? 'player1' : 'player2';
    let player = discardCard({ ...gameState[currentPlayer] }, cardIndex);
    player = drawToHandSize(player);

    const nextTurn = gameState.currentTurn === 1 ? 2 : 1;
    const nextPlayerKey = nextTurn === 1 ? 'player1' : 'player2';

    let newState: GameState = {
      ...gameState,
      [currentPlayer]: player,
      lastPlayedCard: null,
    };

    const nextPlayer = applyIncome({ ...newState[nextPlayerKey] });
    newState = {
      ...newState,
      [nextPlayerKey]: nextPlayer,
      currentTurn: nextTurn as 1 | 2,
      phase: 'action',
      turnNumber: newState.turnNumber + 1,
    };

    setGameState(newState);
  };

  const handlePlayAgain = () => {
    setScreen('lobby');
    setGameState(null);
    setSelectedFaction(null);
    setPlayer2Faction(null);
    setSelectingPlayer(1);
    setRoomCode('');
  };

  // === SCREENS ===

  if (screen === 'result' && gameState) {
    const winner = gameState.winner === 1 ? gameState.player1 : gameState.player2;
    return (
      <div className="min-h-screen stone-texture flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="card-gothic p-8 rounded text-center max-w-md"
        >
          <h1 className="font-medieval text-4xl text-primary text-glow mb-4">
            {gameState.winCondition === 'destruction' ? '⚔️ Zničení!' : '🏰 Stavba!'}
          </h1>
          <p className="font-heading text-xl text-foreground mb-2">
            Vítěz: {winner.name}
          </p>
          <p className="text-muted-foreground mb-6">
            {gameState.winCondition === 'destruction'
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

  if (screen === 'game' && gameState) {
    return (
      <GameBoard
        gameState={gameState}
        playerNumber={gameState.currentTurn}
        onPlayCard={handlePlayCard}
        onDiscardCard={handleDiscardCard}
        onSetTrap={handleSetTrap}
        effectAnim={effectAnim}
        triggeredReaction={triggeredReaction}
      />
    );
  }

  if (screen === 'faction_select') {
    return (
      <div className="min-h-screen stone-texture flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h2 className="font-medieval text-3xl text-primary text-glow mb-2">
            {selectingPlayer === 1 ? `${playerName}, vyber si frakci` : `${player2Name}, vyber si frakci`}
          </h2>
          <p className="text-muted-foreground">Místnost: <span className="font-heading text-foreground">{roomCode}</span></p>
        </motion.div>
        <FactionSelect onSelect={handleFactionSelect} selectedFaction={selectingPlayer === 1 ? selectedFaction : player2Faction} />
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

        <div className="space-y-3">
          <Button
            onClick={handleCreateRoom}
            disabled={!playerName.trim()}
            className="w-full font-heading text-lg py-6"
          >
            ⚔️ Vytvořit místnost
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
              disabled={!playerName.trim() || !joinCode.trim()}
              variant="secondary"
              className="font-heading shrink-0"
            >
              Připojit se
            </Button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-6 font-body">
          Strategická karetní hra pro 2 hráče • 113 karet • 4 frakce
        </p>
      </motion.div>
    </div>
  );
};

// Basic card effect application
function applyCardEffect(
  card: { id: number; effectType: string; effectValue: number; target: string; specialRule: string; resourceType: string },
  player: any,
  opponent: any
): { player: any; opponent: any; playAgain: boolean } {
  let p = { ...player };
  let o = { ...opponent };
  let playAgain = false;

  const hasPlayAgain = card.specialRule.toLowerCase().includes('hraj znova');
  if (hasPlayAgain) playAgain = true;

  switch (card.effectType) {
    case 'attack': {
      const ignoreWall = card.specialRule.toLowerCase().includes('ignoruje zeď') ||
                         card.specialRule.toLowerCase().includes('ignoruje zeď');
      let dmg = card.effectValue;

      if (card.id === 402 && o.army > p.army) dmg += 5;
      if (card.id === 309 && o.wall > 20) dmg *= 2;
      if (card.id === 413) { playAgain = Math.random() > 0.5; }

      if (card.target === 'Vše') {
        o = dealDamage(o, dmg, false);
        if (card.id === 303 || card.id === 316) { p = dealDamage(p, dmg, false); }
      } else if (card.target === 'Věž' || ignoreWall) {
        o = dealDamage(o, dmg, true);
      } else {
        o = dealDamage(o, dmg, false);
      }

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
      if (card.id === 524 && o.army === 0) { o = dealDamage(o, card.effectValue, true); }
      if (card.id === 316) { p.wall = 0; o.wall = 0; p.tower = Math.max(0, p.tower - 20); o.tower = Math.max(0, o.tower - 20); }
      if (card.id === 418) p.army -= 5;
      if (card.id === 512) { const stolen = Math.min(o.materials, 3); o.materials -= stolen; p.materials += 1; }
      if (card.id === 518) { o.materialIncome = Math.max(1, o.materialIncome - 1); o.faithIncome = Math.max(1, o.faithIncome - 1); o.armyIncome = Math.max(1, o.armyIncome - 1); }
      break;
    }

    case 'defense': {
      if (card.target === 'Věž' || card.target === 'Věž') {
        let heal = card.effectValue;
        if (card.id === 106 && p.tower < 10) heal = 16;
        if (card.id === 115 && p.tower < 15) heal += 3;
        p.tower += heal;
      } else {
        p.wall += card.effectValue;
      }
      if (card.id === 511) p.materialIncome += 1;
      if (card.id === 517) p.materialIncome += 1;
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
      if (card.id === 108) { p.faithIncome += card.effectValue; }
      if (card.id === 216) {
        const steal = 2;
        p.materialIncome += steal; o.materialIncome = Math.max(1, o.materialIncome - steal);
        p.faithIncome += steal; o.faithIncome = Math.max(1, o.faithIncome - steal);
        p.armyIncome += steal; o.armyIncome = Math.max(1, o.armyIncome - steal);
      }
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
      if (card.id === 505) { p.tower = WIN_TOWER; }
      if (card.id === 513) { p.wall = Math.max(0, p.wall - 5); o.wall = Math.max(0, o.wall - 5); }
      if (card.id === 528) { p.tower = 20; p.wall = 10; o.tower = 20; o.wall = 10; }
      if (card.id === 409) { p.wall += 10; o.wall += 10; p.materials += 5; o.materials += 5; }
      break;
    }
  }

  return { player: p, opponent: o, playAgain };
}

export default Index;
