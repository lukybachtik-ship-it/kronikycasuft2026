import { describe, it, expect } from 'vitest';
import { applyCardEffect } from '../cardEffects';
import { canPlayCard, payCardCost, getEffectiveCost, dealDamage, checkCombo, applyComboBonus } from '../gameLogic';
import { ALL_CARDS, getCardsForFaction } from '../cards';
import type { PlayerState, Card } from '../types';

function makePlayer(overrides: Partial<PlayerState> = {}): any {
  return {
    tower: 20, wall: 10, materials: 10, faith: 10, army: 10,
    materialIncome: 2, faithIncome: 2, armyIncome: 2,
    hand: [], deck: [], discard: [], reactions: [],
    comboCounter: 0, lastFactionPlayed: null,
    ...overrides,
  };
}

function findCard(id: number): Card {
  const c = ALL_CARDS.find(c => c.id === id);
  if (!c) throw new Error(`Card ${id} not found`);
  return c;
}

// ============ canPlayCard & payCardCost ============

describe('canPlayCard / payCardCost', () => {
  it('523 (Rychlá oprava) costs 1 less when wall = 0', () => {
    const card = findCard(523);
    const p1 = makePlayer({ materials: 1, wall: 0 });
    expect(getEffectiveCost(p1, card)).toBe(1); // 2 - 1 = 1
    expect(canPlayCard(p1, card)).toBe(true);

    const p2 = makePlayer({ materials: 1, wall: 5 });
    expect(getEffectiveCost(p2, card)).toBe(2);
    expect(canPlayCard(p2, card)).toBe(false); // needs 2 but has 1
  });

  it('415 (Obchod s kořením) requires wall > 10', () => {
    const card = findCard(415);
    const p1 = makePlayer({ wall: 10, materials: 10 });
    expect(canPlayCard(p1, card)).toBe(false);

    const p2 = makePlayer({ wall: 11, materials: 10 });
    expect(canPlayCard(p2, card)).toBe(true);
  });

  it('117 (Záplata na tunice) is free', () => {
    const card = findCard(117);
    const p = makePlayer({ materials: 0 });
    expect(canPlayCard(p, card)).toBe(true);
    const paid = payCardCost(p, card);
    expect(paid.materials).toBe(0);
  });

  it('418 (Decimace) requires 5 army', () => {
    const card = findCard(418);
    expect(canPlayCard(makePlayer({ army: 4 }), card)).toBe(false);
    expect(canPlayCard(makePlayer({ army: 5 }), card)).toBe(true);
  });
});

// ============ Attack effects ============

describe('Attack card effects', () => {
  it('basic wall attack (412 Hradba z kůlů is defense, use 114 Výpad)', () => {
    const card = findCard(114); // 12 dmg to wall
    const p = makePlayer();
    const o = makePlayer({ wall: 15 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(3); // 15 - 12
  });

  it('105 (Křížová výprava) splits damage through wall to tower', () => {
    const card = findCard(105); // 12 dmg
    const p = makePlayer();
    const o = makePlayer({ wall: 5, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(13); // 20 - 7 overflow
  });

  it('501 (Tamerlán) destroys wall, rest to tower, zeroes own income', () => {
    const card = findCard(501); // 40 dmg
    const p = makePlayer();
    const o = makePlayer({ wall: 10, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(0); // 20 - 30 overflow, capped at 0
    expect(r.player.materialIncome).toBe(0);
    expect(r.player.faithIncome).toBe(0);
    expect(r.player.armyIncome).toBe(0);
  });

  it('3 (Da Vinciho tank) overflow damage goes to tower', () => {
    const card = findCard(3); // 15 dmg
    const p = makePlayer();
    const o = makePlayer({ wall: 5, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(10); // 20 - 10 overflow
  });

  it('107 (Jezdci Apokalypsy) splits 10 wall + 5 tower', () => {
    const card = findCard(107);
    const p = makePlayer();
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(5); // 15 - 10
    expect(r.opponent.tower).toBe(15); // 20 - 5
  });

  it('402 (Pomsta za Varuse) +5 damage when opponent has more army', () => {
    const card = findCard(402); // 10 dmg base
    const p = makePlayer({ army: 5 });
    const o = makePlayer({ army: 10, wall: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(5); // 20 - 15
  });

  it('309 (Archimédovo zrcadlo) doubles when opponent wall > 20', () => {
    const card = findCard(309); // 5 dmg base + 2 pierce
    const p = makePlayer();
    const o = makePlayer({ wall: 25, tower: 20 });
    const r = applyCardEffect(card, p, o);
    // dmg = 10 (doubled), pierce = 2 (not doubled)
    expect(r.opponent.wall).toBe(15); // 25 - 10
    expect(r.opponent.tower).toBe(18); // 20 - 2
  });

  it('204 (Boje v Římě) steals 3 materials', () => {
    const card = findCard(204);
    const p = makePlayer({ materials: 5 });
    const o = makePlayer({ materials: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.materials).toBe(8); // 5 + 3
    expect(r.opponent.materials).toBe(7); // 10 - 3
  });

  it('209 (Exkomunikace) steals 4 materials and 4 faith', () => {
    const card = findCard(209);
    const p = makePlayer({ materials: 5, faith: 5 });
    const o = makePlayer({ materials: 10, faith: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.materials).toBe(9); // 5 + 4
    expect(r.opponent.materials).toBe(6); // 10 - 4
    expect(r.player.faith).toBe(9); // 5 + 4
    expect(r.opponent.faith).toBe(6); // 10 - 4
  });

  it('209 steal capped by opponent resources', () => {
    const card = findCard(209);
    const p = makePlayer({ materials: 5, faith: 5 });
    const o = makePlayer({ materials: 2, faith: 1 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.materials).toBe(7); // 5 + 2
    expect(r.opponent.materials).toBe(0);
    expect(r.player.faith).toBe(6); // 5 + 1
    expect(r.opponent.faith).toBe(0);
  });

  it('502 (Morová rána) damages towers and resources of both players', () => {
    const card = findCard(502);
    const p = makePlayer({ tower: 20, materials: 10, faith: 10, army: 10 });
    const o = makePlayer({ tower: 20, materials: 10, faith: 10, army: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.tower).toBe(15); // 20 - 5
    expect(r.opponent.tower).toBe(15); // 20 - 5
    expect(r.player.materials).toBe(7); // 10 - 3
    expect(r.opponent.materials).toBe(7);
  });

  it('512 (Zloději) steals 2 materials', () => {
    const card = findCard(512);
    const p = makePlayer({ materials: 5 });
    const o = makePlayer({ materials: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.materials).toBe(8); // 10 - 2
    expect(r.player.materials).toBe(7); // 5 + 2
  });

  it('cancelled attack still applies self-damage (103 Tamerlánův děs)', () => {
    const card = findCard(103);
    const p = makePlayer({ wall: 10 });
    const o = makePlayer();
    const r = applyCardEffect(card, p, o, true);
    expect(r.player.wall).toBe(5); // 10 - 5
    expect(r.opponent.wall).toBe(10); // untouched
  });

  it('half damage flag halves attack damage', () => {
    const card = findCard(114); // 12 dmg
    const p = makePlayer();
    const o = makePlayer({ wall: 20 });
    const r = applyCardEffect(card, p, o, false, { halfDamage: true });
    expect(r.opponent.wall).toBe(14); // 20 - 6
  });
});

// ============ Defense effects ============

describe('Defense card effects', () => {
  it('basic wall defense (101 Štít Řádu)', () => {
    const card = findCard(101);
    const p = makePlayer({ wall: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(20); // 10 + 10
  });

  it('106 (Špitál v Akkonu) heals double when tower < 10', () => {
    const card = findCard(106);
    const p = makePlayer({ tower: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(21); // 5 + 16
  });

  it('115 (Polní špitál) +3 extra when tower < 15', () => {
    const card = findCard(115);
    const p = makePlayer({ tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(18); // 10 + 5 + 3
  });

  it('202 (Švýcarská garda) sets towerMinimum1 flag', () => {
    const card = findCard(202);
    const p = makePlayer({ tower: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(13); // 5 + 8
    expect(r.setFlags.towerMinimum1).toBe(true);
  });

  it('314 (Bylinkářka) heals tower by 7', () => {
    const card = findCard(314);
    const p = makePlayer({ tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(17); // 10 + 7
  });

  it('416 (Hadriánův val) +28 wall and +2 materialIncome', () => {
    const card = findCard(416);
    const p = makePlayer({ wall: 5, materialIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(33); // 5 + 28
    expect(r.player.materialIncome).toBe(4); // 2 + 2
  });

  it('308 (Hermetická pečeť) sets towerImmuneFaith', () => {
    const card = findCard(308);
    const r = applyCardEffect(card, makePlayer(), makePlayer());
    expect(r.setFlags.towerImmuneFaith).toBe(true);
  });

  it('519 (Hustá mlha) sets halfDamage', () => {
    const card = findCard(519);
    const r = applyCardEffect(card, makePlayer(), makePlayer());
    expect(r.setFlags.halfDamage).toBe(true);
  });
});

// ============ Income effects ============

describe('Income card effects', () => {
  it('basic income (104 Modlitba před bitvou)', () => {
    const card = findCard(104); // +1 faith income
    const p = makePlayer({ faithIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faithIncome).toBe(3);
  });

  it('516 (Potulný bard) +2 materialIncome + 1 faithIncome', () => {
    const card = findCard(516);
    const p = makePlayer({ materialIncome: 2, faithIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materialIncome).toBe(4); // 2 + 2 (effectValue)
    expect(r.player.faithIncome).toBe(3); // 2 + 1 (special rule)
  });

  it('216 (Vatikánský koncil) steals 6 from each resource', () => {
    const card = findCard(216); // effectType is 'special'
    const p = makePlayer({ materials: 5, faith: 5, army: 5 });
    const o = makePlayer({ materials: 10, faith: 10, army: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.materials).toBe(11); // 5 + 6
    expect(r.opponent.materials).toBe(4); // 10 - 6
    expect(r.player.faith).toBe(11);
    expect(r.opponent.faith).toBe(4);
  });

  it('108 (Relikvie Svatých) sets cannotAttackTower', () => {
    const card = findCard(108);
    const r = applyCardEffect(card, makePlayer(), makePlayer());
    expect(r.setFlags.cannotAttackTower).toBe(true);
  });

  it('403 (Římská silnice) adds 5 wall', () => {
    const card = findCard(403);
    const p = makePlayer({ wall: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(15);
    expect(r.player.materialIncome).toBe(3); // 2 + 1
  });
});

// ============ Resource effects ============

describe('Resource card effects', () => {
  it('304 (Kámen mudrců) +3 to all resources', () => {
    const card = findCard(304);
    const p = makePlayer({ materials: 5, faith: 5, army: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materials).toBe(8);
    expect(r.player.faith).toBe(8);
    expect(r.player.army).toBe(8);
  });

  it('310 (Transmutace olova) converts 4 faith to 10 materials', () => {
    const card = findCard(310);
    const p = makePlayer({ faith: 10, materials: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faith).toBe(6); // 10 - 4
    expect(r.player.materials).toBe(15); // 5 + 10
  });

  it('503 (Smlouva s Ďáblem) +10 to all + 2 turn skip', () => {
    const card = findCard(503);
    const p = makePlayer({ materials: 0, faith: 0, army: 0 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materials).toBe(10);
    expect(r.player.faith).toBe(10);
    expect(r.player.army).toBe(10);
    expect(r.skipTurnsToAdd).toBe(2);
  });
});

// ============ Special effects ============

describe('Special card effects', () => {
  it('405 (Pax Romana) heals tower by 25', () => {
    const card = findCard(405);
    const p = makePlayer({ tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(35);
  });

  it('205 (Papežská bula) heals own +10, damages opponent -5', () => {
    const card = findCard(205);
    const p = makePlayer({ tower: 10 });
    const o = makePlayer({ tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.tower).toBe(20);
    expect(r.opponent.tower).toBe(15);
  });

  it('110 (Poslední modlitba) sets own tower to 1, destroys opponent wall', () => {
    const card = findCard(110);
    const p = makePlayer({ tower: 20 });
    const o = makePlayer({ wall: 30 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.tower).toBe(1);
    expect(r.opponent.wall).toBe(0);
  });

  it('118 (Oběť za bratry) sacrifices wall to heal tower (max 15)', () => {
    const card = findCard(118);
    const p = makePlayer({ tower: 5, wall: 20 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(20); // 5 + 15 (capped)
    expect(r.player.wall).toBe(0);
  });

  it('505 (Svatý Grál) wins game when tower <= 3', () => {
    const card = findCard(505);
    const p = makePlayer({ tower: 3 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(50); // WIN_TOWER
  });

  it('505 (Svatý Grál) heals normally when tower > 3', () => {
    const card = findCard(505);
    const p = makePlayer({ tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(25); // 10 + 15
    expect(r.player.wall).toBe(20); // 10 + 10
  });

  it('409 (Triumf v Římě) +10 wall and +5 materials for both', () => {
    const card = findCard(409);
    const p = makePlayer({ wall: 5, materials: 5 });
    const o = makePlayer({ wall: 5, materials: 5 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.wall).toBe(15);
    expect(r.opponent.wall).toBe(15);
    expect(r.player.materials).toBe(10);
    expect(r.opponent.materials).toBe(10);
  });

  it('515 (Stará mapa) grants playAgain if top deck card is defense', () => {
    const defenseCard = findCard(101); // defense card
    const p = makePlayer({ deck: [defenseCard] });
    const card = findCard(515);
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.playAgain).toBe(true);
    expect(r.drawExtra).toBe(1);
  });

  it('515 (Stará mapa) no playAgain if top deck card is not defense', () => {
    const attackCard = findCard(114); // attack card
    const p = makePlayer({ deck: [attackCard] });
    const card = findCard(515);
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.playAgain).toBe(false);
    expect(r.drawExtra).toBe(1);
  });

  it('306 (Časový paradox) swaps walls', () => {
    const card = findCard(306);
    const p = makePlayer({ wall: 5 });
    const o = makePlayer({ wall: 25 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.wall).toBe(25);
    expect(r.opponent.wall).toBe(5);
  });

  it('528 (Časová anomálie) resets both to 20/10', () => {
    const card = findCard(528);
    const p = makePlayer({ tower: 5, wall: 0 });
    const o = makePlayer({ tower: 40, wall: 30 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.tower).toBe(20);
    expect(r.player.wall).toBe(10);
    expect(r.opponent.tower).toBe(20);
    expect(r.opponent.wall).toBe(10);
  });
});

// ============ Combo system ============

describe('Combo system', () => {
  it('activates combo after 2 consecutive same-faction cards', () => {
    const card = findCard(401); // romans
    let p = makePlayer({ lastFactionPlayed: 'romans', comboCounter: 1 });
    const { comboActivated } = checkCombo(p as any, card);
    expect(comboActivated).toBe(true);
  });

  it('resets combo on different faction', () => {
    const card = findCard(101); // teutonic
    let p = makePlayer({ lastFactionPlayed: 'romans', comboCounter: 1 });
    const { player, comboActivated } = checkCombo(p as any, card);
    expect(comboActivated).toBe(false);
    expect(player.comboCounter).toBe(1);
    expect(player.lastFactionPlayed).toBe('teutonic');
  });

  it('neutral cards do NOT reset combo (pass-through)', () => {
    const card = findCard(1); // neutral
    let p = makePlayer({ lastFactionPlayed: 'romans', comboCounter: 1 });
    const { player, comboActivated } = checkCombo(p as any, card);
    expect(comboActivated).toBe(false);
    expect(player.comboCounter).toBe(1);
    expect(player.lastFactionPlayed).toBe('romans');
  });

  it('combo activates across an intervening neutral card', () => {
    const neutral = findCard(1);
    const roman1 = findCard(401);
    let p = makePlayer({ lastFactionPlayed: null, comboCounter: 0 });
    ({ player: p } = checkCombo(p as any, roman1));
    expect(p.comboCounter).toBe(1);
    ({ player: p } = checkCombo(p as any, neutral));
    expect(p.comboCounter).toBe(1);
    const { comboActivated } = checkCombo(p as any, roman1);
    expect(comboActivated).toBe(true);
  });
});

// ============ dealDamage ============

describe('dealDamage', () => {
  it('damage absorbed by wall first', () => {
    const t = dealDamage(makePlayer({ wall: 10, tower: 20 }), 8);
    expect(t.wall).toBe(2);
    expect(t.tower).toBe(20);
  });

  it('overflow goes to tower', () => {
    const t = dealDamage(makePlayer({ wall: 5, tower: 20 }), 12);
    expect(t.wall).toBe(0);
    expect(t.tower).toBe(13);
  });

  it('ignoreWall hits tower directly', () => {
    const t = dealDamage(makePlayer({ wall: 10, tower: 20 }), 8, true);
    expect(t.wall).toBe(10);
    expect(t.tower).toBe(12);
  });

   it('tower can\'t go below 0', () => {
    const t = dealDamage(makePlayer({ wall: 0, tower: 5 }), 20);
    expect(t.tower).toBe(0);
  });
});

// ============ New cards: Romans 419-423 ============

describe('New Roman cards (419-423)', () => {
  it('419 (Stavba Limes) +12 wall + materialIncome +1', () => {
    const card = findCard(419);
    const p = makePlayer({ wall: 5, materialIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(17); // 5 + 12
    expect(r.player.materialIncome).toBe(3); // 2 + 1
  });

  it('420 (Aquila Legionis) ÚTOK 10 + conditional PRŮRAZ 5 when wall > 15', () => {
    const card = findCard(420);
    const p = makePlayer({ wall: 20 });
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(5); // 15 - 10
    expect(r.opponent.tower).toBe(15); // 20 - 5 (PRŮRAZ)
  });

  it('420 no PRŮRAZ when wall <= 15', () => {
    const card = findCard(420);
    const p = makePlayer({ wall: 10 });
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(5);
    expect(r.opponent.tower).toBe(20); // no pierce
  });

  it('421 (Vojenský tábor) +1 armyIncome + 5 wall', () => {
    const card = findCard(421);
    const p = makePlayer({ armyIncome: 2, wall: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.armyIncome).toBe(3);
    expect(r.player.wall).toBe(10);
  });

  it('422 (Katapulta) PRŮRAZ 6 + conditional ÚTOK 8 when army > 10', () => {
    const card = findCard(422);
    const p = makePlayer({ army: 15 });
    const o = makePlayer({ wall: 10, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.tower).toBe(14); // 20 - 6 (pierce)
    expect(r.opponent.wall).toBe(2); // 10 - 8 (bonus wall attack)
  });

  it('422 no bonus when army <= 10', () => {
    const card = findCard(422);
    const p = makePlayer({ army: 8 });
    const o = makePlayer({ wall: 10, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.tower).toBe(14);
    expect(r.opponent.wall).toBe(10); // no bonus attack
  });

  it('423 (Diktátor Říma) ZISK 12 Surovin + PŘÍJEM +1 Armáda', () => {
    const card = findCard(423);
    const p = makePlayer({ materials: 5, armyIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materials).toBe(17); // 5 + 12
    expect(r.player.armyIncome).toBe(3); // 2 + 1
  });
});

// ============ New cards: Teutonic 119-123 ============

describe('New Teutonic cards (119-123)', () => {
  it('119 (Řádová knihovna) +2 faithIncome', () => {
    const card = findCard(119);
    const p = makePlayer({ faithIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faithIncome).toBe(4);
  });

  it('120 (Dobrovolník) OBĚŤ 5 Armády → LÉČENÍ 10 Věž', () => {
    const card = findCard(120);
    const p = makePlayer({ army: 10, tower: 15 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.army).toBe(5);
    expect(r.player.tower).toBe(25);
  });

  it('121 (Kastelán) POSÍLENÍ 14, +6 when tower < 15', () => {
    const card = findCard(121);
    const p = makePlayer({ wall: 5, tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(25); // 5 + 14 + 6
  });

  it('121 no bonus when tower >= 15', () => {
    const card = findCard(121);
    const p = makePlayer({ wall: 5, tower: 20 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(19); // 5 + 14
  });

  it('122 (Posvátná přísaha) +1 armyIncome +1 faithIncome', () => {
    const card = findCard(122);
    const p = makePlayer({ armyIncome: 2, faithIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.armyIncome).toBe(3);
    expect(r.player.faithIncome).toBe(3);
  });

  it('123 (Inkvizitor) ÚTOK 14 + steals 4 faith when opponent has faith', () => {
    const card = findCard(123);
    const p = makePlayer();
    const o = makePlayer({ wall: 20, faith: 8 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(6); // 20 - 14
    expect(r.opponent.faith).toBe(4); // 8 - 4
  });

  it('123 no faith loss when opponent faith = 0', () => {
    const card = findCard(123);
    const p = makePlayer();
    const o = makePlayer({ wall: 20, faith: 0 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(6);
    expect(r.opponent.faith).toBe(0);
  });
});

// ============ New cards: Papal 219-223 ============

describe('New Papal cards (219-223)', () => {
  it('219 (Kardinál) +2 faithIncome + 3 materials', () => {
    const card = findCard(219);
    const p = makePlayer({ faithIncome: 2, materials: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faithIncome).toBe(4);
    expect(r.player.materials).toBe(8);
  });

  it('220 (Papežský agent) steals 4 materials', () => {
    const card = findCard(220);
    const p = makePlayer({ materials: 5 });
    const o = makePlayer({ materials: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.materials).toBe(9);
    expect(r.opponent.materials).toBe(6);
  });

  it('221 (Anathema) -6 materials -3 faith to opponent + draw 1', () => {
    const card = findCard(221);
    const p = makePlayer();
    const o = makePlayer({ materials: 10, faith: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.materials).toBe(4);
    expect(r.opponent.faith).toBe(7);
    expect(r.drawExtra).toBe(1);
  });

  it('222 (Patronát) LÉČENÍ 8 Věž + POSÍLENÍ 6 when faith > 8', () => {
    const card = findCard(222);
    const p = makePlayer({ tower: 10, wall: 5, faith: 12 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(18);
    expect(r.player.wall).toBe(11); // 5 + 6
  });

  it('222 no wall bonus when faith <= 8', () => {
    const card = findCard(222);
    const p = makePlayer({ tower: 10, wall: 5, faith: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(18);
    expect(r.player.wall).toBe(5);
  });

  it('223 (Konkláve) +1 all income', () => {
    const card = findCard(223);
    const p = makePlayer({ materialIncome: 2, faithIncome: 2, armyIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materialIncome).toBe(3);
    expect(r.player.faithIncome).toBe(3);
    expect(r.player.armyIncome).toBe(3);
  });
});

// ============ New cards: Philosophers 319-323 ============

describe('New Philosopher cards (319-323)', () => {
  it('319 (Alchymistická tinktura) +4 faith +4 tower -2 wall', () => {
    const card = findCard(319);
    const p = makePlayer({ faith: 5, tower: 10, wall: 8 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faith).toBe(9);
    expect(r.player.tower).toBe(14);
    expect(r.player.wall).toBe(6);
  });

  it('320 (Flogiston) ÚTOK 12 + SEBEPOŠKOZENÍ 3 Zeď', () => {
    const card = findCard(320);
    const p = makePlayer({ wall: 10 });
    const o = makePlayer({ wall: 15 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(3); // 15 - 12
    expect(r.player.wall).toBe(7); // 10 - 3
  });

  it('321 (Věčná smyčka) playAgain + draw 1 + 2 faith', () => {
    const card = findCard(321);
    const p = makePlayer({ faith: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.playAgain).toBe(true);
    expect(r.drawExtra).toBe(1);
    expect(r.player.faith).toBe(7);
  });

  it('322 (Homunkulus) +1 faith +1 army income, +6 army when army < 5', () => {
    const card = findCard(322);
    const p = makePlayer({ faithIncome: 2, armyIncome: 2, army: 3 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faithIncome).toBe(3);
    expect(r.player.armyIncome).toBe(3);
    expect(r.player.army).toBe(9); // 3 + 6
  });

  it('322 no army bonus when army >= 5', () => {
    const card = findCard(322);
    const p = makePlayer({ faithIncome: 2, armyIncome: 2, army: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.army).toBe(10);
  });

  it('323 (Perpetuum Mobile) +2 materialIncome +1 faithIncome', () => {
    const card = findCard(323);
    const p = makePlayer({ materialIncome: 2, faithIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materialIncome).toBe(4);
    expect(r.player.faithIncome).toBe(3);
  });
});

// ============ New cards: Neutral 529-543 ============

describe('New Neutral cards (529-543)', () => {
  it('529 (Léčitel) LÉČENÍ 8 Věž', () => {
    const card = findCard(529);
    const p = makePlayer({ tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(18);
  });

  it('530 (Pouštní prorok) +2 faithIncome', () => {
    const card = findCard(530);
    const p = makePlayer({ faithIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.faithIncome).toBe(4);
  });

  it('531 (Válečný buben) +2 armyIncome', () => {
    const card = findCard(531);
    const p = makePlayer({ armyIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.armyIncome).toBe(4);
  });

  it('532 (Kronikář) draw 2', () => {
    const card = findCard(532);
    const r = applyCardEffect(card, makePlayer(), makePlayer());
    expect(r.drawExtra).toBe(2);
  });

  it('533 (Příznivý vítr) playAgain + draw 1 + wall +3', () => {
    const card = findCard(533);
    const p = makePlayer({ wall: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.playAgain).toBe(true);
    expect(r.drawExtra).toBe(1);
    expect(r.player.wall).toBe(8);
  });

  it('534 (Balista) PRŮRAZ 10', () => {
    const card = findCard(534);
    const p = makePlayer();
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(15); // wall untouched
    expect(r.opponent.tower).toBe(10); // 20 - 10
  });

  it('535 (Dezerce) steals 5 army', () => {
    const card = findCard(535);
    const p = makePlayer({ army: 5 });
    const o = makePlayer({ army: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.army).toBe(10);
    expect(r.opponent.army).toBe(5);
  });

  it('536 (Výměna zboží) +8 materials + draw 1', () => {
    const card = findCard(536);
    const p = makePlayer({ materials: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materials).toBe(13);
    expect(r.drawExtra).toBe(1);
  });

  it('537 (Strážní věžička) +10 wall + 3 tower', () => {
    const card = findCard(537);
    const p = makePlayer({ wall: 5, tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(15);
    expect(r.player.tower).toBe(13);
  });

  it('538 (Hořící katapult) ÚTOK 15', () => {
    const card = findCard(538);
    const o = makePlayer({ wall: 20 });
    const r = applyCardEffect(card, makePlayer(), o);
    expect(r.opponent.wall).toBe(5);
  });

  it('539 (Poutník) draw 1 + materialIncome +1 when <= 2', () => {
    const card = findCard(539);
    const p = makePlayer({ materialIncome: 2 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.drawExtra).toBe(1);
    expect(r.player.materialIncome).toBe(3);
  });

  it('539 no income bonus when materialIncome > 2', () => {
    const card = findCard(539);
    const p = makePlayer({ materialIncome: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.materialIncome).toBe(5);
  });

  it('540 (Válečný slon) ÚTOK 12 + PRŮRAZ 8 when army > 15', () => {
    const card = findCard(540);
    const p = makePlayer({ army: 20 });
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(3); // 15 - 12
    expect(r.opponent.tower).toBe(12); // 20 - 8
  });

  it('540 no pierce when army <= 15', () => {
    const card = findCard(540);
    const p = makePlayer({ army: 10 });
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(card, p, o);
    expect(r.opponent.wall).toBe(3);
    expect(r.opponent.tower).toBe(20);
  });

  it('541 (Mor dobytka) -4 materials both', () => {
    const card = findCard(541);
    const p = makePlayer({ materials: 10 });
    const o = makePlayer({ materials: 10 });
    const r = applyCardEffect(card, p, o);
    expect(r.player.materials).toBe(6);
    expect(r.opponent.materials).toBe(6);
  });

  it('543 (Pevnost) +20 wall + 5 tower when wall < 5', () => {
    const card = findCard(543);
    const p = makePlayer({ wall: 3, tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(23); // 3 + 20
    expect(r.player.tower).toBe(15); // 10 + 5
  });

  it('543 no tower bonus when wall >= 5', () => {
    const card = findCard(543);
    const p = makePlayer({ wall: 10, tower: 10 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.wall).toBe(30);
    expect(r.player.tower).toBe(10);
  });
});

// ============ Reaction cards (601-610) ============

describe('Reaction cards (601-610)', () => {
  it('all reaction cards exist and have isReaction flag', () => {
    for (let id = 601; id <= 610; id++) {
      const card = findCard(id);
      expect(card.isReaction).toBe(true);
    }
  });

  it('601 (Zvedací most) is a defense reaction targeting wall', () => {
    const card = findCard(601);
    expect(card.effectType).toBe('defense');
    expect(card.target).toBe('Zeď');
    expect(card.cost).toBe(4);
    expect(card.resourceType).toBe('faith');
  });

  it('602 (Vlčí jáma) cancels army attack and deals 3 damage', () => {
    const card = findCard(602);
    expect(card.effectType).toBe('attack');
    expect(card.effectValue).toBe(3);
    expect(card.cost).toBe(3);
  });

  it('603 (Nastavené zrcadlo) is a philosopher reaction', () => {
    const card = findCard(603);
    expect(card.faction).toBe('philosophers');
    expect(card.effectType).toBe('special');
    expect(card.cost).toBe(6);
  });

  it('604 (Mučednictví) heals tower by 15 when tower < 10', () => {
    const card = findCard(604);
    expect(card.faction).toBe('teutonic');
    expect(card.effectType).toBe('defense');
    expect(card.effectValue).toBe(15);
    expect(card.target).toBe('Věž');
    // Simulate the reaction effect
    const p = makePlayer({ tower: 5 });
    const r = applyCardEffect(card, p, makePlayer());
    expect(r.player.tower).toBe(20); // 5 + 15
  });

  it('605 (Protiútok Legie) deals 8 damage to opponent wall', () => {
    const card = findCard(605);
    expect(card.faction).toBe('romans');
    expect(card.effectType).toBe('attack');
    expect(card.effectValue).toBe(8);
    // Simulate the reaction effect
    const o = makePlayer({ wall: 15 });
    const r = applyCardEffect(card, makePlayer(), o);
    expect(r.opponent.wall).toBe(7); // 15 - 8
  });

  it('606 (Úplatek generálovi) is a papal special reaction', () => {
    const card = findCard(606);
    expect(card.faction).toBe('papal');
    expect(card.effectType).toBe('special');
    expect(card.cost).toBe(8);
  });

  it('607 (Skrytá dýka) pierces 5 to tower', () => {
    const card = findCard(607);
    expect(card.faction).toBe('papal');
    expect(card.effectType).toBe('attack');
    expect(card.effectValue).toBe(5);
    expect(card.target).toBe('Věž');
  });

  it('608 (Falešný ústup) is a roman special reaction', () => {
    const card = findCard(608);
    expect(card.faction).toBe('romans');
    expect(card.effectType).toBe('special');
    expect(card.cost).toBe(3);
  });

  it('609 (Boží hněv) deals 7 damage to wall+tower', () => {
    const card = findCard(609);
    expect(card.faction).toBe('teutonic');
    expect(card.effectType).toBe('attack');
    expect(card.effectValue).toBe(7);
    expect(card.target).toBe('Vše');
  });

  it('610 (Časová kapsa) is a philosopher special reaction', () => {
    const card = findCard(610);
    expect(card.faction).toBe('philosophers');
    expect(card.effectType).toBe('special');
    expect(card.cost).toBe(5);
  });

  it('reaction cards are included in faction decks', () => {
    const romansDeck = getCardsForFaction('romans');
    // Romans should get roman reactions (605, 608) + neutral reactions (601, 602)
    expect(romansDeck.some((c: Card) => c.id === 605)).toBe(true);
    expect(romansDeck.some((c: Card) => c.id === 608)).toBe(true);
    expect(romansDeck.some((c: Card) => c.id === 601)).toBe(true);
    // But not teutonic reactions
    expect(romansDeck.some((c: Card) => c.id === 604)).toBe(false);
  });

  it('reaction cards do not count for combo system (but do not reset it)', () => {
    const card = findCard(605); // roman reaction
    const p = makePlayer({ lastFactionPlayed: 'romans', comboCounter: 1 });
    const { comboActivated, player } = checkCombo(p as any, card);
    expect(comboActivated).toBe(false);
    expect(player.comboCounter).toBe(1);
    expect(player.lastFactionPlayed).toBe('romans');
  });

  it('reaction cards can be played if player has resources', () => {
    const card = findCard(601); // costs 4 faith
    expect(canPlayCard(makePlayer({ faith: 4 }), card)).toBe(true);
    expect(canPlayCard(makePlayer({ faith: 3 }), card)).toBe(false);
  });
});

describe('Relikvie Svatých — soupeř nemůže útočit na Věž', () => {
  const mk = (over: any = {}) => ({
    tower: 20, wall: 5, materials: 10, faith: 10, army: 20,
    materialIncome: 2, faithIncome: 2, armyIncome: 2,
    hand: [], deck: [], discard: [], reactions: [], comboCounter: 0, lastFactionPlayed: null,
    name: 'X', faction: 'romans', ...over,
  });

  it('Katapulta (PRŮRAZ) nesmí ubrat Věž, poškodí jen Zeď', () => {
    const card = { id: 422, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'PRŮRAZ 6. PODMÍNKA: Armáda > 10 → ÚTOK 8 navíc (Zeď)', resourceType: 'army' };
    const r = applyCardEffect(card as any, mk(), mk(), false, { cannotAttackTower: true });
    expect(r.opponent.tower).toBe(20);
    expect(r.opponent.wall).toBe(0);
  });

  it('bez flagu Katapulta prorazí do Věže', () => {
    const card = { id: 422, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'PRŮRAZ 6. PODMÍNKA: Armáda > 10 → ÚTOK 8 navíc (Zeď)', resourceType: 'army' };
    const r = applyCardEffect(card as any, mk(), mk(), false, {});
    expect(r.opponent.tower).toBe(11);
  });
});

describe('Zvedací most (601) — útok jde celý do Zdi', () => {
  const mk = (over: any = {}) => ({
    tower: 20, wall: 5, materials: 10, faith: 10, army: 20,
    materialIncome: 2, faithIncome: 2, armyIncome: 2,
    hand: [], deck: [], discard: [], reactions: [], comboCounter: 0, lastFactionPlayed: null,
    name: 'X', faction: 'romans', ...over,
  });

  it('běžný ÚTOK nesmí přetéct do Věže při redirectToWall', () => {
    const card = { id: 999, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12', resourceType: 'army' };
    const r = applyCardEffect(card as any, mk(), mk({ wall: 5 }), false, { redirectToWall: true });
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20);
  });

  it('PRŮRAZ nesmí ubrat Věž při redirectToWall', () => {
    const card = { id: 998, effectType: 'attack', effectValue: 6, target: 'Věž', specialRule: 'PRŮRAZ 6', resourceType: 'army' };
    const r = applyCardEffect(card as any, mk(), mk({ wall: 5 }), false, { redirectToWall: true });
    expect(r.opponent.tower).toBe(20);
    expect(r.opponent.wall).toBe(0);
  });

  it('bez pasti útok přeteče do Věže', () => {
    const card = { id: 999, effectType: 'attack', effectValue: 12, target: 'Zeď', specialRule: 'ÚTOK 12', resourceType: 'army' };
    const r = applyCardEffect(card as any, mk(), mk({ wall: 5 }), false, {});
    expect(r.opponent.tower).toBe(13);
  });
});
