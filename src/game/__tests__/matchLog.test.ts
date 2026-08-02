import { describe, it, expect } from 'vitest';
import { buildMatchLog } from '../matchLog';
import { GameState } from '../types';

function makeState(overrides: Partial<GameState> = {}): GameState {
  const base: any = {
    roomCode: 'AB12',
    player1: { name: 'Marek', faction: 'romans' },
    player2: { name: 'Petr', faction: 'papal' },
    currentTurn: 1,
    phase: 'action',
    lastPlayedCard: null,
    winner: 1,
    winCondition: 'destruction',
    turnNumber: 12,
    leadersEnabled: true,
    playLog: [
      { turn: 1, playerName: 'Marek', cardName: 'Kamenolom', cardId: 101 },
      { turn: 2, playerName: 'Petr', cardName: 'Boje v Římě', cardId: 204 },
      { turn: 3, playerName: 'Marek', cardName: 'Pomsta za Vara', cardId: 105 },
    ],
  };
  return { ...base, ...overrides } as GameState;
}

describe('buildMatchLog', () => {
  it('builds a multiplayer match row', () => {
    const { match } = buildMatchLog({
      state: makeState(),
      gameKey: 'AB12',
      singleplayerMode: false,
      roomCode: 'AB12',
      factionsEnabled: true,
    });
    expect(match).toMatchObject({
      game_key: 'AB12',
      mode: 'multiplayer',
      room_code: 'AB12',
      ai_difficulty: null,
      player1_name: 'Marek',
      player2_faction: 'papal',
      factions_enabled: true,
      leaders_enabled: true,
      winner: 1,
      win_condition: 'destruction',
      turns: 12,
    });
  });

  it('records AI difficulty and no room code in singleplayer', () => {
    const { match } = buildMatchLog({
      state: makeState(),
      gameKey: 'sp-1',
      singleplayerMode: true,
      aiDifficulty: 'hard',
      roomCode: '',
      factionsEnabled: true,
    });
    expect(match.mode).toBe('singleplayer');
    expect(match.ai_difficulty).toBe('hard');
    expect(match.room_code).toBeNull();
  });

  it('maps every played card with player number, order and win flag', () => {
    const { plays } = buildMatchLog({
      state: makeState(),
      gameKey: 'AB12',
      singleplayerMode: false,
      roomCode: 'AB12',
      factionsEnabled: true,
    });
    expect(plays).toHaveLength(3);
    expect(plays[0]).toMatchObject({
      turn: 1,
      play_index: 0,
      card_id: 101,
      card_name: 'Kamenolom',
      player_number: 1,
      player_faction: 'romans',
      player_won: true,
    });
    expect(plays[1]).toMatchObject({ player_number: 2, player_faction: 'papal', player_won: false });
    expect(plays[2].play_index).toBe(2);
  });

  it('omits factions when factions mode is off', () => {
    const { match, plays } = buildMatchLog({
      state: makeState(),
      gameKey: 'sp-2',
      singleplayerMode: true,
      factionsEnabled: false,
    });
    expect(match.player1_faction).toBeNull();
    expect(match.player2_faction).toBeNull();
    expect(plays.every(p => p.player_faction === null)).toBe(true);
  });

  it('records wall/tower snapshots before and after a card', () => {
    const { plays } = buildMatchLog({
      state: makeState({
        playLog: [
          {
            turn: 4,
            playerName: 'Marek',
            cardName: 'Katapulta',
            cardId: 120,
            selfTowerBefore: 20,
            selfWallBefore: 8,
            selfTowerAfter: 20,
            selfWallAfter: 8,
            oppTowerBefore: 18,
            oppWallBefore: 5,
            oppTowerAfter: 12,
            oppWallAfter: 0,
          },
        ],
      }),
      gameKey: 'AB12',
      singleplayerMode: false,
      roomCode: 'AB12',
      factionsEnabled: true,
    });
    expect(plays[0]).toMatchObject({
      self_tower_before: 20,
      self_wall_before: 8,
      opp_tower_before: 18,
      opp_wall_before: 5,
      opp_tower_after: 12,
      opp_wall_after: 0,
    });
  });

  it('leaves snapshots empty for legacy log entries', () => {
    const { plays } = buildMatchLog({
      state: makeState(),
      gameKey: 'AB12',
      singleplayerMode: false,
      factionsEnabled: true,
    });
    expect(plays[0].self_tower_before).toBeNull();
    expect(plays[0].opp_wall_after).toBeNull();
  });

  it('handles an empty play log', () => {
    const { plays } = buildMatchLog({
      state: makeState({ playLog: [] }),
      gameKey: 'x',
      singleplayerMode: true,
      factionsEnabled: true,
    });
    expect(plays).toEqual([]);
  });
});
