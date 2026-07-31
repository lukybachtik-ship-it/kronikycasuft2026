/**
 * Weighted faction win scoring.
 *
 * Motivation: playing against a live opponent is worth more than beating the AI,
 * so a multiplayer win adds 3 points to the faction statistics, a win against
 * the AI adds 1 point.
 */

export const FACTION_WIN_POINTS_MULTIPLAYER = 3;
export const FACTION_WIN_POINTS_AI = 1;

export function getFactionWinIncrement(singleplayerMode: boolean): number {
  return singleplayerMode ? FACTION_WIN_POINTS_AI : FACTION_WIN_POINTS_MULTIPLAYER;
}

/**
 * Decides whether THIS client should write the faction win.
 *
 * - Singleplayer: only the human player (player 1) counts, AI wins are ignored.
 * - Multiplayer: both clients observe the same final state, so only the winner's
 *   client writes it — otherwise the faction would get the points twice.
 */
export function shouldRecordFactionWin(params: {
  singleplayerMode: boolean;
  winner: 1 | 2 | null | undefined;
  myPlayerNumber: 1 | 2;
}): boolean {
  const { singleplayerMode, winner, myPlayerNumber } = params;
  if (!winner) return false;
  if (singleplayerMode) return winner === 1;
  return winner === myPlayerNumber;
}
