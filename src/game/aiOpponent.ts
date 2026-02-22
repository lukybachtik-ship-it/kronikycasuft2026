import { Card, Faction, PlayerState } from './types';
import { canPlayCard, getEffectiveCost } from './gameLogic';
import { getLeaderById } from './leaders';
import { useLeaderAbility, resolveAbilityInteraction } from './leaderEffects';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

type AIGameState = 'critical' | 'threatened' | 'stable' | 'dominant';

interface AIDecision {
  action: 'play' | 'discard';
  cardIndex: number;
}

// Determine current AI game state
function getAIState(ai: PlayerState, opponent: PlayerState): AIGameState {
  if (ai.tower <= 5) return 'critical';
  if (ai.tower <= 12 || ai.wall === 0) return 'threatened';
  if (ai.tower > 20 && ai.wall > 15 && opponent.tower > 8) return 'dominant';
  return 'stable';
}

function isWinningPosition(opponent: PlayerState): boolean {
  return opponent.tower <= 8;
}

// Estimate total damage a card deals to opponent
function estimateCardDamage(card: Card, ai: PlayerState, opponent: PlayerState): number {
  const rule = card.specialRule.toLowerCase();
  let damage = 0;

  if (rule.includes('průraz')) {
    const match = card.specialRule.match(/PRŮRAZ\s+(\d+)/i);
    if (match) damage += parseInt(match[1]);
  }
  if (rule.includes('útok')) {
    const match = card.specialRule.match(/ÚTOK\s+(\d+)/i);
    if (match) {
      const atkDmg = parseInt(match[1]);
      // Attack goes through wall first, overflow hits tower
      const overflow = Math.max(0, atkDmg - opponent.wall);
      damage += overflow;
    }
  }

  // Conditional bonuses
  if (card.id === 402 && opponent.army > ai.army) damage += 5;
  if (card.id === 420 && ai.wall > 15) damage += 5;
  if (card.id === 422 && ai.army > 10) damage += 8; // wall damage, not tower
  if (card.id === 540 && ai.army > 15) damage += 8;

  return damage;
}

// Check if a single card can win the game
function canCardWin(card: Card, ai: PlayerState, opponent: PlayerState): boolean {
  return estimateCardDamage(card, ai, opponent) >= opponent.tower;
}

// Check if card damages own tower
function damagesOwnTower(card: Card): boolean {
  const rule = card.specialRule.toLowerCase();
  return (
    rule.includes('sebepoškození') && rule.includes('věž') ||
    card.id === 110 || // Poslední modlitba
    card.id === 316 || // Antihmota
    card.id === 502    // Morová rána (hits both)
  );
}

// Check if card is a random/risky card
function isRandomCard(card: Card): boolean {
  return card.id === 413 || card.id === 318; // Hod oštěpem, Schrödingerova armáda
}

// Check if card is symmetric (affects both players)
function isSymmetricCard(card: Card): boolean {
  return [502, 513, 528, 541].includes(card.id);
}

// Check if card is a sacrifice card
function isSacrificeCard(card: Card): boolean {
  return card.specialRule.toLowerCase().includes('oběť');
}

// Check if card has healing
function getHealValue(card: Card): number {
  const match = card.specialRule.match(/LÉČENÍ\s+(\d+)/i);
  return match ? parseInt(match[1]) : 0;
}

// Check if card has fortification
function getFortifyValue(card: Card): number {
  const match = card.specialRule.match(/POSÍLENÍ\s+(\d+)/i);
  return match ? parseInt(match[1]) : 0;
}

function getAttackValue(card: Card): number {
  const match = card.specialRule.match(/ÚTOK\s+(\d+)/i);
  return match ? parseInt(match[1]) : 0;
}

function getPierceValue(card: Card): number {
  const match = card.specialRule.match(/PRŮRAZ\s+(\d+)/i);
  return match ? parseInt(match[1]) : 0;
}

function isDefensiveReaction(card: Card): boolean {
  return card.isReaction === true && [601, 604, 608].includes(card.id);
}

function isOffensiveReaction(card: Card): boolean {
  return card.isReaction === true && [602, 605, 606, 607, 609, 610].includes(card.id);
}

// Calculate card score for Priority 4 (Development)
function calculateCardScore(
  card: Card,
  ai: PlayerState,
  opponent: PlayerState,
  difficulty: AIDifficulty,
  lastFactionPlayed: Faction | null,
  comboCounter: number
): number {
  const rule = card.specialRule.toLowerCase();
  const cost = getEffectiveCost(ai, card);
  let score = 0;
  const winning = isWinningPosition(opponent);

  // PRŮRAZ
  const pierce = getPierceValue(card);
  if (pierce > 0) score += pierce * 2.5;

  // ÚTOK
  const attack = getAttackValue(card);
  if (attack > 0) {
    if (winning) score += attack * 2.5;
    else if (opponent.tower <= 15) score += attack * 2.2;
    else score += attack * 1.5;
  }

  // LÉČENÍ
  const heal = getHealValue(card);
  if (heal > 0) {
    score += heal * (ai.tower < 20 ? 2.0 : 0.5);
  }

  // PŘÍJEM
  const incomeMatch = card.specialRule.match(/PŘÍJEM\s*\+(\d+)/gi);
  if (incomeMatch) {
    for (const m of incomeMatch) {
      const val = parseInt(m.match(/\d+/)![0]);
      score += val * (winning ? 1.0 : 4.0);
    }
  }

  // POSÍLENÍ
  const fortify = getFortifyValue(card);
  if (fortify > 0) score += fortify * 1.0;

  // KRÁDEŽ
  if (rule.includes('krádež')) {
    const stealMatch = card.specialRule.match(/KRÁDEŽ\s+(\d+)/gi);
    if (stealMatch) {
      for (const m of stealMatch) {
        const val = parseInt(m.match(/\d+/)![0]);
        score += val * 1.8;
      }
    }
  }

  // ZTRÁTA (opponent)
  if (rule.includes('ztráta') && rule.includes('soupeř')) {
    const lossMatch = card.specialRule.match(/ZTRÁTA\s+(\d+)/gi);
    if (lossMatch) {
      for (const m of lossMatch) {
        const val = parseInt(m.match(/\d+/)![0]);
        score += val * 1.2;
      }
    }
  }

  // ZISK
  if (rule.includes('zisk')) {
    const gainMatch = card.specialRule.match(/ZISK\s+(\d+)/gi);
    if (gainMatch) {
      for (const m of gainMatch) {
        const val = parseInt(m.match(/\d+/)![0]);
        score += val * 1.0;
      }
    }
  }

  // LÍZNI
  const drawMatch = card.specialRule.match(/LÍZNI\s+(\d+)/i);
  if (drawMatch) score += parseInt(drawMatch[1]) * 1.5;

  // HRAJ ZNOVA
  if (rule.includes('hraj znova')) score += 3.0;

  // Self-damage penalty
  if (rule.includes('sebepoškození')) {
    const selfMatch = card.specialRule.match(/SEBEPOŠKOZENÍ\s+(\d+)/i);
    if (selfMatch) score -= parseInt(selfMatch[1]) * 1.5;
  }

  // Combo bonus
  if (difficulty !== 'easy' && comboCounter >= 1 && lastFactionPlayed && card.faction === lastFactionPlayed && !card.isReaction && (card.faction as string) !== 'neutral') {
    score += 3.0;
  }

  // Subtract cost
  score -= cost * 0.5;

  // Difficulty randomness
  if (difficulty === 'easy') {
    score += (Math.random() * 8 - 4); // -4 to +4
  } else if (difficulty === 'medium') {
    score += (Math.random() * 2 - 1); // -1 to +1
  }
  // Hard: no randomness

  return score;
}

// Main AI decision function
export function getAIDecision(
  ai: PlayerState,
  opponent: PlayerState,
  difficulty: AIDifficulty,
  opponentLastCards: number[] = []
): AIDecision {
  const state = getAIState(ai, opponent);
  const winning = isWinningPosition(opponent);

  const playableCards = ai.hand.map((card, idx) => ({
    card,
    idx,
    playable: canPlayCard(ai, card),
  }));

  const playable = playableCards.filter(c => c.playable);

  // ========================
  // PRIORITY 1: Win the game
  // ========================
  {
    const winCards = playable.filter(c => canCardWin(c.card, ai, opponent));
    if (winCards.length > 0) {
      // Play cheapest winning card
      winCards.sort((a, b) => getEffectiveCost(ai, a.card) - getEffectiveCost(ai, b.card));
      return { action: 'play', cardIndex: winCards[0].idx };
    }

    // Check HRAJ ZNOVA combination (medium+ difficulty)
    if (difficulty !== 'easy') {
      const playAgainCards = playable.filter(c => c.card.specialRule.toLowerCase().includes('hraj znova') && !c.card.isReaction);
      for (const paCard of playAgainCards) {
        const paDmg = estimateCardDamage(paCard.card, ai, opponent);
        // Find a follow-up card that together would kill
        for (const followUp of playable) {
          if (followUp.idx === paCard.idx) continue;
          const fuDmg = estimateCardDamage(followUp.card, ai, opponent);
          if (paDmg + fuDmg >= opponent.tower + opponent.wall) {
            return { action: 'play', cardIndex: paCard.idx };
          }
        }
      }
    }
  }

  // Filter out cards that damage own tower in critical/threatened states
  const safePlayable = (state === 'critical' || state === 'threatened')
    ? playable.filter(c => !damagesOwnTower(c.card))
    : playable;

  // Filter random cards for critical/threatened
  const filteredPlayable = (state === 'critical' || state === 'threatened')
    ? safePlayable.filter(c => !isRandomCard(c.card))
    : safePlayable;

  // ========================
  // PRIORITY 2: Rescue (CRITICAL)
  // ========================
  if (state === 'critical') {
    // 1. Heal tower >= 4
    const healCards = filteredPlayable.filter(c => getHealValue(c.card) >= 4);
    if (healCards.length > 0) {
      healCards.sort((a, b) => getHealValue(b.card) - getHealValue(a.card));
      return { action: 'play', cardIndex: healCards[0].idx };
    }

    // 2. PRŮRAZ card
    const pierceCards = filteredPlayable.filter(c => getPierceValue(c.card) > 0);
    if (pierceCards.length > 0) {
      pierceCards.sort((a, b) => getPierceValue(b.card) - getPierceValue(a.card));
      return { action: 'play', cardIndex: pierceCards[0].idx };
    }

    // 3. Fortify >= 8
    const fortifyCards = filteredPlayable.filter(c => getFortifyValue(c.card) >= 8);
    if (fortifyCards.length > 0) {
      fortifyCards.sort((a, b) => getFortifyValue(b.card) - getFortifyValue(a.card));
      return { action: 'play', cardIndex: fortifyCards[0].idx };
    }

    // 4. Any safe playable card
    if (filteredPlayable.length > 0) {
      return { action: 'play', cardIndex: filteredPlayable[0].idx };
    }
  }

  // ========================
  // PRIORITY 3: Stabilize (THREATENED)
  // ========================
  if (state === 'threatened') {
    // 1. Heal tower
    const healCards = filteredPlayable.filter(c => getHealValue(c.card) > 0);
    if (healCards.length > 0) {
      healCards.sort((a, b) => getHealValue(b.card) - getHealValue(a.card));
      return { action: 'play', cardIndex: healCards[0].idx };
    }

    // 2. Fortify >= 6
    const fortifyCards = filteredPlayable.filter(c => getFortifyValue(c.card) >= 6);
    if (fortifyCards.length > 0) {
      fortifyCards.sort((a, b) => getFortifyValue(b.card) - getFortifyValue(a.card));
      return { action: 'play', cardIndex: fortifyCards[0].idx };
    }

    // 3. Defensive reaction (medium+ difficulty)
    if (difficulty !== 'easy') {
      const defReactions = filteredPlayable.filter(c => isDefensiveReaction(c.card));
      if (defReactions.length > 0) {
        return { action: 'play', cardIndex: defReactions[0].idx };
      }
    }

    // 4. Big attack >= 10
    const bigAttacks = filteredPlayable.filter(c => getAttackValue(c.card) >= 10 || getPierceValue(c.card) >= 10);
    if (bigAttacks.length > 0) {
      bigAttacks.sort((a, b) => (getAttackValue(b.card) + getPierceValue(b.card)) - (getAttackValue(a.card) + getPierceValue(a.card)));
      return { action: 'play', cardIndex: bigAttacks[0].idx };
    }

    // 5. Steal cards
    const stealCards = filteredPlayable.filter(c => c.card.specialRule.toLowerCase().includes('krádež'));
    if (stealCards.length > 0) {
      return { action: 'play', cardIndex: stealCards[0].idx };
    }

    // 6. Any safe card
    if (filteredPlayable.length > 0) {
      return { action: 'play', cardIndex: filteredPlayable[0].idx };
    }
  }

  // ========================
  // PRIORITY 4: Development (STABLE/DOMINANT)
  // ========================
  if (state === 'stable' || state === 'dominant') {
    let candidates = filteredPlayable;

    // Filter symmetric cards
    candidates = candidates.filter(c => {
      if (!isSymmetricCard(c.card)) return true;
      // Only play if we're threatened and opponent is dominant, or score >= 8
      // Symmetric cards are fine in stable/dominant states if score is high enough
      return true; // Let score filter decide
      const score = calculateCardScore(c.card, ai, opponent, difficulty, ai.lastFactionPlayed, ai.comboCounter);
      return score >= 8;
    });

    // Filter sacrifice cards: only if surplus > 12
    candidates = candidates.filter(c => {
      if (!isSacrificeCard(c.card)) return true;
      if (c.card.id === 110) {
        // Poslední modlitba exception - only in critical with big wall
        return false; // Not critical in stable/dominant
      }
      const rule = c.card.specialRule.toLowerCase();
      if (rule.includes('armád')) return ai.army > 12;
      if (rule.includes('surovin') || rule.includes('materiál')) return ai.materials > 12;
      if (rule.includes('víra') || rule.includes('věž')) return ai.faith > 12;
      return true;
    });

    // Filter reactions: offensive only in stable/dominant
    candidates = candidates.filter(c => {
      if (!c.card.isReaction) return true;
      if (isDefensiveReaction(c.card)) return false; // not needed in stable
      if (difficulty === 'easy') return false; // easy doesn't play reactions preventively
      return true;
    });

    // Hard difficulty: adjust weights based on opponent's last cards
    let extraAttackWeight = 0;
    let extraDefenseWeight = 0;
    if (difficulty === 'hard' && opponentLastCards.length >= 2) {
      // Check if opponent played 2+ attack cards
      const attackCards = opponentLastCards.filter(id => {
        const c = ai.hand.find(h => h.id === id) || { effectType: '' };
        return (c as any).effectType === 'attack';
      });
      if (attackCards.length >= 2) {
        extraDefenseWeight = 0.5;
      }
      const incomeCards = opponentLastCards.filter(id => {
        const c = ai.hand.find(h => h.id === id) || { effectType: '' };
        return (c as any).effectType === 'income';
      });
      if (incomeCards.length >= 2) {
        extraAttackWeight = 0.5;
      }
    }

    if (candidates.length > 0) {
      const scored = candidates.map(c => ({
        ...c,
        score: calculateCardScore(c.card, ai, opponent, difficulty, ai.lastFactionPlayed, ai.comboCounter)
          + (c.card.effectType === 'attack' ? extraAttackWeight * getAttackValue(c.card) : 0)
          + (c.card.effectType === 'defense' ? extraDefenseWeight * getFortifyValue(c.card) : 0),
      }));
      scored.sort((a, b) => b.score - a.score);
      return { action: 'play', cardIndex: scored[0].idx };
    }
  }

  // ========================
  // PRIORITY 5: Discard fallback
  // ========================
  if (state === 'critical' || state === 'threatened') {
    // Discard most expensive card
    let maxCost = -1;
    let maxIdx = 0;
    ai.hand.forEach((card, idx) => {
      const cost = getEffectiveCost(ai, card);
      if (cost > maxCost) { maxCost = cost; maxIdx = idx; }
    });
    return { action: 'discard', cardIndex: maxIdx };
  } else {
    // Discard lowest score card
    let minScore = Infinity;
    let minIdx = 0;
    ai.hand.forEach((card, idx) => {
      const score = calculateCardScore(card, ai, opponent, difficulty, ai.lastFactionPlayed, ai.comboCounter);
      if (score < minScore) { minScore = score; minIdx = idx; }
    });
    return { action: 'discard', cardIndex: minIdx };
  }
}

// AI chooses a card to discard when forced (e.g. Vatikánské archivy)
export function getAIDiscardChoice(hand: Card[], ai: PlayerState, opponent: PlayerState, difficulty: AIDifficulty): number {
  let minScore = Infinity;
  let minIdx = 0;
  hand.forEach((card, idx) => {
    const score = calculateCardScore(card, ai, opponent, difficulty, ai.lastFactionPlayed, ai.comboCounter);
    if (score < minScore) { minScore = score; minIdx = idx; }
  });
  return minIdx;
}

// AI chooses which opponent card to discard (spy)
export function getAISpyDiscardChoice(opponentHand: Card[], ai: PlayerState, opponent: PlayerState, difficulty: AIDifficulty): number {
  // Discard opponent's highest score card
  let maxScore = -Infinity;
  let maxIdx = 0;
  opponentHand.forEach((card, idx) => {
    const score = calculateCardScore(card, opponent, ai, difficulty, opponent.lastFactionPlayed, opponent.comboCounter);
    if (score > maxScore) { maxScore = score; maxIdx = idx; }
  });
  return maxIdx;
}

// AI decides on optional payment (Žoldnéři)
export function getAIOptionalPayment(ai: PlayerState, opponent: PlayerState, paymentCost: number): boolean {
  // Pay if we can afford it and it's beneficial
  return ai.materials >= paymentCost + 3; // keep some resources
}

// AI decides whether to use its leader's active ability this turn
export function shouldAIUseLeaderAbility(ai: PlayerState, opponent: PlayerState, difficulty: AIDifficulty): boolean {
  if (!ai.leaderId || ai.leaderAbilityUsed) return false;
  const leader = getLeaderById(ai.leaderId);
  if (!leader) return false;

  // Easy AI: 30% chance to even consider ability, and only in obvious situations
  if (difficulty === 'easy' && Math.random() > 0.3) return false;

  const state = getAIState(ai, opponent);
  const winning = isWinningPosition(opponent);
  const totalResources = ai.materials + ai.faith + ai.army;
  const opponentTotalResources = opponent.materials + opponent.faith + opponent.army;

  switch (leader.id) {
    case 1: { // Caesar - play army card with -12 discount
      const armyCards = ai.hand.filter(c => c.resourceType === 'army');
      if (armyCards.length === 0) return false;
      const bestArmyCost = Math.max(...armyCards.map(c => c.cost));
      // Easy: only if very expensive card and can't afford it normally
      if (difficulty === 'easy') return bestArmyCost >= 12 && ai.army < bestArmyCost;
      // Medium: use when has a good army card worth discounting
      if (difficulty === 'medium') return bestArmyCost >= 8 && (ai.army < bestArmyCost || winning);
      // Hard: maximize value - use with highest cost card, or when it enables a kill
      const bestArmyCard = armyCards.sort((a, b) => b.cost - a.cost)[0];
      const dmg = estimateCardDamage(bestArmyCard, ai, opponent);
      if (dmg >= opponent.tower) return true; // enables lethal
      return bestArmyCost >= 10 || (bestArmyCost >= 6 && state === 'threatened');
    }

    case 2: { // Hadrianus - set wall to materialIncome×3
      const newWall = ai.materialIncome * 3;
      if (difficulty === 'easy') return newWall > ai.wall + 10;
      if (difficulty === 'medium') return newWall > ai.wall + 5;
      // Hard: use when it provides significant wall AND state benefits from it
      return newWall > ai.wall + 3 && (state === 'threatened' || state === 'critical' || newWall >= 15);
    }

    case 3: { // Scipio - reduce opponent income by 1
      // Easy: use randomly when stable
      if (difficulty === 'easy') return state === 'dominant';
      // Medium: use when stable/dominant and opponent has good income
      if (difficulty === 'medium') {
        const maxOppIncome = Math.max(opponent.materialIncome, opponent.faithIncome, opponent.armyIncome);
        return maxOppIncome >= 3 && (state === 'stable' || state === 'dominant');
      }
      // Hard: use early to maximize long-term impact, target opponent's key income
      const maxOppIncome = Math.max(opponent.materialIncome, opponent.faithIncome, opponent.armyIncome);
      return maxOppIncome >= 3 || (state !== 'critical' && opponent.tower >= 15);
    }

    case 4: { // Hermann - sacrifice 10 faith → +15 wall +5 tower
      if (ai.faith < 10) return false;
      if (difficulty === 'easy') return state === 'critical' && ai.faith >= 12;
      if (difficulty === 'medium') return state === 'critical' || (state === 'threatened' && ai.wall < 5);
      // Hard: also use preemptively when wall is low or to push tower toward 50
      return state === 'critical' || state === 'threatened' || ai.wall < 5 || (ai.tower >= 40 && ai.tower + 5 >= 50);
    }

    case 5: { // Konrád - sacrifice all faith, attack wall (max 20)
      const dmg = Math.min(ai.faith, 20);
      if (dmg < 5) return false;
      if (difficulty === 'easy') return dmg >= 15 && opponent.wall <= 5;
      if (difficulty === 'medium') return dmg >= 10 && (opponent.tower <= 15 || state === 'dominant');
      // Hard: calculate if the wall damage + overflow kills or puts opponent in critical
      const overflow = Math.max(0, dmg - opponent.wall);
      const effectiveTowerDmg = overflow;
      if (opponent.tower - effectiveTowerDmg <= 0) return true; // lethal!
      return dmg >= 8 && (winning || state === 'dominant' || opponent.wall >= 10);
    }

    case 6: { // Hedvika - heal tower by faithIncome×3
      const heal = ai.faithIncome * 3;
      if (difficulty === 'easy') return ai.tower <= 8 && heal >= 6;
      if (difficulty === 'medium') return ai.tower <= 12 && heal >= 4;
      // Hard: use optimally - when heal value is high relative to missing HP
      const missingHp = 50 - ai.tower;
      return (ai.tower <= 15 && heal >= 3) || (heal >= missingHp * 0.5 && ai.tower < 30);
    }

    case 7: { // Alexander VI - spy & steal
      if (opponent.hand.length < 2) return false;
      if (difficulty === 'easy') return state === 'dominant' && opponent.hand.length >= 4;
      if (difficulty === 'medium') return state === 'stable' || state === 'dominant';
      // Hard: almost always use it, except in critical (need to defend first)
      return state !== 'critical';
    }

    case 8: { // Cesare Borgia - steal 8 mat + 8 faith, opponent discards 1
      const stealValue = Math.min(opponent.materials, 8) + Math.min(opponent.faith, 8);
      if (difficulty === 'easy') return stealValue >= 12 && state !== 'critical';
      if (difficulty === 'medium') return stealValue >= 8 && state !== 'critical';
      // Hard: use when it cripples opponent or when we're in good position
      return stealValue >= 5 || (state === 'dominant' && opponent.hand.length >= 3);
    }

    case 9: { // Kateřina - copy income from opponent discard
      const incomeCards = opponent.discard.filter(c => c.effectType === 'income');
      if (incomeCards.length === 0) return false;
      const bestValue = Math.max(...incomeCards.map(c => c.effectValue));
      if (difficulty === 'easy') return bestValue >= 3;
      if (difficulty === 'medium') return bestValue >= 2;
      // Hard: use even for +1 if it's early, or wait for better card in discard
      return bestValue >= 1 && (bestValue >= 2 || opponent.discard.length >= 8);
    }

    case 10: { // Leonardo - reveal top 5, pick 1
      if (ai.deck.length < 3) return false;
      if (difficulty === 'easy') return ai.deck.length >= 8;
      if (difficulty === 'medium') return ai.deck.length >= 5;
      // Hard: use when we need a specific card type (e.g., attack when winning, heal when threatened)
      return ai.deck.length >= 3;
    }

    case 11: { // Roger Bacon - play top card free
      if (ai.deck.length === 0) return false;
      if (difficulty === 'easy') return state === 'stable' || state === 'dominant';
      if (difficulty === 'medium') return state !== 'critical';
      // Hard: almost always beneficial (free card), except when we absolutely need a specific play
      return true;
    }

    case 12: { // Hildegarda - all incomes below 3 → set to 3
      const lowIncomes = [ai.materialIncome, ai.faithIncome, ai.armyIncome].filter(i => i < 3).length;
      if (lowIncomes === 0) return false;
      if (difficulty === 'easy') return lowIncomes >= 2;
      if (difficulty === 'medium') return lowIncomes >= 1;
      // Hard: use early for maximum benefit, even with just 1 low income
      return true;
    }

    default:
      return false;
  }
}

// AI resolves a leader ability interaction choice
export function resolveAILeaderAbility(
  ai: PlayerState,
  opponent: PlayerState,
  difficulty: AIDifficulty
): { player: PlayerState; opponent: PlayerState; autoPlayCard?: Card } {
  if (!ai.leaderId) return { player: ai, opponent };
  const leader = getLeaderById(ai.leaderId);
  if (!leader) return { player: ai, opponent };

  const ls = {
    leaderId: ai.leaderId,
    abilityUsed: ai.leaderAbilityUsed || false,
    passiveStacks: ai.leaderPassiveStacks || 0,
    wallAtTurnStart: ai.leaderWallAtTurnStart || 0,
  };

  const result = useLeaderAbility({ ...ai }, { ...opponent }, ls);
  let p = { ...result.player, leaderAbilityUsed: true, leaderPassiveStacks: result.leaderState.passiveStacks };
  let o = { ...result.opponent };

  if (!result.needsInteraction) {
    return { player: p, opponent: o };
  }

  // Resolve interactions for AI
  const interaction = result.needsInteraction;

  switch (interaction.type) {
    case 'choose_army_card_discount': { // Caesar
      const armyCards = p.hand
        .map((c, idx) => ({ card: c, idx }))
        .filter(x => x.card.resourceType === 'army');
      if (armyCards.length > 0) {
        if (difficulty === 'hard') {
          // Hard: pick card that maximizes damage or has best score
          const scored = armyCards.map(x => ({
            ...x,
            score: estimateCardDamage(x.card, p, o) + calculateCardScore(x.card, p, o, difficulty, p.lastFactionPlayed, p.comboCounter),
          }));
          scored.sort((a, b) => b.score - a.score);
          const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: scored[0].idx });
          return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent, autoPlayCard: resolved.autoPlayCard };
        } else {
          // Easy/Medium: pick highest cost army card
          armyCards.sort((a, b) => b.card.cost - a.card.cost);
          const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: armyCards[0].idx });
          return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent, autoPlayCard: resolved.autoPlayCard };
        }
      }
      break;
    }
    case 'choose_resource': { // Scipio
      let resource = 'materials';
      if (difficulty === 'hard') {
        // Hard: target the resource type the opponent relies on most (based on their hand)
        const oppHandByResource = { materials: 0, faith: 0, army: 0 };
        o.hand.forEach(c => { oppHandByResource[c.resourceType]++; });
        // Weight by income AND hand composition
        const matScore = o.materialIncome * 2 + oppHandByResource.materials;
        const faithScore = o.faithIncome * 2 + oppHandByResource.faith;
        const armyScore = o.armyIncome * 2 + oppHandByResource.army;
        if (faithScore >= matScore && faithScore >= armyScore && o.faithIncome > 1) resource = 'faith';
        else if (armyScore >= matScore && armyScore >= faithScore && o.armyIncome > 1) resource = 'army';
        else if (o.materialIncome > 1) resource = 'materials';
        else if (o.faithIncome > 1) resource = 'faith';
        else resource = 'army';
      } else {
        // Easy/Medium: reduce opponent's highest income
        let maxIncome = o.materialIncome;
        if (o.faithIncome > maxIncome) { maxIncome = o.faithIncome; resource = 'faith'; }
        if (o.armyIncome > maxIncome) { resource = 'army'; }
      }
      const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { resource });
      return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent };
    }
    case 'spy_choose_discard_and_steal': { // Alexander VI
      if (interaction.cards && interaction.cards.length >= 2) {
        // Discard opponent's best card, steal second best
        const scored = interaction.cards.map((c, idx) => ({
          card: c, idx,
          score: calculateCardScore(c, o, p, difficulty, o.lastFactionPlayed, o.comboCounter),
        }));
        scored.sort((a, b) => b.score - a.score);
        const discardIdx = scored[0].idx;
        const stealIdx = scored.length > 1 ? scored[1].idx : scored[0].idx;
        if (discardIdx !== stealIdx) {
          const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: discardIdx, secondCardIndex: stealIdx });
          return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent };
        }
      }
      break;
    }
    case 'choose_card_from_hand': { // Cesare - opponent discards (AI is using ability, so opponent = human player discards)
      // AI picks the best card from opponent's hand to discard
      if (interaction.cards && interaction.cards.length > 0) {
        const bestIdx = getAISpyDiscardChoice(interaction.cards, p, o, difficulty);
        const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: bestIdx });
        return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent };
      }
      break;
    }
    case 'choose_card_from_discard': { // Kateřina
      if (interaction.cards && interaction.cards.length > 0) {
        // Pick the income card with highest effect value
        let bestIdx = 0;
        let bestVal = 0;
        interaction.cards.forEach((c, idx) => {
          if (c.effectValue > bestVal) { bestVal = c.effectValue; bestIdx = idx; }
        });
        const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: bestIdx });
        return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent };
      }
      break;
    }
    case 'choose_card_from_revealed': { // Leonardo or Roger Bacon
      if (interaction.cards && interaction.cards.length > 0) {
        if (ai.leaderId === 11) {
          // Roger Bacon - auto-play (card 0)
          const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: 0 });
          return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent, autoPlayCard: resolved.autoPlayCard };
        } else {
          // Leonardo - pick best card
          const scored = interaction.cards.map((c, idx) => ({
            idx, score: calculateCardScore(c, p, o, difficulty, p.lastFactionPlayed, p.comboCounter),
          }));
          scored.sort((a, b) => b.score - a.score);
          const resolved = resolveAbilityInteraction(ai.leaderId!, p, o, result.leaderState, { cardIndex: scored[0].idx });
          return { player: { ...resolved.player, leaderAbilityUsed: true }, opponent: resolved.opponent };
        }
      }
      break;
    }
  }

  return { player: p, opponent: o };
}
