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
}

function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 12);
}

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export function useMultiplayer(): UseMultiplayerReturn {
  const [status, setStatus] = useState<MultiplayerStatus>('idle');
  const [roomCode, setRoomCode] = useState('');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [playerId] = useState(() => generatePlayerId());
  const [playerNumber, setPlayerNumber] = useState<1 | 2>(1);
  const [opponentName, setOpponentName] = useState<string | null>(null);
  const [opponentFaction, setOpponentFaction] = useState<Faction | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myName, setMyName] = useState('');
  const [myFaction, setMyFaction] = useState<Faction | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const stateChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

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
          
          if (room.player2_name && !opponentName) {
            setOpponentName(playerNumber === 1 ? room.player2_name : room.player1_name);
          }

          if (room.status === 'faction_select') {
            setStatus('faction_select');
          }

          // Check if both factions selected
          if (room.player1_faction && room.player2_faction) {
            setOpponentFaction(playerNumber === 1 ? room.player2_faction as Faction : room.player1_faction as Faction);
            
            if (room.status === 'playing') {
              setStatus('playing');
            }
          } else {
            // Update opponent faction if available
            const oppFaction = playerNumber === 1 ? room.player2_faction : room.player1_faction;
            if (oppFaction) setOpponentFaction(oppFaction as Faction);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;
  }, [playerNumber, opponentName]);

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
    subscribeToRoom(data.id);
    subscribeToGameState(data.id);
  }, [playerId, subscribeToRoom, subscribeToGameState]);

  const joinRoom = useCallback(async (playerName: string, code: string) => {
    setMyName(playerName);
    setPlayerNumber(2);
    setStatus('joining');
    setError(null);

    const upperCode = code.toUpperCase();

    // Find room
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

    // Join room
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
        // Player 1 does NOT get income on first turn (balance for going first)
        // Player 2 gets income as usual when their first turn comes via finalizeTurn
        const withIncome = { ...state, phase: 'action' as const };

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
      // Player 2 will receive the state via Realtime subscription
    }
  }, [roomId, playerNumber, roomCode]);

  const updateGameState = useCallback(async (state: GameState) => {
    if (!roomId) return;
    setGameState(state);

    await supabase
      .from('game_states')
      .update({ state: state as any })
      .eq('room_id', roomId);

    if (state.winner) {
      await supabase
        .from('game_rooms')
        .update({ status: 'finished' })
        .eq('id', roomId);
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
    const withPhase = { ...state, phase: 'action' as const };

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
  }, [roomId, playerNumber, roomCode]);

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
  };
}
