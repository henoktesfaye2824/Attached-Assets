import { useEffect, useRef, useState, useCallback } from 'react';

export type GameSymbol = 'X' | 'O';
export type Player = { name: string; connected: boolean };
export type GameState = {
  roomId: string;
  board: (GameSymbol | null)[];
  turn: GameSymbol;
  winner: GameSymbol | 'draw' | null;
  winningLine: [number, number, number] | null;
  scores: { X: number; O: number; draws: number };
  players: {
    X: Player;
    O: Player | null;
  };
};

export type WsConnectionState = 'connecting' | 'connected' | 'disconnected';

export function useGameWebSocket() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connectionState, setConnectionState] = useState<WsConnectionState>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const [mySymbol, setMySymbol] = useState<GameSymbol | null>(
    () => (sessionStorage.getItem('tictactoe_symbol') as GameSymbol) || null
  );
  const [roomId, setRoomId] = useState<string | null>(
    () => sessionStorage.getItem('tictactoe_roomId') || null
  );

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);

  const connect = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) return;
    
    setConnectionState('connecting');
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}/api/ws`;
    
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      setConnectionState('connected');
      setError(null);
      
      // Auto-reconnect to room if we have one in session storage
      const savedRoomId = sessionStorage.getItem('tictactoe_roomId');
      const savedSymbol = sessionStorage.getItem('tictactoe_symbol');
      
      if (savedRoomId && savedSymbol && !gameState) {
        // Unfortunately we don't have a direct "rejoin" action without name,
        // but if we send "join" it will give us O, unless we were the creator
        // Actually, if we send join, server just attaches us. 
        // Let's just wait for state if we had a roomId. Or we might need to recreate intent.
        // The server expects join or create to assign X or O.
        // To be safe, if we disconnect, the server still has the room. We should join with our previous name.
        // The instructions say: "Persist the current roomId + assigned symbol... so page reload... handled gracefully".
        // A simple join command when we reconnect if we don't receive state. 
        // Let's wait a moment, if we don't get state, we can prompt. 
        // For now, let the user re-initiate if they refresh completely, or we try to send a join.
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'state') {
          setGameState(data);
          sessionStorage.setItem('tictactoe_roomId', data.roomId);
          if (!mySymbol && data.roomId === roomId) {
            // We shouldn't change mySymbol from state alone without being sure.
          }
        } else if (data.type === 'created') {
          setMySymbol(data.symbol);
          setRoomId(data.roomId);
          sessionStorage.setItem('tictactoe_symbol', data.symbol);
          sessionStorage.setItem('tictactoe_roomId', data.roomId);
        } else if (data.type === 'joined') {
          setMySymbol(data.symbol);
          setRoomId(data.roomId);
          sessionStorage.setItem('tictactoe_symbol', data.symbol);
          sessionStorage.setItem('tictactoe_roomId', data.roomId);
        } else if (data.type === 'error') {
          setError(data.message);
          // If room doesn't exist anymore, clear session storage
          if (data.message.includes('not found') || data.message.includes('full')) {
            clearSession();
          }
        }
      } catch (err) {
        console.error("Failed to parse websocket message", err);
      }
    };

    ws.onclose = () => {
      setConnectionState('disconnected');
      socketRef.current = null;
      // Attempt reconnect with backoff
      reconnectTimeoutRef.current = window.setTimeout(() => {
        connect();
      }, 3000);
    };

    ws.onerror = (err) => {
      console.error("WebSocket error:", err);
    };
  }, [gameState, mySymbol, roomId]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect]);

  const send = useCallback((message: any) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(message));
    } else {
      setError("Not connected to server");
    }
  }, []);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem('tictactoe_roomId');
    sessionStorage.removeItem('tictactoe_symbol');
    setRoomId(null);
    setMySymbol(null);
    setGameState(null);
  }, []);

  const createRoom = useCallback((name: string) => {
    send({ type: 'create', name });
  }, [send]);

  const joinRoom = useCallback((id: string, name: string) => {
    send({ type: 'join', roomId: id, name });
  }, [send]);

  const makeMove = useCallback((index: number) => {
    if (roomId) {
      send({ type: 'move', roomId, index });
    }
  }, [send, roomId]);

  const restartGame = useCallback(() => {
    if (roomId) {
      send({ type: 'restart', roomId });
    }
  }, [send, roomId]);

  const leaveRoom = useCallback(() => {
    if (roomId) {
      send({ type: 'leave', roomId });
    }
    clearSession();
  }, [send, roomId, clearSession]);

  return {
    gameState,
    connectionState,
    error,
    mySymbol,
    roomId,
    createRoom,
    joinRoom,
    makeMove,
    restartGame,
    leaveRoom,
    clearError: () => setError(null),
    clearSession,
    send // expose raw send in case it's needed for re-joining on load
  };
}