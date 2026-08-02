import { GameState } from './types';
import { supabase } from '@/lib/supabase';

export interface MatchLogRow {
  game_key: string;
  mode: 'singleplayer' | 'multiplayer';
  ai_difficulty: string | null;
  room_code: string | null;
  player1_name: string | null;
  player2_name: string | null;
  player1_faction: string | null;
  player2_faction: string | null;
  factions_enabled: boolean;
  leaders_enabled: boolean;
  winner: number | null;
  win_condition: string | null;
  turns: number | null;
}

export interface MatchCardPlayRow {
  turn: number;
  play_index: number;
  card_id: number;
  card_name: string;
  player_name: string | null;
  player_number: number | null;
  player_faction: string | null;
  player_won: boolean;
  self_tower_before: number | null;
  self_wall_before: number | null;
  self_tower_after: number | null;
  self_wall_after: number | null;
  opp_tower_before: number | null;
  opp_wall_before: number | null;
  opp_tower_after: number | null;
  opp_wall_after: number | null;
}

export interface BuildMatchLogParams {
  state: GameState;
  gameKey: string;
  singleplayerMode: boolean;
  aiDifficulty?: string | null;
  roomCode?: string | null;
  factionsEnabled: boolean;
}

/**
 * Pure builder: turns a finished GameState into the DB payload
 * (one match row + one row per played card).
 */
export function buildMatchLog(params: BuildMatchLogParams): {
  match: MatchLogRow;
  plays: MatchCardPlayRow[];
} {
  const { state, gameKey, singleplayerMode, aiDifficulty, roomCode, factionsEnabled } = params;

  const match: MatchLogRow = {
    game_key: gameKey,
    mode: singleplayerMode ? 'singleplayer' : 'multiplayer',
    ai_difficulty: singleplayerMode ? (aiDifficulty ?? null) : null,
    room_code: singleplayerMode ? null : (roomCode || null),
    player1_name: state.player1?.name ?? null,
    player2_name: state.player2?.name ?? null,
    player1_faction: factionsEnabled ? (state.player1?.faction ?? null) : null,
    player2_faction: factionsEnabled ? (state.player2?.faction ?? null) : null,
    factions_enabled: factionsEnabled,
    leaders_enabled: !!state.leadersEnabled,
    winner: state.winner ?? null,
    win_condition: state.winCondition ?? null,
    turns: state.turnNumber ?? null,
  };

  // Map log entries back to player numbers by name (names are unique per match in practice).
  const p1Name = state.player1?.name;
  const p2Name = state.player2?.name;

  const plays: MatchCardPlayRow[] = (state.playLog || []).map((entry, index) => {
    let playerNumber: number | null = null;
    if (entry.playerName === p1Name) playerNumber = 1;
    else if (entry.playerName === p2Name) playerNumber = 2;

    const faction = playerNumber === 1 ? state.player1?.faction : playerNumber === 2 ? state.player2?.faction : null;

    return {
      turn: entry.turn,
      play_index: index,
      card_id: entry.cardId,
      card_name: entry.cardName,
      player_name: entry.playerName ?? null,
      player_number: playerNumber,
      player_faction: factionsEnabled ? (faction ?? null) : null,
      player_won: playerNumber !== null && state.winner === playerNumber,
      self_tower_before: entry.selfTowerBefore ?? null,
      self_wall_before: entry.selfWallBefore ?? null,
      self_tower_after: entry.selfTowerAfter ?? null,
      self_wall_after: entry.selfWallAfter ?? null,
      opp_tower_before: entry.oppTowerBefore ?? null,
      opp_wall_before: entry.oppWallBefore ?? null,
      opp_tower_after: entry.oppTowerAfter ?? null,
      opp_wall_after: entry.oppWallAfter ?? null,
    };
  });

  return { match, plays };
}

/**
 * Best-effort persistence of a finished match log. Never throws — failures are
 * logged and ignored so gameplay is unaffected.
 */
export async function saveMatchLog(params: BuildMatchLogParams): Promise<boolean> {
  try {
    const { match, plays } = buildMatchLog(params);

    // Written through a security-definer function: clients may write logs but never read them.
    const { error } = await supabase.rpc('record_match_log' as any, {
      _match: match as any,
      _plays: plays as any,
    });

    if (error) {
      console.warn('[matchLog] failed to record match log', error);
      return false;
    }
    return true;
  } catch (e) {
    console.warn('[matchLog] unexpected error', e);
    return false;
  }
}

