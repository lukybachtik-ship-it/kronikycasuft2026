import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Faction, GameState } from '@/game/types';
import { createGameState } from '@/game/gameLogic';

export type MultiplayerStatus = 'idle' | 'creating' | 'joining' | 'waiting' | 'faction_select' | 'playing' | 'finished' | 'error';

interface UseMultiplayerReturn {
  status: MultiplayerStatus;
  roomCode: string;
  playerId: string;
  playerNumber: 1 | 2;
  opponentName: string | null;
  opponentFaction: Faction | null;
  gameState: GameState | null;
  error: string | null;
  createRoom: (playerName: string) => Promise<void>;
  joinRoom: (playerName: string, code: string) => Promise<void>;
  selectFaction: (faction: Faction) => Promise<void>;
  startBasicGame: () => Promise<void>;
  updateGameState: (state: GameState) => Promise<void>;
  leaveRoom: () => void;
}

const SS_KEY = 'mp-session';

interface PersistedSession {
  playerId: string;
  playerNumber: 1 | 2;
  roomId: string;
  roomCode: string;
  myName: string;
}

function loadSession(): PersistedSession | null {
  try {
    const raw = sessionStorage.getItem(SS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveSession(s: PersistedSession) {
  try { sessionStorage.setItem(SS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

function clearSession() {
  try { sessionStorage.removeItem(SS_KEY); } catch { /* ignore */ }
}

function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 12);
}

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

/**
 * Decide whether an incoming realtime state should replace the current local state.
 * Reject strictly-older versions to defend against out-of-order realtime delivery.
 */
function shouldAcceptIncoming(prev: GameState | null, incoming: GameState): boolean {
  if (!prev) return true;
  const prevV = prev.stateVersion ?? 0;
  const incV = incoming.stateVersion ?? 0;
  if (incV > prevV) return true;
  if (incV < prevV) {
    console.warn('[MP] dropping stale realtime state', { incV, prevV, incTurn: incoming.turnNumber, prevTurn: prev.turnNumber });
    return false;
  }
  // Same version — fall back to turnNumber as tiebreaker
  if (incoming.turnNumber >= prev.turnNumber) return true;
  console.warn('[MP] dropping out-of-order realtime state', { incTurn: incoming.turnNumber, prevTurn: prev.turnNumber });
  return false;
}

export function useMultiplayer(): UseMultiplayerReturn {
  const restored = useRef<PersistedSession | null>(null);
  if (restored.current === null) {
    restored.current = loadSession();
  }

  const [status, setStatus] = useState<MultiplayerStatus>('idle');
  const [roomCode, setRoomCode] = useState(restored.current?.roomCode ?? '');
  const [roomId, setRoomId] = useState<string | null>(restored.current?.roomId ?? null);
  const [playerId] = useState(() => restored.current?.playerId ?? generatePlayerId());
  const [playerNumber, setPlayerNumber] = useState<1 | 2>(restored.current?.playerNumber ?? 1);
  const [opponentName, setOpponentName] = useState<string | null>(null);
  const [opponentFaction, setOpponentFaction] = useState<Faction | null>(null);
  const [gameState, setGameStateRaw] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myName, setMyName] = useState(restored.current?.myName ?? '');
  const [myFaction, setMyFaction] = useState<Faction | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const stateChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Refs mirror state so realtime callbacks always see current values without re-subscribing
  const playerNumberRef = useRef(playerNumber);
  const opponentNameRef = useRef(opponentName);
  const gameStateRef = useRef<GameState | null>(null);
  useEffect(() => { playerNumberRef.current = playerNumber; }, [playerNumber]);
  useEffect(() => { opponentNameRef.current = opponentName; }, [opponentName]);

  // Wrapped setter applies stale-guard and keeps ref in sync
  const setGameState = useCallback((updater: GameState | ((prev: GameState | null) => GameState | null)) => {
    setGameStateRaw(prev => {
      const next = typeof updater === 'function' ? (updater as (p: GameState | null) => GameState | null)(prev) : updater;
      if (next === null) { gameStateRef.current = null; return null; }
      if (!shouldAcceptIncoming(prev, next)) return prev;
      gameStateRef.current = next;
      return next;
    });
  }, []);

  // Clean up channels on unmount
  useEffect(() => {
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      if (stateChannelRef.current) supabase.removeChannel(stateChannelRef.current);
    };
  }, []);

  const subscribeToRoom = useCallback((roomIdVal: string) => {
    if (channelRef.current) supabase.removeChannel(channelRef.current);

    const channel = supabase
      .channel(`room-${roomIdVal}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${roomIdVal}` },
        (payload) => {
          const room = payload.new as any;
          const pn = playerNumberRef.current;

          if (room.player2_name && !opponentNameRef.current) {
            setOpponentName(pn === 1 ? room.player2_name : room.player1_name);
          }

          if (room.status === 'faction_select') {
            setStatus('faction_select');
          }

          // Check if both factions selected
          if (room.player1_faction && room.player2_faction) {
            setOpponentFaction(pn === 1 ? room.player2_faction as Faction : room.player1_faction as Faction);

            if (room.status === 'playing') {
              setStatus('playing');
            }
          } else {
            const oppFaction = pn === 1 ? room.player2_faction : room.player1_faction;
            if (oppFaction) setOpponentFaction(oppFaction as Faction);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
  }, []);

  const subscribeToGameState = useCallback((roomIdVal: string) => {
    if (stateChannelRef.current) supabase.removeChannel(stateChannelRef.current);

    const channel = supabase
      .channel(`state-${roomIdVal}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_states', filter: `room_id=eq.${roomIdVal}` },
        (payload) => {
          const row = payload.new as any;
          if (row?.state) {
            setGameState(row.state as GameState);
          }
        }
      )
      .subscribe();

    stateChannelRef.current = channel;
  }, [setGameState]);

  // Restore session on mount (refresh recovery)
  useEffect(() => {
    const s = restored.current;
    if (!s) return;
    let cancelled = false;
    (async () => {
      const { data: room, error: roomErr } = await supabase
        .from('game_rooms')
        .select()
        .eq('id', s.roomId)
        .single();
      if (cancelled) return;
      if (roomErr || !room) { clearSession(); return; }
      if (room.status === 'finished') { clearSession(); return; }

      setRoomCode(s.roomCode);
      setRoomId(s.roomId);
      setPlayerNumber(s.playerNumber);
      setMyName(s.myName);
      const oppName = s.playerNumber === 1 ? room.player2_name : room.player1_name;
      const oppFac = s.playerNumber === 1 ? room.player2_faction : room.player1_faction;
      if (oppName) setOpponentName(oppName);
      if (oppFac) setOpponentFaction(oppFac as Faction);

      const { data: stateRow } = await supabase
        .from('game_states')
        .select()
        .eq('room_id', s.roomId)
        .maybeSingle();
      if (cancelled) return;
      if (stateRow?.state) {
        setGameState(stateRow.state as GameState);
      }

      subscribeToRoom(s.roomId);
      subscribeToGameState(s.roomId);

      if (room.status === 'playing') setStatus('playing');
      else if (room.status === 'faction_select') setStatus('faction_select');
      else if (room.status === 'waiting') setStatus('waiting');
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createRoom = useCallback(async (playerName: string) => {
    setMyName(playerName);
    setPlayerNumber(1);
    setStatus('creating');
    setError(null);

    const code = generateRoomCode();

    const { data, error: err } = await supabase
      .from('game_rooms')
      .insert({
        code,
        player1_name: playerName,
        player1_id: playerId,
        status: 'waiting',
      })
      .select()
      .single();

    if (err || !data) {
      setError('Nepodařilo se vytvořit místnost');
      setStatus('error');
      return;
    }

    setRoomCode(code);
    setRoomId(data.id);
    setStatus('waiting');
    saveSession({ playerId, playerNumber: 1, roomId: data.id, roomCode: code, myName: playerName });
    subscribeToRoom(data.id);
    subscribeToGameState(data.id);
  }, [playerId, subscribeToRoom, subscribeToGameState]);

  const joinRoom = useCallback(async (playerName: string, code: string) => {
    setMyName(playerName);
    setPlayerNumber(2);
    setStatus('joining');
    setError(null);

    const upperCode = code.toUpperCase();

    const { data: room, error: findErr } = await supabase
      .from('game_rooms')
      .select()
      .eq('code', upperCode)
      .eq('status', 'waiting')
      .single();

    if (findErr || !room) {
      setError('Místnost nenalezena nebo je již plná');
      setStatus('error');
      return;
    }

    const { error: joinErr } = await supabase
      .from('game_rooms')
      .update({
        player2_name: playerName,
        player2_id: playerId,
        status: 'faction_select',
      })
      .eq('id', room.id);

    if (joinErr) {
      setError('Nepodařilo se připojit');
      setStatus('error');
      return;
    }

    setRoomCode(upperCode);
    setRoomId(room.id);
    setOpponentName(room.player1_name);
    setStatus('faction_select');
    saveSession({ playerId, playerNumber: 2, roomId: room.id, roomCode: upperCode, myName: playerName });
    subscribeToRoom(room.id);
    subscribeToGameState(room.id);
  }, [playerId, subscribeToRoom, subscribeToGameState]);

  const selectFaction = useCallback(async (faction: Faction) => {
    if (!roomId) return;
    setMyFaction(faction);

    const updateField = playerNumber === 1
      ? { player1_faction: faction }
      : { player2_faction: faction };

    await supabase
      .from('game_rooms')
      .update(updateField)
      .eq('id', roomId);

    // Check if both factions are now selected
    const { data: room } = await supabase
      .from('game_rooms')
      .select()
      .eq('id', roomId)
      .single();

    if (room?.player1_faction && room?.player2_faction) {
      // Player 1 creates the initial game state
      if (playerNumber === 1) {
        const state = createGameState(
          roomCode,
          room.player1_name,
          room.player1_faction as Faction,
          room.player2_name!,
          room.player2_faction as Faction
        );
        const withIncome = { ...state, phase: 'action' as const, stateVersion: 1 };

        await supabase
          .from('game_states')
          .upsert({ room_id: roomId, state: withIncome as any });

        await supabase
          .from('game_rooms')
          .update({ status: 'playing' })
          .eq('id', roomId);

        setGameState(withIncome);
        setOpponentFaction(room.player2_faction as Faction);
        setStatus('playing');
      }
    }
  }, [roomId, playerNumber, roomCode, setGameState]);

  const updateGameState = useCallback(async (state: GameState) => {
    if (!roomId) return;
    // Sender state is by construction newest — accept unconditionally for self
    gameStateRef.current = state;
    setGameStateRaw(state);

    await supabase
      .from('game_states')
      .update({ state: state as any })
      .eq('room_id', roomId);

    if (state.winner) {
      await supabase
        .from('game_rooms')
        .update({ status: 'finished' })
        .eq('id', roomId);
      clearSession();
    }
  }, [roomId]);

  // Basic mode (no factions): host starts game directly with neutral-only deck
  const startBasicGame = useCallback(async () => {
    if (!roomId || playerNumber !== 1) return;
    const { data: room } = await supabase
      .from('game_rooms')
      .select()
      .eq('id', roomId)
      .single();
    if (!room?.player2_name) return;

    const state = createGameState(
      roomCode,
      room.player1_name,
      'romans' as Faction,
      room.player2_name,
      'romans' as Faction,
      false,
    );
    const withPhase = { ...state, phase: 'action' as const, stateVersion: 1 };

    await supabase
      .from('game_states')
      .upsert({ room_id: roomId, state: withPhase as any });
    await supabase
      .from('game_rooms')
      .update({ status: 'playing', player1_faction: 'romans', player2_faction: 'romans' })
      .eq('id', roomId);

    setGameState(withPhase);
    setOpponentFaction('romans' as Faction);
    setStatus('playing');
  }, [roomId, playerNumber, roomCode, setGameState]);

  const leaveRoom = useCallback(() => {
    if (channelRef.current) { supabase.removeChannel(channelRef.current); channelRef.current = null; }
    if (stateChannelRef.current) { supabase.removeChannel(stateChannelRef.current); stateChannelRef.current = null; }
    clearSession();
    setStatus('idle');
    setRoomCode('');
    setRoomId(null);
    setOpponentName(null);
    setOpponentFaction(null);
    setGameStateRaw(null);
    gameStateRef.current = null;
  }, []);

  return {
    status,
    roomCode,
    playerId,
    playerNumber,
    opponentName,
    opponentFaction,
    gameState,
    error,
    createRoom,
    joinRoom,
    selectFaction,
    startBasicGame,
    updateGameState,
    leaveRoom,
  };
}
