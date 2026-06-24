/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

// --- Mock @/lib/supabase ---------------------------------------------------
// Channel mock
const channelMock = {
  on: vi.fn().mockReturnThis(),
  subscribe: vi.fn().mockReturnThis(),
};

const removeChannel = vi.fn();

// Per-test responses for the chainable query builder
let mockRoomRow: any = null;
let mockStateRow: any = null;

function makeQuery(table: string) {
  const builder: any = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn(async () => {
      if (table === 'game_rooms') return { data: mockRoomRow, error: mockRoomRow ? null : { message: 'not found' } };
      if (table === 'game_states') return { data: mockStateRow, error: mockStateRow ? null : { message: 'not found' } };
      return { data: null, error: { message: 'unknown table' } };
    }),
    maybeSingle: vi.fn(async () => {
      if (table === 'game_rooms') return { data: mockRoomRow, error: null };
      if (table === 'game_states') return { data: mockStateRow, error: null };
      return { data: null, error: null };
    }),
  };
  return builder;
}

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn((table: string) => makeQuery(table)),
    channel: vi.fn(() => channelMock),
    removeChannel: (...args: any[]) => removeChannel(...args),
  },
}));

import { useMultiplayer } from '../useMultiplayer';

describe('useMultiplayer reconnection', () => {
  beforeEach(() => {
    // @ts-ignore – jsdom doesn't expose sessionStorage by default in this env
    if (typeof sessionStorage === 'undefined') {
      // @ts-ignore
      globalThis.sessionStorage = {
        store: {} as Record<string, string>,
        getItem(key: string) { return this.store[key] ?? null; },
        setItem(key: string, value: string) { this.store[key] = value; },
        removeItem(key: string) { delete this.store[key]; },
        clear() { this.store = {}; },
        length: 0,
        key() { return null; },
      };
    }
    sessionStorage.clear();
    mockRoomRow = null;
    mockStateRow = null;
    channelMock.on.mockClear();
    channelMock.subscribe.mockClear();
    removeChannel.mockClear();
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('starts idle when no session is persisted', () => {
    const { result } = renderHook(() => useMultiplayer());
    expect(result.current.status).toBe('idle');
    expect(result.current.roomCode).toBe('');
    expect(result.current.playerNumber).toBe(1);
    expect(result.current.gameState).toBeNull();
  });

  it('restores playerNumber, roomCode and game state from sessionStorage on mount', async () => {
    sessionStorage.setItem('mp-session', JSON.stringify({
      playerId: 'pid-xyz',
      playerNumber: 2,
      roomId: 'room-abc',
      roomCode: 'ABCD',
      myName: 'Bob',
    }));

    mockRoomRow = {
      id: 'room-abc',
      code: 'ABCD',
      status: 'playing',
      player1_name: 'Alice',
      player2_name: 'Bob',
      player1_faction: 'romans',
      player2_faction: 'teutonic',
    };
    mockStateRow = {
      room_id: 'room-abc',
      state: {
        roomCode: 'ABCD',
        currentTurn: 1,
        turnNumber: 7,
        stateVersion: 12,
        player1: { name: 'Alice' },
        player2: { name: 'Bob' },
        phase: 'action',
        winner: null,
      },
    };

    const { result } = renderHook(() => useMultiplayer());

    await waitFor(() => expect(result.current.status).toBe('playing'));
    expect(result.current.playerNumber).toBe(2);
    expect(result.current.roomCode).toBe('ABCD');
    expect(result.current.opponentName).toBe('Alice');
    expect(result.current.opponentFaction).toBe('romans');
    expect(result.current.gameState?.turnNumber).toBe(7);
    expect(result.current.gameState?.stateVersion).toBe(12);
  });

  it('clears persisted session and stays idle when restored room is finished', async () => {
    sessionStorage.setItem('mp-session', JSON.stringify({
      playerId: 'pid', playerNumber: 1, roomId: 'room-fin', roomCode: 'XXXX', myName: 'A',
    }));
    mockRoomRow = { id: 'room-fin', status: 'finished', player1_name: 'A', player2_name: 'B' };

    const { result } = renderHook(() => useMultiplayer());

    await waitFor(() => {
      // After async restore attempt, session should be cleared
      expect(sessionStorage.getItem('mp-session')).toBeNull();
    });
    expect(result.current.status).toBe('idle');
  });

  it('clears persisted session when restored room no longer exists', async () => {
    sessionStorage.setItem('mp-session', JSON.stringify({
      playerId: 'pid', playerNumber: 1, roomId: 'room-gone', roomCode: 'GONE', myName: 'A',
    }));
    mockRoomRow = null; // .single() will return error

    renderHook(() => useMultiplayer());

    await waitFor(() => {
      expect(sessionStorage.getItem('mp-session')).toBeNull();
    });
  });

  it('leaveRoom removes channels, clears session and resets state', async () => {
    sessionStorage.setItem('mp-session', JSON.stringify({
      playerId: 'pid', playerNumber: 2, roomId: 'room-abc', roomCode: 'ABCD', myName: 'Bob',
    }));
    mockRoomRow = { id: 'room-abc', status: 'playing', player1_name: 'A', player2_name: 'Bob', player1_faction: 'romans', player2_faction: 'teutonic' };
    mockStateRow = { room_id: 'room-abc', state: { roomCode: 'ABCD', currentTurn: 1, turnNumber: 1, stateVersion: 1, player1: {}, player2: {}, phase: 'action', winner: null } };

    const { result } = renderHook(() => useMultiplayer());
    await waitFor(() => expect(result.current.status).toBe('playing'));

    act(() => { result.current.leaveRoom(); });

    expect(result.current.status).toBe('idle');
    expect(result.current.roomCode).toBe('');
    expect(result.current.gameState).toBeNull();
    expect(sessionStorage.getItem('mp-session')).toBeNull();
    expect(removeChannel).toHaveBeenCalled();
  });
});
