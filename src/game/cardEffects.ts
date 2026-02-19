import { dealDamage } from './gameLogic';
import { WIN_TOWER } from './types';

export interface CardEffectInput {
  id: number;
  effectType: string;
  effectValue: number;
  target: string;
  specialRule: string;
  resourceType: string;
}

export interface EffectFlags {
  halfDamage?: boolean;
  cannotAttackTower?: boolean;
  towerImmuneFaith?: boolean;
}

export interface SetFlags {
  cannotAttackTower: boolean;
  halfDamage: boolean;
  towerImmuneFaith: boolean;
  skipOpponent: number;
  towerMinimum1: boolean;
  clearNegativeEffects: boolean;
}

export interface CardEffectResult {
  player: any;
  opponent: any;
  playAgain: boolean;
  drawExtra: number;
  skipTurnsToAdd: number;
  opponentDrawToHand: boolean;
  setFlags: SetFlags;
}

export function applyCardEffect(
  card: CardEffectInput,
  player: any,
  opponent: any,
  cancelAttack: boolean = false,
  flags: EffectFlags = {}
): CardEffectResult {
  let p = { ...player, hand: [...(player.hand || [])], deck: [...(player.deck || [])], discard: [...(player.discard || [])] };
  let o = { ...opponent, hand: [...(opponent.hand || [])], deck: [...(opponent.deck || [])], discard: [...(opponent.discard || [])] };
  let playAgain = false;
  let drawExtra = 0;
  let skipTurnsToAdd = 0;
  let opponentDrawToHand = false;
  const setFlags: SetFlags = { cannotAttackTower: false, halfDamage: false, towerImmuneFaith: false, skipOpponent: 0, towerMinimum1: false, clearNegativeEffects: false };

  const rule = card.specialRule.toLowerCase();
  // Don't auto-set playAgain for conditional cards
  if (rule.includes('hraj znova') && card.id !== 515 && card.id !== 102) playAgain = true;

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
      // Úder Archanděla (102): play again only if tower > 20
      if (card.id === 102 && p.tower > 20) playAgain = true;

      // Overflow cards: if wall destroyed, rest goes to tower
      if (card.id === 3 || card.id === 301 || card.id === 303) {
        const wallDmg = Math.min(o.wall, dmg);
        o.wall -= wallDmg;
        const overflow = dmg - wallDmg;
        if (overflow > 0) {
          o.tower = Math.max(0, o.tower - overflow);
        }
      } else if (card.id === 501) {
        const wallDmg = o.wall;
        o.wall = 0;
        const overflow = dmg - wallDmg;
        if (overflow > 0) {
          o.tower = Math.max(0, o.tower - overflow);
        }
      } else if (card.id === 105) {
        // Křížová výprava: split damage - wall and tower separately
        const wallDmg = Math.min(o.wall, dmg);
        o.wall -= wallDmg;
        const towerDmg = dmg - wallDmg;
        if (towerDmg > 0) o.tower = Math.max(0, o.tower - towerDmg);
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
      if (card.id === 502) { o.tower = Math.max(0, o.tower - 8); p.tower = Math.max(0, p.tower - 8); p.materialIncome = Math.max(1, p.materialIncome - 1); p.faithIncome = Math.max(1, p.faithIncome - 1); p.armyIncome = Math.max(1, p.armyIncome - 1); o.materialIncome = Math.max(1, o.materialIncome - 1); o.faithIncome = Math.max(1, o.faithIncome - 1); o.armyIncome = Math.max(1, o.armyIncome - 1); }
      if (card.id === 501) { p.materialIncome = 0; p.faithIncome = 0; p.armyIncome = 0; }
      if (card.id === 514) p.armyIncome += 1;
      if (card.id === 522) o.armyIncome = Math.max(1, o.armyIncome - 1);
      if (card.id === 524 && o.army === 0) { o = dealDamage(o, dmg, true); }
      if (card.id === 418) p.army -= 5;
      if (card.id === 512) { const stolen = Math.min(o.materials, 3); o.materials -= stolen; p.materials += 1; }
      if (card.id === 518) { o.materialIncome = Math.max(1, o.materialIncome - 1); o.faithIncome = Math.max(1, o.faithIncome - 1); o.armyIncome = Math.max(1, o.armyIncome - 1); }
      if (card.id === 208 && o.wall > 0) p.materials += 5;
      if (card.id === 526 && o.wall <= 0) setFlags.skipOpponent = 1;
      if (card.id === 216) {
        const steal = 2;
        p.materialIncome += steal; o.materialIncome = Math.max(1, o.materialIncome - steal);
        p.faithIncome += steal; o.faithIncome = Math.max(1, o.faithIncome - steal);
        p.armyIncome += steal; o.armyIncome = Math.max(1, o.armyIncome - steal);
      }
      break;
    }

    case 'defense': {
      if (card.target === 'Věž') {
        let heal = card.effectValue;
        if (card.id === 106 && p.tower < 10) heal = 16;
        if (card.id === 115 && p.tower < 15) heal += 3;
        if (card.id === 202) {
          p.tower += heal;
          setFlags.towerMinimum1 = true;
        } else {
          p.tower += heal;
        }
      } else {
        p.wall += card.effectValue;
      }
      if (card.id === 511) p.materialIncome += 1;
      if (card.id === 517) p.materialIncome += 1;
      if (card.id === 416) p.materialIncome += 2;
      if (card.id === 308) setFlags.towerImmuneFaith = true;
      if (card.id === 519) setFlags.halfDamage = true;
      if (card.id === 314) {
        setFlags.clearNegativeEffects = true;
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
      if (card.id === 516) { p.faithIncome += 1; }
      if (card.id === 521 && p.wall > 15) p.materials += 5;
      if (card.id === 108) { setFlags.cannotAttackTower = true; }
      // 216 is effectType 'attack', handled in attack side effects
      if (card.id === 415 && p.wall <= 10) {
        p.materialIncome -= card.effectValue;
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
      if (card.id === 505) { if (p.tower <= 3) { p.tower = WIN_TOWER; } else { p.tower += 15; p.wall += 10; } }
      if (card.id === 513) { p.wall = Math.max(0, p.wall - 5); o.wall = Math.max(0, o.wall - 5); }
      if (card.id === 528) { p.tower = 20; p.wall = 10; o.tower = 20; o.wall = 10; }
      if (card.id === 409) { p.wall += 10; o.wall += 10; p.materials += 5; o.materials += 5; }
      // Stará mapa (515): draw a card, if it's defense type, play again
      if (card.id === 515) {
        if (p.deck.length > 0) {
          const topCard = p.deck[0];
          if (topCard.effectType === 'defense') playAgain = true;
        }
      }
      // Zatmění slunce (504)
      if (card.id === 504) {
        p.discard = [...p.discard, ...p.hand]; p.hand = [];
        o.discard = [...o.discard, ...o.hand]; o.hand = [];
        opponentDrawToHand = true;
      }
      // Falšování dějin (218)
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
