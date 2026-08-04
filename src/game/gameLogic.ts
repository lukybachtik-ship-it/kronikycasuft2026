import { Card, Faction, GameState, PlayerState, INITIAL_TOWER, INITIAL_WALL, INITIAL_RESOURCES, INITIAL_INCOME, HAND_SIZE, WIN_TOWER, WIN_RESOURCES } from './types';
import { getCardsForFaction, getNeutralOnlyDeck, shuffleDeck } from './cards';

export function createPlayerState(name: string, faction: Faction, factionsEnabled: boolean = true): PlayerState {
  const sourceCards = factionsEnabled ? getCardsForFaction(faction) : getNeutralOnlyDeck();
  const deck = shuffleDeck(sourceCards);
  const hand = deck.splice(0, HAND_SIZE);
  return {
    name,
    faction,
    tower: INITIAL_TOWER,
    wall: INITIAL_WALL,
    materials: INITIAL_RESOURCES,
    faith: INITIAL_RESOURCES,
    army: INITIAL_RESOURCES,
    materialIncome: INITIAL_INCOME,
    faithIncome: INITIAL_INCOME,
    armyIncome: INITIAL_INCOME,
    hand,
    deck,
    discard: [],
    reactions: [],
    comboCounter: 0,
    lastFactionPlayed: null,
  };
}

export function createGameState(roomCode: string, p1Name: string, p1Faction: Faction, p2Name: string, p2Faction: Faction, factionsEnabled: boolean = true): GameState {
  return {
    roomCode,
    player1: createPlayerState(p1Name, p1Faction, factionsEnabled),
    player2: createPlayerState(p2Name, p2Faction, factionsEnabled),
    currentTurn: 1,
    phase: 'production',
    lastPlayedCard: null,
    winner: null,
    winCondition: null,
    turnNumber: 1,
    factionsEnabled,
  };
}

export function applyIncome(player: PlayerState): PlayerState {
  return {
    ...player,
    materials: player.materials + player.materialIncome,
    faith: player.faith + player.faithIncome,
    army: player.army + player.armyIncome,
  };
}

export function getEffectiveCost(player: PlayerState, card: Card): number {
  if (card.id === 117) return 0; // free
  let cost = card.cost;
  // Rychlá oprava (523): costs 1 less when wall = 0
  if (card.id === 523 && player.wall === 0) cost = Math.max(0, cost - 1);
  // Scipio Africanus (leader 3): army cards with cost >= 10 cost 2 less
  if (player.leaderId === 3 && card.resourceType === 'army' && card.cost >= 10) {
    cost = Math.max(0, cost - 2);
  }
  return cost;
}

export function canPlayCard(player: PlayerState, card: Card): boolean {
  const resource = card.resourceType === 'materials' ? player.materials
    : card.resourceType === 'faith' ? player.faith
    : player.army;
  
  // Special: Decimace (ID 418) requires 5 army resources
  if (card.id === 418) return player.army >= 5;
  // Obchod s kořením (415): requires wall > 10
  if (card.id === 415 && player.wall <= 10) return false;
  // Hněv Velmistra (116): requires faith > 10
  if (card.id === 116 && player.faith <= 10) return false;
  // Dobrovolník (120): requires 5 army to sacrifice
  if (card.id === 120 && player.army < 5) return false;
  // Alchymistická dílna (312): requires 6 materials to sacrifice
  if (card.id === 312 && player.materials < 6) return false;
  
  return resource >= getEffectiveCost(player, card);
}

export function payCardCost(player: PlayerState, card: Card): PlayerState {
  const p = { ...player };
  const cost = getEffectiveCost(player, card);
  if (cost === 0) return p;
  
  if (card.resourceType === 'materials') p.materials -= cost;
  else if (card.resourceType === 'faith') p.faith -= cost;
  else p.army -= cost;
  
  return p;
}

export function dealDamage(target: PlayerState, damage: number, ignoreWall: boolean = false): PlayerState {
  const t = { ...target };
  if (ignoreWall) {
    t.tower = Math.max(0, t.tower - damage);
  } else {
    const wallDmg = Math.min(t.wall, damage);
    t.wall -= wallDmg;
    const overflow = damage - wallDmg;
    if (overflow > 0) {
      t.tower = Math.max(0, t.tower - overflow);
    }
  }
  return t;
}

export function drawCards(player: PlayerState, count: number = 1): PlayerState {
  const p = { ...player, hand: [...player.hand], deck: [...player.deck], discard: [...player.discard] };
  for (let i = 0; i < count; i++) {
    if (p.deck.length === 0) {
      // Reshuffle discard into deck
      p.deck = shuffleDeck(p.discard);
      p.discard = [];
    }
    if (p.deck.length > 0) {
      p.hand.push(p.deck.shift()!);
    }
  }
  return p;
}

export function drawToHandSize(player: PlayerState): PlayerState {
  const needed = HAND_SIZE - player.hand.length;
  if (needed <= 0) return player;
  return drawCards(player, needed);
}

export function discardCard(player: PlayerState, cardIndex: number): PlayerState {
  const p = { ...player, hand: [...player.hand], discard: [...player.discard] };
  const [card] = p.hand.splice(cardIndex, 1);
  if (card) p.discard.push(card);
  return p;
}

export function totalResources(p: PlayerState): number {
  return p.materials + p.faith + p.army;
}

export function checkWinCondition(state: GameState): GameState {
  const s = { ...state };
  // Už rozhodnutá hra se nepřepisuje (např. zničení Věže nesmí být později
  // přebito nahromadění surovin při dalším přepočtu stavu).
  if (s.winner) return s;
  // PRIORITA: zničení Věže > dostavění Věže (50) > nadvláda surovinami (150)
  if (s.player1.tower <= 0) {
    s.winner = 2;
    s.winCondition = 'destruction';

  } else if (s.player2.tower <= 0) {
    s.winner = 1;
    s.winCondition = 'destruction';
  } else if (s.player1.tower >= WIN_TOWER) {
    s.winner = 1;
    s.winCondition = 'construction';
  } else if (s.player2.tower >= WIN_TOWER) {
    s.winner = 2;
    s.winCondition = 'construction';
  } else if (totalResources(s.player1) >= WIN_RESOURCES) {
    s.winner = 1;
    s.winCondition = 'dominance';
  } else if (totalResources(s.player2) >= WIN_RESOURCES) {
    s.winner = 2;
    s.winCondition = 'dominance';
  }
  return s;
}

export function checkCombo(player: PlayerState, card: Card): { player: PlayerState; comboActivated: boolean } {
  const p = { ...player };
  // Neutral and reaction cards do NOT break combo — they're "passed through".
  if (card.faction === 'neutral' || card.isReaction) {
    return { player: p, comboActivated: false };
  }

  const cardFaction = card.faction as Faction;
  if (p.lastFactionPlayed === cardFaction) {
    p.comboCounter++;
  } else {
    p.comboCounter = 1;
    p.lastFactionPlayed = cardFaction;
  }

  if (p.comboCounter >= 2) {
    p.comboCounter = 0;
    return { player: p, comboActivated: true };
  }
  return { player: p, comboActivated: false };
}

export function applyComboBonus(player: PlayerState, opponent: PlayerState, faction: Faction): { player: PlayerState; opponent: PlayerState } {
  let p = { ...player };
  let o = { ...opponent };

  switch (faction) {
    case 'teutonic': // +10 Zeď, +2 Věž
      p.wall += 10;
      p.tower += 2;
      break;
    case 'papal': // Ukradni 3 Suroviny a 3 Víry
      const stolenMat = Math.min(o.materials, 3);
      const stolenFaith = Math.min(o.faith, 3);
      p.materials += stolenMat;
      o.materials -= stolenMat;
      p.faith += stolenFaith;
      o.faith -= stolenFaith;
      break;
    case 'philosophers': // Draw card + extra turn (handled by caller)
      break;
    case 'romans': // 6 DMG to enemy wall, +6 own wall
      o = dealDamage(o, 6, false);
      p.wall += 6;
      break;
  }

  return { player: p, opponent: o };
}
