import { GameState } from '@/game/types';

/**
 * Decide whether an incoming realtime state should replace the current local state.
 * Rejects strictly-older versions to defend against out-of-order realtime delivery.
 *
 * Rules (highest priority first):
 * 1. No previous state → accept.
 * 2. incoming.stateVersion > prev.stateVersion → accept.
 * 3. incoming.stateVersion < prev.stateVersion → reject (stale).
 * 4. Equal version → accept iff incoming.turnNumber >= prev.turnNumber.
 */
export function shouldAcceptIncoming(prev: GameState | null, incoming: GameState): boolean {
  if (!prev) return true;
  const prevV = prev.stateVersion ?? 0;
  const incV = incoming.stateVersion ?? 0;
  if (incV > prevV) return true;
  if (incV < prevV) return false;
  return incoming.turnNumber >= prev.turnNumber;
}
