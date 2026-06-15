import { describe, it, expect } from 'vitest';
import { shouldAcceptIncoming } from '../multiplayerState';
import { GameState } from '@/game/types';

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    roomCode: 'TEST',
    player1: {} as any,
    player2: {} as any,
    currentTurn: 1,
    phase: 'action',
    lastPlayedCard: null,
    winner: null,
    winCondition: null,
    turnNumber: 1,
    stateVersion: 1,
    ...overrides,
  };
}

describe('shouldAcceptIncoming', () => {
  it('accepts when there is no previous state', () => {
    expect(shouldAcceptIncoming(null, makeState())).toBe(true);
  });

  it('accepts when incoming stateVersion is higher', () => {
    const prev = makeState({ stateVersion: 5, turnNumber: 10 });
    const next = makeState({ stateVersion: 6, turnNumber: 11 });
    expect(shouldAcceptIncoming(prev, next)).toBe(true);
  });

  it('rejects when incoming stateVersion is lower (stale echo)', () => {
    const prev = makeState({ stateVersion: 10, turnNumber: 20 });
    const stale = makeState({ stateVersion: 8, turnNumber: 18 });
    expect(shouldAcceptIncoming(prev, stale)).toBe(false);
  });

  it('rejects out-of-order realtime even if turnNumber is higher', () => {
    // Defensive: a stale message must never overwrite even if turnNumber looks newer
    const prev = makeState({ stateVersion: 10, turnNumber: 20 });
    const stale = makeState({ stateVersion: 9, turnNumber: 99 });
    expect(shouldAcceptIncoming(prev, stale)).toBe(false);
  });

  it('uses turnNumber as tiebreaker when stateVersion is equal', () => {
    const prev = makeState({ stateVersion: 5, turnNumber: 10 });
    const sameVerNewer = makeState({ stateVersion: 5, turnNumber: 11 });
    const sameVerOlder = makeState({ stateVersion: 5, turnNumber: 9 });
    expect(shouldAcceptIncoming(prev, sameVerNewer)).toBe(true);
    expect(shouldAcceptIncoming(prev, sameVerOlder)).toBe(false);
  });

  it('treats missing stateVersion as 0', () => {
    const prev = makeState({ stateVersion: undefined, turnNumber: 5 });
    const next = makeState({ stateVersion: 1, turnNumber: 5 });
    expect(shouldAcceptIncoming(prev, next)).toBe(true);
  });

  it('handles identical states (idempotent realtime echo)', () => {
    const s = makeState({ stateVersion: 3, turnNumber: 7 });
    expect(shouldAcceptIncoming(s, { ...s })).toBe(true);
  });
});
