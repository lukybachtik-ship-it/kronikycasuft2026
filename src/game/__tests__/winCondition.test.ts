import { describe, it, expect } from 'vitest';
import { createGameState, checkWinCondition, applyIncome } from '@/game/gameLogic';

describe('dominance', () => {
  it('triggers at 150 total resources', () => {
    const s = createGameState('X','A','romans','B','papal');
    s.player1 = { ...s.player1, materials: 60, faith: 50, army: 40 };
    const r = checkWinCondition(s);
    expect(r.winner).toBe(1);
    expect(r.winCondition).toBe('dominance');
  });
  it('does not trigger below 150', () => {
    const s = createGameState('X','A','romans','B','papal');
    s.player1 = { ...s.player1, materials: 60, faith: 50, army: 39 };
    expect(checkWinCondition(s).winner).toBeNull();
  });
});

describe('priorita podmínek vítězství', () => {
  it('zničení Věže má přednost před nadvládou surovinami soupeře (soupeř = player1)', () => {
    const s = createGameState('X','A','romans','B','papal');
    // player1 má 150+ surovin, ale jeho Věž padla → vyhrává player2 zničením
    s.player1 = { ...s.player1, tower: 0, materials: 60, faith: 50, army: 60 };
    const r = checkWinCondition(s);
    expect(r.winner).toBe(2);
    expect(r.winCondition).toBe('destruction');
  });

  it('zničení Věže má přednost i když má 150+ surovin player2', () => {
    const s = createGameState('X','A','romans','B','papal');
    s.player2 = { ...s.player2, tower: 0, materials: 60, faith: 50, army: 60 };
    const r = checkWinCondition(s);
    expect(r.winner).toBe(1);
    expect(r.winCondition).toBe('destruction');
  });

  it('zničení Věže má přednost před dostavěním Věže (50) soupeře', () => {
    const s = createGameState('X','A','romans','B','papal');
    s.player1 = { ...s.player1, tower: 0 };
    s.player2 = { ...s.player2, tower: 60 };
    const r = checkWinCondition(s);
    expect(r.winner).toBe(2);
    expect(r.winCondition).toBe('destruction');
  });

  it('už rozhodnutá výhra zničením se nepřepíše pozdějším přepočtem se surovinami', () => {
    const s = createGameState('X','A','romans','B','papal');
    s.player2 = { ...s.player2, tower: 0 };
    const first = checkWinCondition(s);
    expect(first.winCondition).toBe('destruction');
    // Simulace: poražený hráč získá příjmem 150+ surovin, stav se přepočítá znovu
    const after = checkWinCondition({
      ...first,
      player2: applyIncome({ ...first.player2, materials: 70, faith: 60, army: 30 }),
    });
    expect(after.winner).toBe(1);
    expect(after.winCondition).toBe('destruction');
  });

  it('příjem na začátku kola vyhraje surovinami jen pokud stojí obě Věže', () => {
    const s = createGameState('X','A','romans','B','papal');
    s.player2 = { ...s.player2, materials: 60, faith: 50, army: 39 };
    const withIncome = { ...s, player2: applyIncome(s.player2) };
    const r = checkWinCondition(withIncome);
    expect(r.winner).toBe(2);
    expect(r.winCondition).toBe('dominance');
  });
});
