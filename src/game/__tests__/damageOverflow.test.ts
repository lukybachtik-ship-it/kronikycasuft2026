import { describe, it, expect } from 'vitest';
import { applyCardEffect } from '../cardEffects';
import { dealDamage } from '../gameLogic';
import { checkPreReactions, checkPostReactions, dmgRespectBlock } from '../reactions';
import { ALL_CARDS } from '../cards';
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

function toInput(card: Card) {
  return {
    id: card.id,
    effectType: card.effectType,
    effectValue: card.effectValue,
    target: card.target,
    specialRule: card.specialRule,
    resourceType: card.resourceType,
  };
}

// ============ dealDamage: základní přetečení ============

describe('dealDamage – přetečení do Věže', () => {
  it('damage větší než Zeď přeteče do Věže', () => {
    const r = dealDamage(makePlayer({ wall: 10, tower: 13 }), 15, false);
    expect(r.wall).toBe(0);
    expect(r.tower).toBe(8);
  });

  it('velké přetečení srazí Věž na 0 (ne do minusu)', () => {
    const r = dealDamage(makePlayer({ wall: 10, tower: 13 }), 25, false);
    expect(r.wall).toBe(0);
    expect(r.tower).toBe(0);
  });

  it('damage přesně rovná Zdi nepřeteče do Věže', () => {
    const r = dealDamage(makePlayer({ wall: 10, tower: 13 }), 10, false);
    expect(r.wall).toBe(0);
    expect(r.tower).toBe(13);
  });

  it('damage menší než Zeď nechá Věž nedotčenou', () => {
    const r = dealDamage(makePlayer({ wall: 10, tower: 13 }), 4, false);
    expect(r.wall).toBe(6);
    expect(r.tower).toBe(13);
  });

  it('při Zdi 0 jde celý damage do Věže', () => {
    const r = dealDamage(makePlayer({ wall: 0, tower: 13 }), 5, false);
    expect(r.wall).toBe(0);
    expect(r.tower).toBe(8);
  });

  it('PRŮRAZ (ignoreWall) jde celý do Věže a Zeď nechá být', () => {
    const r = dealDamage(makePlayer({ wall: 10, tower: 13 }), 6, true);
    expect(r.wall).toBe(10);
    expect(r.tower).toBe(7);
  });
});

// ============ Karty útoku: přetečení ============

describe('karty útoku – přetečení do Věže', () => {
  it('103 Tamerlánův děs (25) proti Zdi 10 / Věži 13 zničí obojí', () => {
    const p = makePlayer({ wall: 20 });
    const o = makePlayer({ wall: 10, tower: 13 });
    const r = applyCardEffect(toInput(findCard(103)), p, o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(0);
    // SEBEPOŠKOZENÍ 5 Zeď
    expect(r.player.wall).toBe(15);
  });

  it('103 Tamerlánův děs (25) proti Zdi 19 / Věži 20 → přetečení 6', () => {
    const o = makePlayer({ wall: 19, tower: 20 });
    const r = applyCardEffect(toInput(findCard(103)), makePlayer(), o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(14);
  });

  it('114 Výpad těžké jízdy (12) proti Zdi 10 → přetečení 2', () => {
    const o = makePlayer({ wall: 10, tower: 20 });
    const r = applyCardEffect(toInput(findCard(114)), makePlayer(), o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(18);
  });

  it('105 Křížová výprava: ÚTOK 8 (s přetečením) + PRŮRAZ 4', () => {
    const o = makePlayer({ wall: 5, tower: 20 });
    const r = applyCardEffect(toInput(findCard(105)), makePlayer(), o);
    // 8 → 5 do Zdi, 3 přetečení; pak PRŮRAZ 4
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20 - 3 - 4);
  });

  it('107 Jezdci Apokalypsy: ÚTOK 10 (přetečení) + PRŮRAZ 5', () => {
    const o = makePlayer({ wall: 4, tower: 25 });
    const r = applyCardEffect(toInput(findCard(107)), makePlayer(), o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(25 - 6 - 5);
  });

  it('303 Pekelná síra: ÚTOK 12 (přetečení) + PRŮRAZ 6', () => {
    const o = makePlayer({ wall: 3, tower: 30 });
    const r = applyCardEffect(toInput(findCard(303)), makePlayer(), o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(30 - 9 - 6);
  });

  it('309 Archimédovo zrcadlo: x2 při Zdi > 20, přetečení do Věže + PRŮRAZ 2', () => {
    const o = makePlayer({ wall: 25, tower: 30 });
    const r = applyCardEffect(toInput(findCard(309)), makePlayer(), o);
    // dmg 5*2 = 10 → Zeď 25 → 15, žádné přetečení; PRŮRAZ 2 do Věže
    expect(r.opponent.wall).toBe(15);
    expect(r.opponent.tower).toBe(28);
  });
});

// ============ Podmíněné příplatky ============

describe('podmíněné příplatky – přetečení', () => {
  it('420 Aquila Legionis: ÚTOK 10 s přetečením + PRŮRAZ 5 při vlastní Zdi > 15', () => {
    const p = makePlayer({ wall: 20 });
    const o = makePlayer({ wall: 6, tower: 20 });
    const r = applyCardEffect(toInput(findCard(420)), p, o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20 - 4 - 5);
  });

  it('422 Katapulta: PRŮRAZ 6 + ÚTOK 8 na Zeď s přetečením při Armádě > 10', () => {
    const p = makePlayer({ army: 15 });
    const o = makePlayer({ wall: 5, tower: 20 });
    const r = applyCardEffect(toInput(findCard(422)), p, o);
    // PRŮRAZ 6 → Věž 14; ÚTOK 8 → Zeď 5 → 0, přetečení 3 → Věž 11
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(11);
  });

  it('540 Válečný slon: ÚTOK 12 s přetečením + PRŮRAZ 8 při Armádě > 15', () => {
    const p = makePlayer({ army: 20 });
    const o = makePlayer({ wall: 10, tower: 30 });
    const r = applyCardEffect(toInput(findCard(540)), p, o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(30 - 2 - 8);
  });

  it('549 Trojský kůň: dvojitý PRŮRAZ nechá Zeď nedotčenou', () => {
    const o = makePlayer({ wall: 15, tower: 30 });
    const r = applyCardEffect(toInput(findCard(549)), makePlayer(), o);
    expect(r.opponent.wall).toBe(15);
    expect(r.opponent.tower).toBe(30 - 6 - 6);
  });

  it('555 Řecký oheň: zničená Zeď → přetečení + PRŮRAZ 5', () => {
    const o = makePlayer({ wall: 8, tower: 25, army: 10 });
    const r = applyCardEffect(toInput(findCard(555)), makePlayer(), o);
    // ÚTOK 12 → Zeď 8 → 0, přetečení 4 → Věž 21; PRŮRAZ 5 → 16
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(16);
    expect(r.opponent.army).toBe(7);
  });

  it('557 Obléhací věž: ÚTOK 10 + 5 s jedním společným přetečením', () => {
    const p = makePlayer({ wall: 20 });
    const o = makePlayer({ wall: 12, tower: 25 });
    const r = applyCardEffect(toInput(findCard(557)), p, o);
    // ÚTOK 10 → Zeď 2; ÚTOK 5 → Zeď 0, přetečení 3 → Věž 22
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(22);
  });
});

// ============ Poloviční damage ============

describe('poloviční damage (Zkažené maso) – přetečení', () => {
  it('103 s halfDamage: 12 damage, přetečení 2', () => {
    const o = makePlayer({ wall: 10, tower: 20 });
    const r = applyCardEffect(toInput(findCard(103)), makePlayer(), o, false, { halfDamage: true });
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(18);
  });

  it('105 s halfDamage: ÚTOK 4 + PRŮRAZ 2', () => {
    const o = makePlayer({ wall: 3, tower: 20 });
    const r = applyCardEffect(toInput(findCard(105)), makePlayer(), o, false, { halfDamage: true });
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20 - 1 - 2);
  });
});

// ============ Blok Věže ============

describe('blok Věže – přetečení se zahazuje', () => {
  it('Relikvie Svatých (cannotAttackTower): Zeď padne, Věž zůstane', () => {
    const o = makePlayer({ wall: 10, tower: 13 });
    const r = applyCardEffect(toInput(findCard(103)), makePlayer(), o, false, { cannotAttackTower: true });
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(13);
  });

  it('Relikvie Svatých blokuje i PRŮRAZ (422 Katapulta)', () => {
    const p = makePlayer({ army: 15 });
    const o = makePlayer({ wall: 20, tower: 20 });
    const r = applyCardEffect(toInput(findCard(422)), p, o, false, { cannotAttackTower: true });
    expect(r.opponent.tower).toBe(20);
    // PRŮRAZ 6 přesměrován do Zdi + ÚTOK 8
    expect(r.opponent.wall).toBe(20 - 6 - 8);
  });

  it('Zvedací most (redirectToWall): PRŮRAZ jde do Zdi, přetečení se zahodí', () => {
    // Zeď 15 > 10 → PRŮRAZ 6 + 6, obojí přesměrováno do Zdi
    const o = makePlayer({ wall: 15, tower: 20 });
    const r = applyCardEffect(toInput(findCard(549)), makePlayer(), o, false, { redirectToWall: true });
    expect(r.opponent.tower).toBe(20);
    expect(r.opponent.wall).toBe(3);
  });

  it('Zvedací most: přetečení nad Zeď nesmí ubrat Věž', () => {
    const o = makePlayer({ wall: 4, tower: 20 });
    const r = applyCardEffect(toInput(findCard(103)), makePlayer(), o, false, { redirectToWall: true });
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20);
  });
});

// ============ Pasti a odražená damage ============

describe('pasti – odražená damage a přetečení', () => {
  const trap = (id: number) => findCard(id);

  it('602 Vlčí jáma: odražené 3 přetečou do Věže útočníka', () => {
    const attacker = makePlayer({ wall: 1, tower: 20 });
    const defender = makePlayer({ reactions: [trap(602)] });
    const res = checkPreReactions(findCard(114), attacker, defender);
    expect(res.triggered?.id).toBe(602);
    expect(res.cancelAttack).toBe(true);
    expect(res.player.wall).toBe(0);
    expect(res.player.tower).toBe(18);
  });

  it('603 Nastavené zrcadlo: odráží damage karty s přetečením', () => {
    const attacker = makePlayer({ wall: 2, tower: 20 });
    const defender = makePlayer({ reactions: [trap(603)] });
    const res = checkPreReactions(findCard(103), attacker, defender); // faith attack 25
    expect(res.triggered?.id).toBe(603);
    expect(res.player.wall).toBe(0);
    expect(res.player.tower).toBe(0);
  });

  it('605 Protiútok Legie: 8 damage se přetečením dostane do Věže útočníka', () => {
    const attacker = makePlayer({ wall: 3, tower: 20 });
    const defender = makePlayer({ wall: 0, reactions: [trap(605)] });
    const res = checkPostReactions(findCard(114), attacker, defender);
    expect(res.triggered?.id).toBe(605);
    expect(res.player.wall).toBe(0);
    expect(res.player.tower).toBe(15);
  });

  it('607 Skrytá dýka: PRŮRAZ 5 ignoruje Zeď útočníka', () => {
    const attacker = makePlayer({ wall: 10, tower: 20 });
    const defender = makePlayer({ reactions: [trap(607)] });
    const res = checkPostReactions(findCard(104), attacker, defender); // income card
    expect(res.triggered?.id).toBe(607);
    expect(res.player.wall).toBe(10);
    expect(res.player.tower).toBe(15);
  });

  it('609 Boží hněv: 7 damage útočníkovi s korektním přetečením', () => {
    const attacker = makePlayer({ wall: 2, tower: 20 });
    const defender = makePlayer({ wall: 3, tower: 20, reactions: [trap(609)] });
    const res = checkPostReactions(findCard(305), attacker, defender); // karta bez ÚTOK/PRŮRAZ/POSÍLENÍ/LÉČENÍ
    expect(res.triggered?.id).toBe(609);
    expect(res.player.wall).toBe(0);
    expect(res.player.tower).toBe(15);
    expect(res.opponent.wall).toBe(3);
    expect(res.opponent.tower).toBe(20);
  });

  it('odražená damage respektuje blok Věže útočníka (přetečení se zahodí)', () => {
    const attacker = makePlayer({ wall: 3, tower: 20 });
    const defender = makePlayer({ wall: 0, reactions: [trap(605)] });
    const res = checkPostReactions(findCard(114), attacker, defender, true);
    expect(res.player.wall).toBe(0);
    expect(res.player.tower).toBe(20);
  });

  it('dmgRespectBlock bez bloku funguje jako dealDamage', () => {
    const target = makePlayer({ wall: 4, tower: 10 });
    expect(dmgRespectBlock(target, 9, false, false)).toMatchObject({ wall: 0, tower: 5 });
    expect(dmgRespectBlock(target, 9, false, true)).toMatchObject({ wall: 0, tower: 10 });
  });
});

// ============ Přímé snížení Zdi (nemá přetékat) ============

describe('přímé snížení Zdi nepřetéká', () => {
  it('210 (Zeď soupeře -10) nepoškodí Věž', () => {
    const o = makePlayer({ wall: 4, tower: 20 });
    const r = applyCardEffect(toInput(findCard(210)), makePlayer(), o);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20);
  });

  it('513 (obě Zdi -5) nepoškodí Věže', () => {
    const p = makePlayer({ wall: 2, tower: 20 });
    const o = makePlayer({ wall: 3, tower: 20 });
    const r = applyCardEffect(toInput(findCard(513)), p, o);
    expect(r.player.wall).toBe(0);
    expect(r.player.tower).toBe(20);
    expect(r.opponent.wall).toBe(0);
    expect(r.opponent.tower).toBe(20);
  });

  it('103 SEBEPOŠKOZENÍ 5 Zeď nepřetéká do vlastní Věže', () => {
    const p = makePlayer({ wall: 2, tower: 20 });
    const r = applyCardEffect(toInput(findCard(103)), p, makePlayer());
    expect(r.player.wall).toBe(0);
    expect(r.player.tower).toBe(20);
  });
});
