import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FactionSelect } from '@/components/game/FactionSelect';
import { GameBoard } from '@/components/game/GameBoard';
import { Faction, WIN_TOWER } from '@/game/types';
import { createGameState, applyIncome, payCardCost, drawToHandSize, discardCard, checkWinCondition, dealDamage, checkCombo, applyComboBonus } from '@/game/gameLogic';
import type { GameState } from '@/game/types';

type Screen = 'lobby' | 'faction_select' | 'game' | 'result';

const Index = () => {
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [selectedFaction, setSelectedFaction] = useState<Faction | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);

  // For now: local 2-player mode (same screen, alternating turns)
  const [player2Name] = useState('Soupeř');
  const [player2Faction, setPlayer2Faction] = useState<Faction | null>(null);
  const [selectingPlayer, setSelectingPlayer] = useState<1 | 2>(1);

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
      // Start game
      const state = createGameState(roomCode, playerName, selectedFaction!, player2Name, faction);
      // Apply income for first turn
      const withIncome = { ...state, player1: applyIncome(state.player1), phase: 'action' as const };
      setGameState(withIncome);
      setScreen('game');
    }
  };

  const handlePlayCard = (cardIndex: number) => {
    if (!gameState || gameState.winner) return;
    const currentPlayer = gameState.currentTurn === 1 ? 'player1' : 'player2';
    const opponentKey = gameState.currentTurn === 1 ? 'player2' : 'player1';
    let player = { ...gameState[currentPlayer] };
    let opponent = { ...gameState[opponentKey] };
    const card = player.hand[cardIndex];

    // Pay cost
    player = payCardCost(player, card);

    // Remove card from hand
    player = { ...player, hand: [...player.hand] };
    player.hand.splice(cardIndex, 1);
    player.discard = [...player.discard, card];

    // Apply basic effects
    const result = applyCardEffect(card, player, opponent);
    player = result.player;
    opponent = result.opponent;
    let playAgain = result.playAgain;

    // Combo check
    const combo = checkCombo(player, card);
    player = combo.player;
    if (combo.comboActivated && player.lastFactionPlayed) {
      const comboResult = applyComboBonus(player, opponent, player.lastFactionPlayed);
      player = comboResult.player;
      opponent = comboResult.opponent;
      if (player.lastFactionPlayed === 'philosophers') {
        player = drawToHandSize(player); // bonus draw
        playAgain = true;
      }
    }

    // Draw to hand size
    player = drawToHandSize(player);

    let newState: GameState = {
      ...gameState,
      [currentPlayer]: player,
      [opponentKey]: opponent,
      lastPlayedCard: card,
    };

    // Check win
    newState = checkWinCondition(newState);

    if (newState.winner) {
      setGameState(newState);
      setScreen('result');
      return;
    }

    if (!playAgain) {
      // Switch turn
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
    const opponentKey = gameState.currentTurn === 1 ? 'player2' : 'player1';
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

      // Conditional damage modifiers
      if (card.id === 402 && o.army > p.army) dmg += 5; // Pomsta za Varuse
      if (card.id === 309 && o.wall > 20) dmg *= 2; // Archimédovo zrcadlo
      if (card.id === 413) { // Hod oštěpem - 50% play again
        playAgain = Math.random() > 0.5;
      }

      if (card.target === 'Vše') {
        // Damage both
        o = dealDamage(o, dmg, false);
        if (card.id === 303 || card.id === 316) { // Danteho Peklo, Antihmota
          p = dealDamage(p, dmg, false);
        }
      } else if (card.target === 'Věž' || ignoreWall) {
        o = dealDamage(o, dmg, true);
      } else {
        o = dealDamage(o, dmg, false);
      }

      // Side effects
      if (card.id === 103) p.wall = Math.max(0, p.wall - 5); // Tamerlánův děs
      if (card.id === 201) o.army = Math.max(0, o.army - 4); // Borgiův jed
      if (card.id === 204) { // Sforzova zrada - steal 3 materials
        const stolen = Math.min(o.materials, 3);
        o.materials -= stolen;
        p.materials += stolen;
      }
      if (card.id === 302) p.wall = Math.max(0, p.wall - 5); // Vyvolání Ifrýta
      if (card.id === 307) p.tower = Math.max(0, p.tower - 4); // Nekronomikon
      if (card.id === 313) p.wall = Math.max(0, p.wall - 2); // Pokusný výbuch
      if (card.id === 410) o.armyIncome = Math.max(1, o.armyIncome - 1); // Obléhání Kartága
      if (card.id === 507) p.wall = Math.max(0, p.wall - 4); // Germánský Berserk
      if (card.id === 209) { // Exkomunikace
        o.materialIncome = Math.max(1, o.materialIncome - 1);
        o.faithIncome = Math.max(1, o.faithIncome - 1);
        o.armyIncome = Math.max(1, o.armyIncome - 1);
      }
      if (card.id === 217) o.faith = Math.max(0, o.faith - 1); // Jedovatý jazyk
      if (card.id === 414) p.wall += 2; // Centurion
      if (card.id === 407) p.wall += 6; // Pretoriánská garda
      if (card.id === 502) { // Morová rána
        p.tower = Math.max(0, p.tower - 8);
        o.tower = Math.max(0, o.tower - 8);
        p.materialIncome = Math.max(1, p.materialIncome - 1);
        p.faithIncome = Math.max(1, p.faithIncome - 1);
        p.armyIncome = Math.max(1, p.armyIncome - 1);
        o.materialIncome = Math.max(1, o.materialIncome - 1);
        o.faithIncome = Math.max(1, o.faithIncome - 1);
        o.armyIncome = Math.max(1, o.armyIncome - 1);
      }
      if (card.id === 501) { // Tamerlán
        p.materialIncome = 0; p.faithIncome = 0; p.armyIncome = 0;
      }
      if (card.id === 514) p.army += 1; // Kočovníci
      if (card.id === 522) o.armyIncome = Math.max(1, o.armyIncome - 1); // Zkažené maso
      if (card.id === 524 && o.army === 0) { // Žoldnéřská zrada
        o = dealDamage(o, card.effectValue, true); // goes to tower
      }
      if (card.id === 316) { // Antihmota
        p.wall = 0; o.wall = 0;
        p.tower = Math.max(0, p.tower - 20);
        o.tower = Math.max(0, o.tower - 20);
      }
      if (card.id === 418) p.army -= 5; // Decimace
      if (card.id === 512) { // Zloději
        const stolen = Math.min(o.materials, 3);
        o.materials -= stolen;
        p.materials += 1;
      }
      if (card.id === 518) { // Krysař
        o.materialIncome = Math.max(1, o.materialIncome - 1);
        o.faithIncome = Math.max(1, o.faithIncome - 1);
        o.armyIncome = Math.max(1, o.armyIncome - 1);
      }
      break;
    }

    case 'defense': {
      if (card.target === 'Věž' || card.target === 'Věž') {
        let heal = card.effectValue;
        if (card.id === 106 && p.tower < 10) heal = 16; // Špitál v Akkonu
        if (card.id === 115 && p.tower < 15) heal += 3; // Polní špitál
        p.tower += heal;
      } else {
        p.wall += card.effectValue;
      }
      if (card.id === 511) p.materialIncome += 1; // Kamenný lom
      if (card.id === 517) p.materialIncome += 1; // Hradní studna
      break;
    }

    case 'income': {
      if (card.target === 'Suroviny') p.materialIncome += card.effectValue;
      else if (card.target === 'Víra') p.faithIncome += card.effectValue;
      else if (card.target === 'Armáda') p.armyIncome += card.effectValue;

      // Side effects
      if (card.id === 403) p.wall += 5; // Římská silnice
      if (card.id === 406) p.wall += 6; // Stavba Aquaduktu
      if (card.id === 203) p.faith = Math.max(0, p.faith - 2); // Prodej odpustků
      if (card.id === 211) o.materials = Math.max(0, o.materials - 2); // Výběrčí daní
      if (card.id === 113) p.tower += 2; // Modlitba pážete
      if (card.id === 510) p.faith = Math.max(0, p.faith - 2); // Trh s otroky
      if (card.id === 516) { p.materialIncome += 1; p.faithIncome += 1; } // Potulný bard (already +2 materials, add +1 each)
      if (card.id === 521 && p.wall > 15) p.materials += 5; // Karavana
      if (card.id === 416) p.materialIncome += 2; // Hadriánův val
      if (card.id === 108) { // Relikvie Svatých
        p.faithIncome += card.effectValue;
      }
      if (card.id === 216) { // Vatikánský koncil
        const steal = 2;
        p.materialIncome += steal; o.materialIncome = Math.max(1, o.materialIncome - steal);
        p.faithIncome += steal; o.faithIncome = Math.max(1, o.faithIncome - steal);
        p.armyIncome += steal; o.armyIncome = Math.max(1, o.armyIncome - steal);
      }
      break;
    }

    case 'resources': {
      if (card.id === 304) { // Kámen mudrců
        p.materials += 5; p.faith += 5; p.army += 5;
      } else if (card.id === 509) { // Úrodný rok
        p.materials += 2; p.faith += 2; p.army += 2;
      } else if (card.id === 503) { // Smlouva s Ďáblem
        p.materials += 10; p.faith += 10; p.army += 10;
      } else if (card.id === 310) { // Transmutace olova
        p.faith = Math.max(0, p.faith - 4); p.materials += 10;
      } else if (card.id === 312) { // Alchymistická dílna
        p.faith += 6;
      } else if (card.id === 520) { // Desentér
        p.army += 4;
      } else if (card.id === 317) { // Jiskra inspirace
        p.faith += 2;
      } else {
        // Generic: add effectValue to target resource
        if (card.target === 'Suroviny') p.materials += card.effectValue;
        else if (card.target === 'Víra') p.faith += card.effectValue;
        else if (card.target === 'Armáda') p.army += card.effectValue;
      }
      break;
    }

    case 'special': {
      // Handle individual special cards
      if (card.id === 405) p.tower += 25; // Pax Romana
      if (card.id === 205) { p.tower += 10; o.tower = Math.max(0, o.tower - 5); } // Papežská bula
      if (card.id === 210) o.wall = Math.max(0, o.wall - 10); // Korupce stráží
      if (card.id === 213) o.wall = Math.max(0, o.wall - 8); // Úplatek
      if (card.id === 306) { // Časový paradox
        const temp = p.wall; p.wall = o.wall; o.wall = temp;
      }
      if (card.id === 110) { // Poslední modlitba
        p.tower = 1; o.wall = 0;
      }
      if (card.id === 118) { // Oběť za bratry
        const heal = Math.min(p.wall, 15);
        p.tower += heal; p.wall = 0;
      }
      if (card.id === 318) { // Schrödingerova armáda
        if (Math.random() > 0.5) p.army += 15;
        else p.army = 0;
      }
      if (card.id === 505) { // Svatý Grál
        if (p.tower < 5) p.tower = WIN_TOWER; // auto-win handled by check
        else p.tower = WIN_TOWER;
      }
      if (card.id === 513) { // Písečná bouře
        p.wall = Math.max(0, p.wall - 5);
        o.wall = Math.max(0, o.wall - 5);
      }
      if (card.id === 528) { // Časová anomálie
        p.tower = 20; p.wall = 10; o.tower = 20; o.wall = 10;
      }
      if (card.id === 409) { // Triumf v Římě
        p.wall += 10; o.wall += 10; p.materials += 5; o.materials += 5;
      }
      break;
    }
  }

  return { player: p, opponent: o, playAgain };
}

export default Index;
