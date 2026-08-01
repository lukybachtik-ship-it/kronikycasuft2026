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
  preCostArmy?: number;
  redirectToWall?: boolean;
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
  if (rule.includes('hraj znova') && card.id !== 515 && card.id !== 102 && card.id !== 413) playAgain = true;

  // Parse draw instructions (new keyword format: LÍZNI X)
  if (card.id !== 504) { // 504 handles drawing specially
    if (rule.includes('lízni 5')) drawExtra += 5;
    else if (rule.includes('lízni 3')) drawExtra += 3;
    else if (rule.includes('lízni 2')) drawExtra += 2;
    else if (rule.includes('lízni 1')) drawExtra += 1;
  }

  // Parse skip turns
  if (rule.includes('2 kola nemůžeš hrát')) skipTurnsToAdd = 2;

  // Apply half damage modifier
  let effectiveDmg = card.effectValue;
  if (flags.halfDamage && card.effectType === 'attack') effectiveDmg = Math.floor(effectiveDmg / 2);

  // Relikvie Svatých (108) & spol.: soupeř nemůže tento tah útočit na Věž.
  // Zvedací most (601): útok jde celý do Zdi — ani průraz, ani přetečení nesmí ubrat Věž.
  const towerBlocked = !!flags.cannotAttackTower || !!flags.redirectToWall;
  const hit = (target: any, dmg: number, ignoreWall: boolean) => {
    if (towerBlocked) {
      const towerBefore = target.tower;
      const r = dealDamage(target, dmg, false);
      r.tower = towerBefore;
      return r;
    }
    return dealDamage(target, dmg, ignoreWall);
  };

  switch (card.effectType) {
    case 'attack': {
      if (cancelAttack) {
        // Self-damage side effects still apply when attack is cancelled
        if (card.id === 103) p.wall = Math.max(0, p.wall - 5);
        if (card.id === 302) p.wall = Math.max(0, p.wall - 5);
        if (card.id === 307) p.tower = Math.max(0, p.tower - 4);
        if (card.id === 313) p.wall = Math.max(0, p.wall - 2);
        if (card.id === 507) p.wall = Math.max(0, p.wall - 4);
        if (card.id === 418) p.army -= 5;
        if (card.id === 320) p.wall = Math.max(0, p.wall - 3);
        break;
      }

      let dmg = effectiveDmg;

      // Conditional damage bonuses
      if (card.id === 402 && o.army > p.army) dmg += (flags.halfDamage ? 2 : 5);
      if (card.id === 309 && o.wall > 20) dmg *= 2;
      if (card.id === 413) { playAgain = Math.random() > 0.5; }
      if (card.id === 102 && p.tower > 20) playAgain = true;

      // Split damage cards (ÚTOK X Zeď. PRŮRAZ Y Věž)
      if (card.id === 105) {
        // Křížová výprava: ÚTOK 8 Zeď. PRŮRAZ 4 Věž
        const wallDmg = flags.halfDamage ? 4 : 8;
        const towerDmg = flags.halfDamage ? 2 : 4;
        o = hit(o, wallDmg, false);
        o = hit(o, towerDmg, !flags.redirectToWall);
      } else if (card.id === 107) {
        // Jezdci Apokalypsy: ÚTOK 10 Zeď. PRŮRAZ 5 Věž
        const wallDmg = flags.halfDamage ? 5 : 10;
        const towerDmg = flags.halfDamage ? 2 : 5;
        o = hit(o, wallDmg, false);
        o = hit(o, towerDmg, !flags.redirectToWall);
      } else if (card.id === 303) {
        // Danteho Peklo: ÚTOK 12 Zeď. PRŮRAZ 6 Věž
        const wallDmg = flags.halfDamage ? 6 : 12;
        const towerDmg = flags.halfDamage ? 3 : 6;
        o = hit(o, wallDmg, false);
        o = hit(o, towerDmg, !flags.redirectToWall);
      } else if (card.id === 309) {
        // Archimédovo zrcadlo: ÚTOK 5 Zeď. PRŮRAZ 2 Věž. Conditional x2
        o = hit(o, dmg, false);
        const pierceDmg = flags.halfDamage ? 1 : 2;
        o = hit(o, pierceDmg, !flags.redirectToWall);
      } else if (card.id === 316) {
        // Antihmota: ÚTOK 35 (Zeď i Věž). Zeď obou → 0. Věž obou -20
        o = hit(o, dmg, false);
        p.wall = 0; o.wall = 0;
        p.tower = Math.max(0, p.tower - 20);
        if (!towerBlocked) o.tower = Math.max(0, o.tower - 20);
      } else if (card.id === 501) {
        // Tamerlán: ÚTOK 40 (Zeď i Věž)
        o = hit(o, dmg, false);
      } else if (card.target === 'Vše') {
        o = hit(o, dmg, false);
      } else if (card.target === 'Věž') {
        // PRŮRAZ - ignores wall, unless redirected by Zvedací most
        o = hit(o, dmg, !flags.redirectToWall);
      } else {
        // Standard ÚTOK - hits wall with overflow
        o = hit(o, dmg, false);
      }

      // === Side effects by card ID ===
      if (card.id === 103) p.wall = Math.max(0, p.wall - 5); // SEBEPOŠKOZENÍ 5 Zeď
      if (card.id === 201) o.army = Math.max(0, o.army - 4); // ZTRÁTA 4 Armáda (soupeř)
      if (card.id === 204) { const stolen = Math.min(o.materials, 3); o.materials -= stolen; p.materials += stolen; } // KRÁDEŽ 3 Suroviny
      if (card.id === 302) p.wall = Math.max(0, p.wall - 5); // SEBEPOŠKOZENÍ 5 Zeď
      if (card.id === 307) p.tower = Math.max(0, p.tower - 4); // SEBEPOŠKOZENÍ 4 Věž
      if (card.id === 313) p.wall = Math.max(0, p.wall - 2); // SEBEPOŠKOZENÍ 2 Zeď
      if (card.id === 320) p.wall = Math.max(0, p.wall - 3); // SEBEPOŠKOZENÍ 3 Zeď
      if (card.id === 410) o.army = Math.max(0, o.army - 6); // ZTRÁTA 6 Armáda (soupeř)
      if (card.id === 507) p.wall = Math.max(0, p.wall - 4); // SEBEPOŠKOZENÍ 4 Zeď
      if (card.id === 414) p.wall += 2; // POSÍLENÍ 2
      if (card.id === 407) p.wall += 6; // POSÍLENÍ 6
      if (card.id === 501) { p.materialIncome = 0; p.faithIncome = 0; p.armyIncome = 0; } // Příjem reset
      if (card.id === 514) p.armyIncome += 1; // PŘÍJEM +1 Armáda
      if (card.id === 522) o.army = Math.max(0, o.army - 3); // ZTRÁTA 3 Armáda (soupeř)
      if (card.id === 524 && o.army === 0) { o = hit(o, dmg, !flags.redirectToWall); } // Conditional PRŮRAZ
      if (card.id === 418) p.army -= 5; // OBĚŤ 5 Armády
      if (card.id === 208 && o.wall > 0) p.materials += 5; // PODMÍNKA: Zeď nezničena → ZISK 5
      if (card.id === 526 && o.wall <= 0) setFlags.skipOpponent = 1; // Conditional skip
      if (card.id === 217) o.faith = Math.max(0, o.faith - 1); // ZTRÁTA 1 Víra (soupeř)
      if (card.id === 123 && o.faith > 0) o.faith = Math.max(0, o.faith - 4); // ZTRÁTA 4 Víra (soupeř)
      if (card.id === 420 && p.wall > 15) o = hit(o, flags.halfDamage ? 2 : 5, !flags.redirectToWall); // PRŮRAZ 5 navíc
      if (card.id === 422 && (flags.preCostArmy ?? p.army) > 10) o = hit(o, flags.halfDamage ? 4 : 8, false); // ÚTOK 8 navíc (Zeď)
      if (card.id === 540 && (flags.preCostArmy ?? p.army) > 15) o = hit(o, flags.halfDamage ? 4 : 8, !flags.redirectToWall); // PRŮRAZ 8 navíc
      if (card.id === 549 && opponent.wall > 10) o = hit(o, flags.halfDamage ? 3 : 6, !flags.redirectToWall); // Trojský kůň: PRŮRAZ +6
      if (card.id === 555 && opponent.wall <= effectiveDmg) {
        // Řecký oheň: zničil zeď → PRŮRAZ 5 + ZTRÁTA 3 Armáda
        o = hit(o, flags.halfDamage ? 2 : 5, !flags.redirectToWall);
        o.army = Math.max(0, o.army - 3);
      }
      if (card.id === 557 && player.wall > 15) o = hit(o, flags.halfDamage ? 2 : 5, false); // Obléhací věž: ÚTOK +5
      break;
    }

    case 'defense': {
      const wallBefore = p.wall;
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
      // Additional defense side effects
      if (card.id === 511) p.materialIncome += 1;
      if (card.id === 517) p.materialIncome += 1;
      if (card.id === 416) p.materialIncome += 2;
      if (card.id === 419) p.materialIncome += 1; // Stavba Limes
      if (card.id === 308) setFlags.towerImmuneFaith = true;
      if (card.id === 519) setFlags.halfDamage = true;
      if (card.id === 121 && p.tower < 15) p.wall += 6; // Kastelán: PODMÍNKA
      if (card.id === 222 && p.faith > 8) p.wall += 6; // Patronát: PODMÍNKA
      if (card.id === 537) p.tower += 3; // Strážní věžička: LÉČENÍ 3 Věž
      if (card.id === 543 && wallBefore < 5) p.tower += 5; // Pevnost: PODMÍNKA (checks wall before adding)
      if (card.id === 551 && wallBefore === 0) p.wall += 7; // Opěrné valy: POSÍLENÍ +7
      break;
    }

    case 'income': {
      if (card.target === 'Suroviny') p.materialIncome += card.effectValue;
      else if (card.target === 'Víra') p.faithIncome += card.effectValue;
      else if (card.target === 'Armáda') p.armyIncome += card.effectValue;
      else if (card.target === 'Vše') {
        // Multi-income cards
        if (card.id === 122) { p.armyIncome += 1; p.faithIncome += 1; } // Posvátná přísaha
        else if (card.id === 223) { p.materialIncome += 1; p.faithIncome += 1; p.armyIncome += 1; } // Konkláve
        else if (card.id === 322) { p.faithIncome += 1; p.armyIncome += 1; } // Homunkulus
        else if (card.id === 547) { p.materialIncome += 1; p.faithIncome += 1; p.armyIncome += 1; } // Kupecká gilda
        else if (card.id === 559) {
          // Zlatý věk: PŘÍJEM +1 ke všem zdrojům oběma hráčům
          p.materialIncome += 1; p.faithIncome += 1; p.armyIncome += 1;
          o.materialIncome += 1; o.faithIncome += 1; o.armyIncome += 1;
        }
      }

      // Side effects
      if (card.id === 403) p.wall += 5;
      if (card.id === 406) p.wall += 6;
      if (card.id === 203) p.faith = Math.max(0, p.faith - 2);
      if (card.id === 211) o.materials = Math.max(0, o.materials - 2);
      if (card.id === 113) p.tower += 2;
      if (card.id === 510) p.faith = Math.max(0, p.faith - 2);
      if (card.id === 516) p.faithIncome += 1; // Potulný bard: PŘÍJEM +1 Víra
      if (card.id === 521 && p.wall > 15) p.materials += 5;
      if (card.id === 108) setFlags.cannotAttackTower = true;
      if (card.id === 415 && p.wall <= 10) {
        p.materialIncome -= card.effectValue; // Cannot play, but safety
      }
      if (card.id === 219) p.materials += 3; // Kardinál: ZISK 3 Suroviny
      if (card.id === 421) p.wall += 5; // Vojenský tábor: POSÍLENÍ 5
      if (card.id === 423) p.armyIncome += 1; // Diktátor Říma: PŘÍJEM +1 Armáda (resources type handles ZISK)
      if (card.id === 322 && p.army < 5) p.army += 6; // Homunkulus: PODMÍNKA
      if (card.id === 323) p.faithIncome += 1; // Perpetuum Mobile: PŘÍJEM +1 Víra
      break;
    }

    case 'resources': {
      if (card.id === 304) { p.materials += 3; p.faith += 3; p.army += 3; }
      else if (card.id === 509) { p.materials += 2; p.faith += 2; p.army += 2; }
      else if (card.id === 503) { p.materials += 10; p.faith += 10; p.army += 10; }
      else if (card.id === 310) { p.faith = Math.max(0, p.faith - 4); p.materials += 10; }
      else if (card.id === 312) { p.materials = Math.max(0, p.materials - 6); p.faith += 6; }
      else if (card.id === 520) { p.army += 4; }
      else if (card.id === 317) { p.faith += 2; }
      else if (card.id === 536) { p.materials += 8; } // Výměna zboží
      else if (card.id === 423) { p.materials += 12; } // Diktátor Říma: ZISK 12 Surovin
      else if (card.id === 550) { p.materials += 3; p.faith += 2; p.army += 2; } // Tržiště: 3/2/2
      else {
        if (card.target === 'Suroviny') p.materials += card.effectValue;
        else if (card.target === 'Víra') p.faith += card.effectValue;
        else if (card.target === 'Armáda') p.army += card.effectValue;
      }
      // Resources side effects
      if (card.id === 423) p.armyIncome += 1; // PŘÍJEM +1 Armáda
      break;
    }

    case 'special': {
      if (card.id === 205) { p.tower += 10; o.tower = Math.max(0, o.tower - 5); }
      if (card.id === 210) o.wall = Math.max(0, o.wall - 10);
      if (card.id === 306) { const temp = p.wall; p.wall = o.wall; o.wall = temp; }
      if (card.id === 110) { p.tower = 1; o.wall = 0; }
      if (card.id === 118) { const heal = Math.min(p.wall, 15); p.tower += heal; p.wall = 0; }
      if (card.id === 318) { if (Math.random() > 0.5) p.army += 15; else p.army = 0; }
      if (card.id === 505) { if (p.tower <= 3) { p.tower = WIN_TOWER; } else { p.tower += 15; p.wall += 10; } }
      if (card.id === 513) { p.wall = Math.max(0, p.wall - 5); o.wall = Math.max(0, o.wall - 5); }
      if (card.id === 528) { p.tower = 20; p.wall = 10; o.tower = 20; o.wall = 10; }
      if (card.id === 409) { p.wall += 10; o.wall += 10; p.materials += 5; o.materials += 5; }

      // Stará mapa (515)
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
        // drawExtra = 5 but skipDrawToHand = true (handled in Index.tsx)
        drawExtra = 5;
        opponentDrawToHand = true;
      }
      // Falšování dějin (218)
      if (card.id === 218) {
        const tempHand = [...p.hand];
        p.hand = [...o.hand];
        o.hand = tempHand;
      }
      // Exkomunikace (209): KRÁDEŽ 4 Suroviny. KRÁDEŽ 4 Víra
      if (card.id === 209) {
        const matSteal = Math.min(o.materials, 4); o.materials -= matSteal; p.materials += matSteal;
        const faithSteal = Math.min(o.faith, 4); o.faith -= faithSteal; p.faith += faithSteal;
      }
      // Úplatek (213): KRÁDEŽ 6 Surovin + conditional draw
      if (card.id === 213) {
        const stolen = Math.min(o.materials, 6); o.materials -= stolen; p.materials += stolen;
        if (o.materials < 3) drawExtra += 1;
      }
      // Vatikánský koncil (216): KRÁDEŽ 6/6/6
      if (card.id === 216) {
        const ms = Math.min(o.materials, 6); o.materials -= ms; p.materials += ms;
        const fs = Math.min(o.faith, 6); o.faith -= fs; p.faith += fs;
        const as = Math.min(o.army, 6); o.army -= as; p.army += as;
      }
      // Zloději (512): KRÁDEŽ 2 Suroviny
      if (card.id === 512) {
        const stolen = Math.min(o.materials, 2); o.materials -= stolen; p.materials += stolen;
      }
      // Krysař (518): ZTRÁTA 4 Suroviny + 4 Víra (soupeř)
      if (card.id === 518) {
        o.materials = Math.max(0, o.materials - 4);
        o.faith = Math.max(0, o.faith - 4);
      }
      // Morová rána (502): PRŮRAZ 5 (oba). ZTRÁTA 3 all (oba)
      if (card.id === 502) {
        p.tower = Math.max(0, p.tower - 5);
        o.tower = Math.max(0, o.tower - 5);
        p.materials = Math.max(0, p.materials - 3); o.materials = Math.max(0, o.materials - 3);
        p.faith = Math.max(0, p.faith - 3); o.faith = Math.max(0, o.faith - 3);
        p.army = Math.max(0, p.army - 3); o.army = Math.max(0, o.army - 3);
      }
      // Dobrovolník (120): OBĚŤ 5 Armády → LÉČENÍ 10 Věž
      if (card.id === 120) {
        p.army = Math.max(0, p.army - 5);
        p.tower += 10;
      }
      // Alchymistická tinktura (319): ZISK 4 Víra. LÉČENÍ 4 Věž. SEBEPOŠKOZENÍ 2 Zeď
      if (card.id === 319) {
        p.faith += 4;
        p.tower += 4;
        p.wall = Math.max(0, p.wall - 2);
      }
      // Věčná smyčka (321): HRAJ ZNOVA. LÍZNI 1. ZISK 2 Víra
      if (card.id === 321) {
        p.faith += 2;
      }
      // Příznivý vítr (533): HRAJ ZNOVA. LÍZNI 1. POSÍLENÍ 3
      if (card.id === 533) {
        p.wall += 3;
      }
      // Dezerce (535): KRÁDEŽ 5 Armáda
      if (card.id === 535) {
        const stolen = Math.min(o.army, 5); o.army -= stolen; p.army += stolen;
      }
      // Papežský agent (220): spy + KRÁDEŽ 4 Suroviny
      if (card.id === 220) {
        const stolen = Math.min(o.materials, 4); o.materials -= stolen; p.materials += stolen;
      }
      // Anathema (221): ZTRÁTA 6 Surovin + 3 Víra (soupeř)
      if (card.id === 221) {
        o.materials = Math.max(0, o.materials - 6);
        o.faith = Math.max(0, o.faith - 3);
      }
      // Poutník (539): LÍZNI 1. PODMÍNKA: Příjem Surovin ≤ 2 → PŘÍJEM +1
      if (card.id === 539) {
        if (p.materialIncome <= 2) p.materialIncome += 1;
      }
      // Mor dobytka (541): ZTRÁTA 4 Suroviny (oba)
      if (card.id === 541) {
        p.materials = Math.max(0, p.materials - 4);
        o.materials = Math.max(0, o.materials - 4);
      }
      // Hladomor (548): -1 Příjem Surovin a Víry soupeři
      if (card.id === 548) {
        o.materialIncome = Math.max(0, o.materialIncome - 1);
        o.faithIncome = Math.max(0, o.faithIncome - 1);
      }
      // Plenění (553): KRÁDEŽ 3 Suroviny + 3 Armáda
      if (card.id === 553) {
        const ms = Math.min(o.materials, 3); o.materials -= ms; p.materials += ms;
        const as = Math.min(o.army, 3); o.army -= as; p.army += as;
      }
      // Klatba (554): ZTRÁTA 5 Víra soupeř, podmínka +3
      if (card.id === 554) {
        o.faith = Math.max(0, o.faith - 5);
        if (opponent.faith > player.faith) o.faith = Math.max(0, o.faith - 3);
      }
      // Rychlý pochod (558): ÚTOK 4 na Zeď (HRAJ ZNOVA auto)
      if (card.id === 558) {
        o = dealDamage(o, flags.halfDamage ? 2 : 4, false);
      }
      break;
    }
  }

  return { player: p, opponent: o, playAgain, drawExtra, skipTurnsToAdd, opponentDrawToHand, setFlags };
}
