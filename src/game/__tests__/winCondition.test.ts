import { describe, it, expect } from 'vitest';
import { createGameState, checkWinCondition } from '@/game/gameLogic';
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
