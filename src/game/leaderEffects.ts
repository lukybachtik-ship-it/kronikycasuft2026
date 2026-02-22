import { PlayerState, Card } from './types';
import { LeaderState, getLeaderById } from './leaders';
import { dealDamage, drawCards, getEffectiveCost } from './gameLogic';

/**
 * Apply leader passive effects triggered at turn start (tah_start).
 * Called AFTER income is applied, at the beginning of the player's turn.
 */
export function applyTurnStartPassive(
  player: PlayerState,
  opponent: PlayerState,
  leaderState: LeaderState
): { player: PlayerState; opponent: PlayerState; leaderState: LeaderState; revealTopCard?: Card | null } {
  const leader = getLeaderById(leaderState.leaderId);
  if (!leader || leader.passive.trigger !== 'tah_start') {
    return { player, opponent, leaderState };
  }

  let p = { ...player };
  let ls = { ...leaderState };
  let revealTopCard: Card | null = null;

  switch (leader.id) {
    case 4: { // Hermann von Salza - faith thresholds
      const thresholds = [15, 20, 25];
      let newStacks = 0;
      for (const t of thresholds) {
        if (p.faith >= t) newStacks++;
      }
      const bonus = Math.min(newStacks, 3) - ls.passiveStacks;
      if (bonus > 0) {
        p.faithIncome += bonus;
        ls.passiveStacks = Math.min(newStacks, 3);
      }
      break;
    }
    case 6: // Hedvika Slezská - tower < 15 → +2 faith
      if (p.tower < 15) {
        p.faith += 2;
      }
      break;
    case 7: // Alexander VI - reveal top card of opponent deck
      if (opponent.deck.length > 0) {
        revealTopCard = opponent.deck[0];
      }
      break;
    case 12: { // Hildegarda - +2 to resource with lowest income
      const minIncome = Math.min(p.materialIncome, p.faithIncome, p.armyIncome);
      if (p.materialIncome === minIncome) p.materials += 2;
      else if (p.faithIncome === minIncome) p.faith += 2;
      else p.army += 2;
      break;
    }
  }

  return { player: p, opponent, leaderState: ls, revealTopCard };
}

/**
 * Apply leader passive effects triggered when a card is played (karta_zahrana).
 * Returns modified player/opponent and any bonus damage to apply.
 */
export function applyCardPlayedPassive(
  player: PlayerState,
  opponent: PlayerState,
  leaderState: LeaderState,
  card: Card
): { player: PlayerState; opponent: PlayerState; leaderState: LeaderState; bonusDamage: number; extraDraw: number } {
  const leader = getLeaderById(leaderState.leaderId);
  if (!leader || leader.passive.trigger !== 'karta_zahrana') {
    return { player, opponent, leaderState, bonusDamage: 0, extraDraw: 0 };
  }

  let p = { ...player };
  let o = { ...opponent };
  let ls = { ...leaderState };
  let bonusDamage = 0;
  let extraDraw = 0;

  switch (leader.id) {
    case 1: // Caesar - army > opponent army AND army card attack → +2 dmg
      if (p.army > o.army && card.resourceType === 'army' && card.effectType === 'attack') {
        bonusDamage = 2;
      }
      break;
    case 3: // Scipio - army cards cost >= 10 → -2 cost (handled in getEffectiveCost override)
      // This is handled in the cost calculation, not here
      break;
    case 5: // Konrád - card with OBĚŤ keyword → +1 faith income (max 2)
      if (card.specialRule.includes('Oběť') || card.specialRule.includes('oběť') || card.specialRule.includes('OBĚŤ') || card.name.toLowerCase().includes('oběť')) {
        if (ls.passiveStacks < 2) {
          p.faithIncome += 1;
          ls.passiveStacks += 1;
        }
      }
      break;
    case 8: // Cesare Borgia - KRÁDEŽ card → +2 wall damage to opponent
      if (card.specialRule.toLowerCase().includes('ukrad') || card.specialRule.toLowerCase().includes('krádež')) {
        o.wall = Math.max(0, o.wall - 2);
      }
      break;
    case 10: // Leonardo - HRAJ ZNOVA card → draw 1 extra
      if (card.specialRule.toLowerCase().includes('hraj znova') || card.specialRule.toLowerCase().includes('play again')) {
        extraDraw = 1;
      }
      break;
    case 11: { // Roger Bacon - card cost > 10 → 3 dmg to opponent wall
      const cost = getEffectiveCost(p, card);
      if (cost > 10) {
        o.wall = Math.max(0, o.wall - 3);
      }
      break;
    }
  }

  return { player: p, opponent: o, leaderState: ls, bonusDamage, extraDraw };
}

/**
 * Apply leader passive triggered at end of turn (konec_tahu).
 */
export function applyEndTurnPassive(
  player: PlayerState,
  leaderState: LeaderState,
  wallAtTurnStart: number
): { player: PlayerState; leaderState: LeaderState } {
  const leader = getLeaderById(leaderState.leaderId);
  if (!leader || leader.passive.trigger !== 'konec_tahu') {
    return { player, leaderState };
  }

  let p = { ...player };
  let ls = { ...leaderState };

  switch (leader.id) {
    case 2: // Hadrianus - wall not damaged → +1 material income (max 3)
      if (p.wall >= wallAtTurnStart && ls.passiveStacks < 3) {
        p.materialIncome += 1;
        ls.passiveStacks += 1;
      }
      break;
  }

  return { player: p, leaderState: ls };
}

/**
 * Apply passive triggered when opponent plays a card (souperova_karta_zahrana).
 */
export function applyOpponentCardPassive(
  player: PlayerState,
  leaderState: LeaderState,
  opponentCard: Card
): { player: PlayerState; leaderState: LeaderState } {
  const leader = getLeaderById(leaderState.leaderId);
  if (!leader || leader.passive.trigger !== 'souperova_karta_zahrana') {
    return { player, leaderState };
  }

  let p = { ...player };

  switch (leader.id) {
    case 9: // Kateřina - opponent plays PŘÍJEM card → +1 faith
      if (opponentCard.effectType === 'income' || opponentCard.specialRule.toLowerCase().includes('příjem')) {
        p.faith += 1;
      }
      break;
  }

  return { player: p, leaderState };
}

/**
 * Get the leader cost discount for Scipio (id 3).
 */
export function getLeaderCostDiscount(leaderState: LeaderState | undefined, card: Card, player: PlayerState): number {
  if (!leaderState) return 0;
  const leader = getLeaderById(leaderState.leaderId);
  if (!leader) return 0;

  // Scipio: army cards with cost >= 10 cost 2 less
  if (leader.id === 3 && card.resourceType === 'army' && card.cost >= 10) {
    return 2;
  }

  // Caesar ability active discount (handled separately in ability use)
  return 0;
}

// ========== ACTIVE ABILITIES ==========

export interface AbilityResult {
  player: PlayerState;
  opponent: PlayerState;
  leaderState: LeaderState;
  needsInteraction?: {
    type: 'choose_resource' | 'choose_card_from_discard' | 'choose_card_from_hand' | 'choose_card_from_revealed' | 'spy_choose_discard_and_steal' | 'choose_army_card_discount';
    description: string;
    cards?: Card[];
    resources?: string[];
  };
}

/**
 * Use the leader's active ability. Returns the result or a pending interaction.
 * Some abilities need player interaction (choose resource, choose card, etc.)
 */
export function useLeaderAbility(
  player: PlayerState,
  opponent: PlayerState,
  leaderState: LeaderState
): AbilityResult {
  if (leaderState.abilityUsed) {
    return { player, opponent, leaderState };
  }

  const leader = getLeaderById(leaderState.leaderId);
  if (!leader) return { player, opponent, leaderState };

  let p = { ...player };
  let o = { ...opponent };
  let ls = { ...leaderState, abilityUsed: true };

  switch (leader.id) {
    case 1: // Caesar - play any army card with -12 discount
      // Needs interaction: choose an army card from hand
      return {
        player: p, opponent: o, leaderState: ls,
        needsInteraction: {
          type: 'choose_army_card_discount',
          description: 'Diktátorský edikt: Vyber kartu typu Armáda — bude stát o 12 méně.',
          cards: p.hand.filter(c => c.resourceType === 'army'),
        },
      };

    case 2: // Hadrianus - set wall to materialIncome × 3
      p.wall = p.materialIncome * 3;
      break;

    case 3: // Scipio - reduce one opponent income by 1 (min 1)
      return {
        player: p, opponent: o, leaderState: ls,
        needsInteraction: {
          type: 'choose_resource',
          description: 'Obklíčení: Vyber soupeřův příjem ke snížení o 1.',
          resources: ['materials', 'faith', 'army'],
        },
      };

    case 4: // Hermann - sacrifice 10 faith, +15 wall, +5 tower
      if (p.faith >= 10) {
        p.faith -= 10;
        p.wall += 15;
        p.tower += 5;
      } else {
        ls.abilityUsed = false; // Can't use
      }
      break;

    case 5: { // Konrád - sacrifice all faith, attack opponent wall (max 20)
      const dmg = Math.min(p.faith, 20);
      p.faith = 0;
      o = dealDamage(o, dmg, false);
      break;
    }

    case 6: // Hedvika - heal tower by faithIncome × 3
      p.tower += p.faithIncome * 3;
      break;

    case 7: // Alexander VI - spy on opponent hand, discard 1, steal 1
      return {
        player: p, opponent: o, leaderState: ls,
        needsInteraction: {
          type: 'spy_choose_discard_and_steal',
          description: 'Vatikánský inkvizitor: Vyber jednu kartu k zahození a jednu k ukradení.',
          cards: [...o.hand],
        },
      };

    case 8: { // Cesare Borgia - steal 8 materials + 8 faith, opponent discards 1
      const stolenMat = Math.min(o.materials, 8);
      const stolenFaith = Math.min(o.faith, 8);
      p.materials += stolenMat;
      o.materials -= stolenMat;
      p.faith += stolenFaith;
      o.faith -= stolenFaith;
      // Opponent must discard 1 card
      return {
        player: p, opponent: o, leaderState: ls,
        needsInteraction: {
          type: 'choose_card_from_hand',
          description: 'Borgijský úder: Soupeř musí zahodit 1 kartu.',
          cards: [...o.hand],
        },
      };
    }

    case 9: // Kateřina - copy income effect from opponent discard
      return {
        player: p, opponent: o, leaderState: ls,
        needsInteraction: {
          type: 'choose_card_from_discard',
          description: 'Medicejský monopol: Vyber kartu ze soupeřova odkladiště pro kopírování příjmu.',
          cards: o.discard.filter(c => c.effectType === 'income'),
        },
      };

    case 10: { // Leonardo - reveal top 5, pick 1
      const revealed = p.deck.slice(0, 5);
      return {
        player: p, opponent: o, leaderState: ls,
        needsInteraction: {
          type: 'choose_card_from_revealed',
          description: 'Geniální předvídavost: Vyber jednu kartu z odhalených.',
          cards: revealed,
        },
      };
    }

    case 11: { // Roger Bacon - play top card for free
      if (p.deck.length > 0) {
        const topCard = p.deck[0];
        p.deck = p.deck.slice(1);
        // The card effect will be applied by the caller
        p.hand = [...p.hand, topCard];
        // Return info about which card to auto-play
        return {
          player: p, opponent: o, leaderState: ls,
          needsInteraction: {
            type: 'choose_card_from_revealed',
            description: `Nekontrolovaný experiment: ${topCard.name} bude zahrána zdarma!`,
            cards: [topCard],
          },
        };
      }
      break;
    }

    case 12: // Hildegarda - all incomes below 3 → set to 3
      if (p.materialIncome < 3) p.materialIncome = 3;
      if (p.faithIncome < 3) p.faithIncome = 3;
      if (p.armyIncome < 3) p.armyIncome = 3;
      break;
  }

  return { player: p, opponent: o, leaderState: ls };
}

/**
 * Resolve a leader ability interaction.
 */
export function resolveAbilityInteraction(
  leaderId: number,
  player: PlayerState,
  opponent: PlayerState,
  leaderState: LeaderState,
  choice: { cardIndex?: number; secondCardIndex?: number; resource?: string }
): { player: PlayerState; opponent: PlayerState; leaderState: LeaderState; autoPlayCard?: Card } {
  let p = { ...player, hand: [...player.hand], deck: [...player.deck], discard: [...player.discard] };
  let o = { ...opponent, hand: [...opponent.hand], discard: [...opponent.discard] };

  switch (leaderId) {
    case 1: { // Caesar - play army card with -12 discount
      if (choice.cardIndex !== undefined && p.hand[choice.cardIndex]) {
        const card = p.hand[choice.cardIndex];
        const discountedCost = Math.max(0, card.cost - 12);
        if (card.resourceType === 'army' && p.army >= discountedCost) {
          p.army -= discountedCost;
          // Return the card for auto-play (effect application)
          return { player: p, opponent: o, leaderState, autoPlayCard: card };
        }
      }
      break;
    }
    case 3: { // Scipio - reduce opponent income
      if (choice.resource === 'materials' && o.materialIncome > 1) o.materialIncome -= 1;
      else if (choice.resource === 'faith' && o.faithIncome > 1) o.faithIncome -= 1;
      else if (choice.resource === 'army' && o.armyIncome > 1) o.armyIncome -= 1;
      break;
    }
    case 7: { // Alexander VI - discard 1 from opponent hand, steal 1
      if (choice.cardIndex !== undefined && choice.secondCardIndex !== undefined) {
        const discardIdx = choice.cardIndex;
        const stealIdx = choice.secondCardIndex;
        // Steal first (higher index first to avoid shifting)
        if (stealIdx > discardIdx) {
          const stolen = o.hand.splice(stealIdx, 1)[0];
          const discarded = o.hand.splice(discardIdx, 1)[0];
          if (stolen) p.hand.push(stolen);
          if (discarded) o.discard.push(discarded);
        } else {
          const discarded = o.hand.splice(discardIdx, 1)[0];
          const stolen = o.hand.splice(stealIdx, 1)[0];
          if (stolen) p.hand.push(stolen);
          if (discarded) o.discard.push(discarded);
        }
      }
      break;
    }
    case 8: { // Cesare - opponent discards 1
      if (choice.cardIndex !== undefined && o.hand[choice.cardIndex]) {
        const [removed] = o.hand.splice(choice.cardIndex, 1);
        if (removed) o.discard.push(removed);
      }
      break;
    }
    case 9: { // Kateřina - copy income from opponent discard card
      const incomeCards = o.discard.filter(c => c.effectType === 'income');
      if (choice.cardIndex !== undefined && incomeCards[choice.cardIndex]) {
        const card = incomeCards[choice.cardIndex];
        // Copy the income effect permanently
        if (card.target === 'Příjem Surovin' || card.target.toLowerCase().includes('suroviny')) {
          p.materialIncome += card.effectValue;
        } else if (card.target === 'Příjem Víry' || card.target.toLowerCase().includes('víry') || card.target.toLowerCase().includes('víra')) {
          p.faithIncome += card.effectValue;
        } else if (card.target === 'Příjem Armády' || card.target.toLowerCase().includes('armád')) {
          p.armyIncome += card.effectValue;
        } else {
          // Generic: add 1 to all
          p.materialIncome += 1;
          p.faithIncome += 1;
          p.armyIncome += 1;
        }
      }
      break;
    }
    case 10: { // Leonardo - pick 1 from top 5
      if (choice.cardIndex !== undefined) {
        const revealed = p.deck.slice(0, 5);
        if (revealed[choice.cardIndex]) {
          const chosen = revealed[choice.cardIndex];
          p.hand.push(chosen);
          // Remove from deck and shuffle rest back
          const remaining = [...revealed.slice(0, choice.cardIndex), ...revealed.slice(choice.cardIndex + 1)];
          p.deck = [...remaining.sort(() => Math.random() - 0.5), ...p.deck.slice(5)];
        }
      }
      break;
    }
    case 11: { // Roger Bacon - auto-play top card (already added to hand)
      // The card was already added to hand in useLeaderAbility
      // Caller should auto-play it
      if (p.hand.length > 0) {
        const card = p.hand[p.hand.length - 1];
        return { player: p, opponent: o, leaderState, autoPlayCard: card };
      }
      break;
    }
  }

  return { player: p, opponent: o, leaderState };
}
