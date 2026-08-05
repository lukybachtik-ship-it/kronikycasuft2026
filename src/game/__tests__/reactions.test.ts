import { describe, it, expect } from 'vitest';
import { checkPreReactions, checkPostReactions, hasNoCombatKeyword } from '../reactions';
import { ALL_CARDS } from '../cards';
import type { PlayerState, Card } from '../types';

function makePlayer(overrides: Partial<PlayerState> = {}): any {
  return {
    name: 'P', tower: 20, wall: 10, materials: 10, faith: 10, army: 10,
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

function anyCard(pred: (c: Card) => boolean): Card {
  const c = ALL_CARDS.find(c => !c.isReaction && pred(c));
  if (!c) throw new Error('no matching card');
  return c;
}

const attackArmy = anyCard(c => c.effectType === 'attack' && c.resourceType === 'army' && c.effectValue > 0 && c.effectValue <= 10);
const attackFaith = anyCard(c => c.effectType === 'attack' && c.resourceType === 'faith' && c.effectValue > 0 && c.effectValue <= 10);
const attackBig = anyCard(c => c.effectType === 'attack' && c.effectValue > 10);
const incomeCard = anyCard(c => c.effectType === 'income');
const specialCard = anyCard(c => c.effectType === 'special');
const defenseCard = anyCard(c => c.effectType === 'defense');
const plainCard = anyCard(c => hasNoCombatKeyword(c));

// ============ 601 Zvedací most ============

describe('601 Zvedací most', () => {
  it('spustí se na útok, přidá 10 Zeď a přesměruje útok do Zdi', () => {
    const attacker = makePlayer();
    const defender = makePlayer({ reactions: [findCard(601)] });
    const r = checkPreReactions(attackArmy, attacker, defender);
    expect(r.triggered?.id).toBe(601);
    expect(r.opponent.wall).toBe(20);
    expect(r.redirectToWall).toBe(true);
    expect(r.cancelAttack).toBe(false);
  });

  it('nespustí se na neútočnou kartu', () => {
    const r = checkPreReactions(incomeCard, makePlayer(), makePlayer({ reactions: [findCard(601)] }));
    expect(r.triggered).toBeNull();
    expect(r.redirectToWall).toBe(false);
  });

  it('past po spuštění odchází do odhazovacího balíčku majitele', () => {
    const r = checkPreReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(601)] }));
    expect(r.opponent.reactions).toHaveLength(0);
    expect(r.opponent.discard.map(c => c.id)).toContain(601);
  });
});

// ============ 602 Vlčí jáma ============

describe('602 Vlčí jáma', () => {
  it('zruší útok Armádou a dá 3 poškození útočníkovi', () => {
    const r = checkPreReactions(attackArmy, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(602)] }));
    expect(r.triggered?.id).toBe(602);
    expect(r.cancelAttack).toBe(true);
    expect(r.player.tower).toBe(17);
  });

  it('nespustí se na útok Vírou', () => {
    const r = checkPreReactions(attackFaith, makePlayer(), makePlayer({ reactions: [findCard(602)] }));
    expect(r.triggered).toBeNull();
  });

  it('respektuje ochranu Věže útočníka', () => {
    const r = checkPreReactions(attackArmy, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(602)] }), true);
    expect(r.player.tower).toBe(20);
  });
});

// ============ 603 Nastavené zrcadlo ============

describe('603 Nastavené zrcadlo', () => {
  it('zruší útok Vírou a odrazí poškození zpět', () => {
    const r = checkPreReactions(attackFaith, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(603)] }));
    expect(r.triggered?.id).toBe(603);
    expect(r.cancelAttack).toBe(true);
    expect(r.player.tower).toBe(20 - attackFaith.effectValue);
  });

  it('nespustí se na kartu Příjmu', () => {
    const r = checkPreReactions(incomeCard, makePlayer(), makePlayer({ reactions: [findCard(603)] }));
    expect(r.triggered).toBeNull();
  });
});

// ============ 606 Úplatek generálovi ============

describe('606 Úplatek generálovi', () => {
  it('zruší útok > 10 a převezme Armádu útočníka', () => {
    const r = checkPreReactions(attackBig, makePlayer({ army: 12 }), makePlayer({ reactions: [findCard(606)], army: 3 }));
    expect(r.triggered?.id).toBe(606);
    expect(r.cancelAttack).toBe(true);
    expect(r.player.army).toBe(0);
    expect(r.opponent.army).toBe(15);
  });

  it('nespustí se na slabší útok', () => {
    const weak = anyCard(c => c.effectType === 'attack' && c.effectValue <= 10);
    const r = checkPreReactions(weak, makePlayer(), makePlayer({ reactions: [findCard(606)] }));
    expect(r.triggered).toBeNull();
  });
});

// ============ 604 Mučednictví ============

describe('604 Mučednictví', () => {
  it('při Věži < 10 vyléčí majiteli 15 Věž', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(604)], tower: 5 }));
    expect(r.triggered?.id).toBe(604);
    expect(r.opponent.tower).toBe(20);
    expect(r.player.tower).toBe(20);
  });

  it('nespustí se při Věži >= 10', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(604)], tower: 10 }));
    expect(r.triggered).toBeNull();
  });

  it('nespustí se, když je Věž již na 0 (hra skončila)', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(604)], tower: 0 }));
    expect(r.triggered).toBeNull();
  });
});

// ============ 605 Protiútok Legie ============

describe('605 Protiútok Legie', () => {
  it('po zničení Zdi dá 8 poškození útočníkovi', () => {
    const r = checkPostReactions(attackArmy, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(605)], wall: 0 }));
    expect(r.triggered?.id).toBe(605);
    expect(r.player.tower).toBe(12);
  });

  it('nespustí se, pokud Zeď stojí', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(605)], wall: 4 }));
    expect(r.triggered).toBeNull();
  });

  it('respektuje ochranu Věže útočníka', () => {
    const r = checkPostReactions(attackArmy, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(605)], wall: 0 }), true);
    expect(r.player.tower).toBe(20);
  });
});

// ============ 607 Skrytá dýka ============

describe('607 Skrytá dýka', () => {
  it('na kartu Příjmu dá PRŮRAZ 5 (ignoruje Zeď)', () => {
    const r = checkPostReactions(incomeCard, makePlayer({ wall: 10 }), makePlayer({ reactions: [findCard(607)] }));
    expect(r.triggered?.id).toBe(607);
    expect(r.player.wall).toBe(10);
    expect(r.player.tower).toBe(15);
  });

  it('nespustí se na útok', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(607)] }));
    expect(r.triggered).toBeNull();
  });

  it('průraz respektuje ochranu Věže útočníka (jde do Zdi)', () => {
    const r = checkPostReactions(incomeCard, makePlayer({ wall: 10 }), makePlayer({ reactions: [findCard(607)] }), true);
    expect(r.player.tower).toBe(20);
    expect(r.player.wall).toBe(5);
  });
});

// ============ 608 Falešný ústup ============

describe('608 Falešný ústup', () => {
  it('dá +5 Armáda a +5 Suroviny MAJITELI pasti, ne útočníkovi', () => {
    const r = checkPostReactions(attackArmy, makePlayer({ army: 10, materials: 10 }), makePlayer({ reactions: [findCard(608)], army: 1, materials: 2 }));
    expect(r.triggered?.id).toBe(608);
    expect(r.opponent.army).toBe(6);
    expect(r.opponent.materials).toBe(7);
    expect(r.player.army).toBe(10);
    expect(r.player.materials).toBe(10);
  });

  it('funguje i v zrcadlovém zápase (stejné jméno i frakce)', () => {
    const attacker = makePlayer({ name: 'Nikol', army: 8, materials: 8 });
    const defender = makePlayer({ name: 'Nikol', army: 8, materials: 8, reactions: [findCard(608)] });
    const r = checkPostReactions(attackArmy, attacker, defender);
    expect(r.opponent.army).toBe(13);
    expect(r.player.army).toBe(8);
  });

  it('nespustí se na neútočnou kartu', () => {
    const r = checkPostReactions(defenseCard, makePlayer(), makePlayer({ reactions: [findCard(608)] }));
    expect(r.triggered).toBeNull();
  });
});

// ============ 609 Boží hněv ============

describe('609 Boží hněv', () => {
  it('na kartu bez ÚTOK/PRŮRAZ/POSÍLENÍ/LÉČENÍ dá 7 poškození útočníkovi', () => {
    const r = checkPostReactions(plainCard, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(609)], wall: 0 }));
    expect(r.triggered?.id).toBe(609);
    expect(r.player.tower).toBe(13);
    expect(r.opponent.tower).toBe(20);
  });

  it('nespustí se na útočnou kartu', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(609)] }));
    expect(r.triggered).toBeNull();
  });

  it('nespustí se na obrannou kartu (POSÍLENÍ/LÉČENÍ)', () => {
    const r = checkPostReactions(defenseCard, makePlayer(), makePlayer({ reactions: [findCard(609)] }));
    expect(r.triggered).toBeNull();
  });

  it('past se dostane do odhazovacího balíčku', () => {
    const r = checkPostReactions(plainCard, makePlayer(), makePlayer({ reactions: [findCard(609)] }));
    expect(r.opponent.reactions).toHaveLength(0);
    expect(r.opponent.discard.map(c => c.id)).toContain(609);
  });

  it('respektuje ochranu Věže útočníka', () => {
    const r = checkPostReactions(plainCard, makePlayer({ wall: 0 }), makePlayer({ reactions: [findCard(609)], wall: 0 }), true);
    expect(r.player.tower).toBe(20);
  });
});

// ============ 610 Časová kapsa ============

describe('610 Časová kapsa', () => {
  it('zachrání Věž na 1 a dá majiteli tah navíc', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(610)], tower: 0 }));
    expect(r.triggered?.id).toBe(610);
    expect(r.opponent.tower).toBe(1);
    expect(r.grantPlayAgain).toBe(true);
  });

  it('nespustí se, dokud Věž stojí', () => {
    const r = checkPostReactions(attackArmy, makePlayer(), makePlayer({ reactions: [findCard(610)], tower: 3 }));
    expect(r.triggered).toBeNull();
    expect(r.grantPlayAgain).toBe(false);
  });
});

// ============ Průřezové vlastnosti ============

describe('pasti — obecná pravidla', () => {
  it('na jednu zahranou kartu se spustí maximálně jedna past (pre)', () => {
    const defender = makePlayer({ reactions: [findCard(601), findCard(602)] });
    const r = checkPreReactions(attackArmy, makePlayer(), defender);
    expect(r.opponent.reactions).toHaveLength(1);
  });

  it('na jednu zahranou kartu se spustí maximálně jedna past (post)', () => {
    const defender = makePlayer({ reactions: [findCard(608), findCard(604)], tower: 5, wall: 0 });
    const r = checkPostReactions(attackArmy, makePlayer(), defender);
    expect(r.opponent.reactions).toHaveLength(1);
  });

  it('vlastní pasti hráče, který kartu zahrál, se nespouštějí', () => {
    const attacker = makePlayer({ reactions: [findCard(601), findCard(608)] });
    const r = checkPreReactions(attackArmy, attacker, makePlayer());
    expect(r.triggered).toBeNull();
    const r2 = checkPostReactions(attackArmy, attacker, makePlayer());
    expect(r2.triggered).toBeNull();
    expect(r2.player.reactions).toHaveLength(2);
  });

  it('bez pastí se stav hráčů nemění', () => {
    const a = makePlayer();
    const d = makePlayer();
    const r = checkPreReactions(attackArmy, a, d);
    expect(r.player).toEqual(a);
    expect(r.opponent.tower).toBe(d.tower);
    const r2 = checkPostReactions(attackArmy, a, d);
    expect(r2.triggered).toBeNull();
  });

  it('nemutuje vstupní stavy ani kartu pasti', () => {
    const trap = findCard(601);
    const defender = makePlayer({ reactions: [trap], wall: 10 });
    checkPreReactions(attackArmy, makePlayer(), defender);
    expect(defender.wall).toBe(10);
    expect(defender.reactions).toHaveLength(1);
    expect(trap).toEqual(findCard(601));
  });

  it('všechny pasti 601-610 mají implementované chování', () => {
    const ids = [601, 602, 603, 604, 605, 606, 607, 608, 609, 610];
    for (const id of ids) {
      const trap = findCard(id);
      expect(trap.isReaction).toBe(true);
      const cards = [attackArmy, attackFaith, attackBig, incomeCard, specialCard, defenseCard, plainCard];
      const towers = [0, 5];
      const anyTrigger = cards.some(c => towers.some(t => {
        const pre = checkPreReactions(c, makePlayer(), makePlayer({ reactions: [trap], tower: t, wall: 0 }));
        const post = checkPostReactions(c, makePlayer(), makePlayer({ reactions: [trap], tower: t, wall: 0 }));
        return pre.triggered !== null || post.triggered !== null;
      }));
      expect(anyTrigger, `past ${id} se nikdy nespustí`).toBe(true);
    }
  });
});
