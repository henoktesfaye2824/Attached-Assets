import type { WebSocket } from "ws";
import {
  emptyBoard,
  evaluateBoard,
  type Board,
  type Mark,
} from "../lib/tictactoe";

interface PlayerSlot {
  ws: WebSocket | null;
  name: string;
  connected: boolean;
}

export interface Room {
  id: string;
  board: Board;
  turn: Mark;
  winner: Mark | "draw" | null;
  winningLine: readonly [number, number, number] | null;
  scores: { X: number; O: number; draws: number };
  players: { X: PlayerSlot; O: PlayerSlot | null };
  createdAt: number;
}

const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;

const rooms = new Map<string, Room>();

function generateRoomId(): string {
  let id = "";
  for (let i = 0; i < 6; i++) {
    id += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return id;
}

export function createRoom(hostName: string, hostWs: WebSocket): Room {
  let id = generateRoomId();
  while (rooms.has(id)) {
    id = generateRoomId();
  }

  const room: Room = {
    id,
    board: emptyBoard(),
    turn: "X",
    winner: null,
    winningLine: null,
    scores: { X: 0, O: 0, draws: 0 },
    players: {
      X: { ws: hostWs, name: hostName, connected: true },
      O: null,
    },
    createdAt: Date.now(),
  };

  rooms.set(id, room);
  return room;
}

export function getRoom(id: string): Room | undefined {
  return rooms.get(id);
}

export function joinRoom(
  id: string,
  guestName: string,
  guestWs: WebSocket,
): Room | null {
  const room = rooms.get(id);
  if (!room) return null;

  if (room.players.O && room.players.O.connected) {
    return null;
  }

  room.players.O = { ws: guestWs, name: guestName, connected: true };
  return room;
}

export function applyMove(
  room: Room,
  mark: Mark,
  index: number,
): { ok: true } | { ok: false; reason: string } {
  if (room.winner) return { ok: false, reason: "Game already finished" };
  if (room.turn !== mark) return { ok: false, reason: "Not your turn" };
  if (index < 0 || index > 8) return { ok: false, reason: "Invalid cell" };
  if (room.board[index] !== null) return { ok: false, reason: "Cell occupied" };

  room.board[index] = mark;
  const result = evaluateBoard(room.board);

  if (result.winner) {
    room.winner = result.winner;
    room.winningLine = result.winningLine;
    room.scores[result.winner] += 1;
  } else if (result.isDraw) {
    room.winner = "draw";
    room.scores.draws += 1;
  } else {
    room.turn = mark === "X" ? "O" : "X";
  }

  return { ok: true };
}

export function restartRoom(room: Room): void {
  room.board = emptyBoard();
  room.turn = "X";
  room.winner = null;
  room.winningLine = null;
}

export function disconnectPlayer(room: Room, mark: Mark): void {
  const slot = room.players[mark];
  if (slot) {
    slot.connected = false;
    slot.ws = null;
  }
}

export function removeRoomIfEmpty(room: Room): void {
  const xConnected = room.players.X.connected;
  const oConnected = room.players.O?.connected ?? false;
  if (!xConnected && !oConnected) {
    rooms.delete(room.id);
  }
}

export function sweepStaleRooms(): void {
  const now = Date.now();
  for (const [id, room] of rooms) {
    if (now - room.createdAt > ROOM_TTL_MS) {
      rooms.delete(id);
    }
  }
}
