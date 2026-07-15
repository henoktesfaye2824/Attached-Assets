import type { Server as HttpServer } from "http";
import { WebSocket, WebSocketServer } from "ws";
import { logger } from "../lib/logger";
import type { Mark } from "../lib/tictactoe";
import {
  applyMove,
  createRoom,
  disconnectPlayer,
  getRoom,
  joinRoom,
  removeRoomIfEmpty,
  restartRoom,
  sweepStaleRooms,
  type Room,
} from "./rooms";

interface ConnState {
  roomId: string | null;
  mark: Mark | null;
}

type ClientMessage =
  | { type: "create"; name: string }
  | { type: "join"; roomId: string; name: string }
  | { type: "move"; roomId: string; index: number }
  | { type: "restart"; roomId: string }
  | { type: "leave"; roomId: string }
  | { type: "ping" };

function send(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: Room) {
  return {
    type: "state" as const,
    roomId: room.id,
    board: room.board,
    turn: room.turn,
    winner: room.winner,
    winningLine: room.winningLine,
    scores: room.scores,
    players: {
      X: { name: room.players.X.name, connected: room.players.X.connected },
      O: room.players.O
        ? { name: room.players.O.name, connected: room.players.O.connected }
        : null,
    },
  };
}

function broadcastState(room: Room): void {
  const payload = serializeRoom(room);
  if (room.players.X.ws) send(room.players.X.ws, payload);
  if (room.players.O?.ws) send(room.players.O.ws, payload);
}

function sanitizeName(name: unknown): string {
  const raw = typeof name === "string" ? name.trim() : "";
  return (raw || "Player").slice(0, 40);
}

function sanitizeRoomId(roomId: unknown): string {
  return typeof roomId === "string" ? roomId.trim().toUpperCase().slice(0, 12) : "";
}

export function attachGameSocket(server: HttpServer): void {
  const wss = new WebSocketServer({ server, path: "/api/ws" });

  wss.on("connection", (ws: WebSocket) => {
    const state: ConnState = { roomId: null, mark: null };

    ws.on("message", (raw) => {
      let message: ClientMessage;
      try {
        message = JSON.parse(raw.toString());
      } catch {
        send(ws, { type: "error", message: "Malformed message" });
        return;
      }

      switch (message.type) {
        case "create": {
          const room = createRoom(sanitizeName(message.name), ws);
          state.roomId = room.id;
          state.mark = "X";
          send(ws, { type: "created", roomId: room.id, symbol: "X" });
          broadcastState(room);
          break;
        }

        case "join": {
          const roomId = sanitizeRoomId(message.roomId);
          const room = joinRoom(roomId, sanitizeName(message.name), ws);
          if (!room) {
            send(ws, {
              type: "error",
              message: "Room not found or already full",
            });
            return;
          }
          state.roomId = room.id;
          state.mark = "O";
          send(ws, { type: "joined", roomId: room.id, symbol: "O" });
          broadcastState(room);
          break;
        }

        case "move": {
          const room = getRoom(sanitizeRoomId(message.roomId));
          if (!room || !state.mark || state.roomId !== room.id) {
            send(ws, { type: "error", message: "Not in a room" });
            return;
          }
          const result = applyMove(room, state.mark, message.index);
          if (!result.ok) {
            send(ws, { type: "error", message: result.reason });
            return;
          }
          broadcastState(room);
          break;
        }

        case "restart": {
          const room = getRoom(sanitizeRoomId(message.roomId));
          if (!room || state.roomId !== room.id) {
            send(ws, { type: "error", message: "Not in a room" });
            return;
          }
          restartRoom(room);
          broadcastState(room);
          break;
        }

        case "leave": {
          const room = getRoom(sanitizeRoomId(message.roomId));
          if (room && state.mark) {
            disconnectPlayer(room, state.mark);
            broadcastState(room);
            removeRoomIfEmpty(room);
          }
          state.roomId = null;
          state.mark = null;
          break;
        }

        case "ping": {
          send(ws, { type: "pong" });
          break;
        }

        default:
          send(ws, { type: "error", message: "Unknown message type" });
      }
    });

    ws.on("close", () => {
      if (!state.roomId || !state.mark) return;
      const room = getRoom(state.roomId);
      if (!room) return;
      disconnectPlayer(room, state.mark);
      broadcastState(room);
      removeRoomIfEmpty(room);
    });

    ws.on("error", (err) => {
      logger.warn({ err }, "WebSocket connection error");
    });
  });

  setInterval(sweepStaleRooms, 30 * 60 * 1000);

  logger.info("Game WebSocket server attached at /api/ws");
}
