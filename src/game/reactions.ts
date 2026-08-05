import { Card, PlayerState } from './types';
import { dealDamage } from './gameLogic';

/**
 * Pure trap (reaction) resolution logic.
 *
 * Terminology:
 * - `player`  = the ATTACKER, i.e. the player who just played the card
 * - `opponent` = the DEFENDER, i.e. the owner of the face-down traps
 *
 * Traps always belong to the defender and their positive effects must always
 * be applied to the defender (`opponent`), never to the attacker.
 */

export interface PreReactionResult {
  player: PlayerState;
  opponent: PlayerState;
  triggered: Card | null;
  cancelAttack: boolean;
  redirectToWall: boolean;
}

export interface PostReactionResult {
  player: PlayerState;
  opponent: PlayerState;
  triggered: Card | null;
  grantPlayAgain: boolean;
}

/** Damage that respects an active tower block (Relikvie Svatých / Zvedací most). */
export function dmgRespectBlock(
  target: PlayerState,
  amount: number,
  ignoreWall: boolean,
  blocked: boolean
): PlayerState {
  if (!blocked) return dealDamage(target, amount, ignoreWall);
  const towerBefore = target.tower;
  const r = dealDamage(target, amount, false);
  r.tower = towerBefore;
  return r;
}

/**
 * Karta bez klíčových slov ÚTOK, PRŮRAZ, POSÍLENÍ a LÉČENÍ
 * (tj. nebojová/nedefenzivní karta) — spouštěč Božího hněvu (609).
 */
export function hasNoCombatKeyword(card: Card): boolean {
  if (card.effectType === 'attack' || card.effectType === 'defense') return false;
  const rule = (card.specialRule || '').toLowerCase();
  return !['útok', 'průraz', 'posílení', 'léčení'].some(k => rule.includes(k));
}

/** BEFORE-effect traps: may cancel or redirect the incoming card effect. */
export function checkPreReactions(
  playedCard: Card,
  player: PlayerState,
  opponent: PlayerState,
  attackerTowerBlocked: boolean = false
): PreReactionResult {
  let p = { ...player };
  const o = { ...opponent, reactions: [...opponent.reactions], discard: [...opponent.discard] };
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
        if (shouldTrigger) {
          cancelAttack = true;
          p = dmgRespectBlock(p, 3, false, attackerTowerBlocked);
        }
        break;
      case 603:
        shouldTrigger = playedCard.resourceType === 'faith' && playedCard.effectType === 'attack';
        if (shouldTrigger) {
          cancelAttack = true;
          p = dmgRespectBlock(p, playedCard.effectValue, false, attackerTowerBlocked);
        }
        break;
      case 606:
        shouldTrigger = playedCard.effectType === 'attack' && playedCard.effectValue > 10;
        if (shouldTrigger) {
          cancelAttack = true;
          const stolen = p.army;
          p.army = 0;
          o.army += stolen;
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

  return { player: p, opponent: o, triggered, cancelAttack, redirectToWall };
}

/** AFTER-effect traps: react to the resolved state of the board. */
export function checkPostReactions(
  playedCard: Card,
  player: PlayerState,
  opponent: PlayerState,
  attackerTowerBlocked: boolean = false
): PostReactionResult {
  let p = { ...player };
  let o = { ...opponent, reactions: [...opponent.reactions], discard: [...opponent.discard] };
  let triggered: Card | null = null;
  let grantPlayAgain = false;

  for (let i = o.reactions.length - 1; i >= 0; i--) {
    const reaction = o.reactions[i];
    let shouldTrigger = false;

    switch (reaction.id) {
      case 604:
        shouldTrigger = o.tower > 0 && o.tower < 10;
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
        if (shouldTrigger) {
          o.army += 5;
          o.materials += 5;
        }
        break;
      case 609:
        shouldTrigger = playedCard.effectType === 'special';
        if (shouldTrigger) {
          p = dmgRespectBlock(p, 7, false, attackerTowerBlocked);
          const oReactions = o.reactions;
          const oDiscard = o.discard;
          o = { ...dealDamage(o, 7, false), reactions: oReactions, discard: oDiscard };
        }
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
      o.reactions = o.reactions.filter((_, idx) => idx !== i);
      o.discard = [...o.discard, reaction];
      break;
    }
  }

  return { player: p, opponent: o, triggered, grantPlayAgain };
}
