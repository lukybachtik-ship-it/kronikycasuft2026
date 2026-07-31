import { describe, it, expect } from 'vitest';
import {
  getFactionWinIncrement,
  shouldRecordFactionWin,
  FACTION_WIN_POINTS_AI,
  FACTION_WIN_POINTS_MULTIPLAYER,
} from '../winStats';

describe('weighted faction win points', () => {
  it('gives 3 points for a game against a live opponent', () => {
    expect(getFactionWinIncrement(false)).toBe(3);
    expect(FACTION_WIN_POINTS_MULTIPLAYER).toBe(3);
  });

  it('gives 1 point for a game against the AI', () => {
    expect(getFactionWinIncrement(true)).toBe(1);
    expect(FACTION_WIN_POINTS_AI).toBe(1);
  });
});

describe('shouldRecordFactionWin', () => {
  it('records nothing when there is no winner', () => {
    expect(shouldRecordFactionWin({ singleplayerMode: true, winner: null, myPlayerNumber: 1 })).toBe(false);
    expect(shouldRecordFactionWin({ singleplayerMode: false, winner: null, myPlayerNumber: 2 })).toBe(false);
  });

  it('singleplayer: records only the human win, not the AI win', () => {
    expect(shouldRecordFactionWin({ singleplayerMode: true, winner: 1, myPlayerNumber: 1 })).toBe(true);
    expect(shouldRecordFactionWin({ singleplayerMode: true, winner: 2, myPlayerNumber: 1 })).toBe(false);
  });

  it('multiplayer: only the winner client writes, so points are not doubled', () => {
    // winner is player 1 -> client 1 writes, client 2 does not
    expect(shouldRecordFactionWin({ singleplayerMode: false, winner: 1, myPlayerNumber: 1 })).toBe(true);
    expect(shouldRecordFactionWin({ singleplayerMode: false, winner: 1, myPlayerNumber: 2 })).toBe(false);
    // winner is player 2 -> client 2 writes, client 1 does not
    expect(shouldRecordFactionWin({ singleplayerMode: false, winner: 2, myPlayerNumber: 2 })).toBe(true);
    expect(shouldRecordFactionWin({ singleplayerMode: false, winner: 2, myPlayerNumber: 1 })).toBe(false);
  });

  it('exactly one client contributes exactly 3 points per multiplayer game', () => {
    const clients: (1 | 2)[] = [1, 2];
    const total = clients.reduce(
      (sum, myPlayerNumber) =>
        sum +
        (shouldRecordFactionWin({ singleplayerMode: false, winner: 2, myPlayerNumber })
          ? getFactionWinIncrement(false)
          : 0),
      0,
    );
    expect(total).toBe(3);
  });
});
