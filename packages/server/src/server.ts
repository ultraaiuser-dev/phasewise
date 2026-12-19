import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { Request, Response } from "express";
import cors from "cors";
import { Server, Socket } from "socket.io";
import {
  ClientToServerEvents,
  ActionRequestSchema,
  JoinRoomSchema,
  RequestResyncSchema,
  SendReactionSchema,
  ServerToClientEvents,
  ROOM_CLEANUP_INTERVAL_MS,
} from "@phasewise/shared";
import { MemoryRoomStore } from "./store/MemoryRoomStore.js";
import { RoomManager } from "./services/RoomManager.js";

export function createServer(options: { clientDirectory?: string } = {}) {
  const app = express();
  if (process.env.TRUST_PROXY_HOPS)
    app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
  const httpServer = http.createServer(app);

  const allowedOriginsEnv = process.env.ALLOWED_ORIGINS || "*";
  const allowedOrigins =
    allowedOriginsEnv === "*"
      ? "*"
      : allowedOriginsEnv.split(",").map((s) => s.trim());

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json());

  // Health check endpoint (used by hosting platforms like Render, fly, etc.)
  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      protocolVersion: 2,
      uptime: process.uptime(),
      timestamp: Date.now(),
    });
  });

  const io = new Server<ClientToServerEvents, ServerToClientEvents>(
    httpServer,
    {
      cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true,
      },
    },
  );

  const roomStore = new MemoryRoomStore();
  const roomManager = new RoomManager(roomStore, io);

  // Invite preview deliberately exposes names only, never hands or session tokens.
  app.get("/api/rooms/:code/preview", async (req: Request, res: Response) => {
    const code = String(req.params.code).toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(code)) {
      res.status(400).json({ error: "Invalid room code" });
      return;
    }
    const room = await roomStore.get(code);
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json({
      roomId: code,
      status: room.state.status,
      players: room.state.players.map((p) => ({
        name: p.name,
        isAway: p.isAway,
      })),
    });
  });

  // REST endpoint to create a room
  app.post("/api/rooms", async (req: Request, res: Response) => {
    const hostName = req.body?.hostName || "Host";
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const createRes = await roomManager.createRoom(hostName, clientIp);
    if (!createRes.success) {
      res.status(400).json({ error: createRes.error });
      return;
    }
    res.status(200).json({
      roomId: createRes.roomId,
      sessionToken: createRes.sessionToken,
      playerId: createRes.playerId,
    });
  });

  // Periodic cleanup of idle rooms (> 30 min)
  const cleanupInterval = setInterval(() => {
    roomManager.runIdleCleanup().catch((err) => {
      console.error("Idle cleanup error:", err);
    });
  }, ROOM_CLEANUP_INTERVAL_MS);

  // Keep reference for clean shutdown in tests
  httpServer.on("close", () => {
    clearInterval(cleanupInterval);
  });

  io.on(
    "connection",
    (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
      const clientIp =
        socket.handshake.address || socket.conn.remoteAddress || "unknown";
      let currentRoomId: string | undefined;
      let currentPlayerId: string | undefined;

      // 1. JOIN_ROOM intent
      socket.on("JOIN_ROOM", async (payload, ack) => {
        const parsed = JoinRoomSchema.safeParse(payload);
        if (!parsed.success) {
          ack?.({ success: false, error: "Invalid join request payload." });
          socket.emit("ACTION_ERROR", {
            code: "INVALID_PAYLOAD",
            message: "Invalid join parameters.",
          });
          return;
        }

        const { roomId, playerName, sessionToken } = parsed.data;
        const res = await roomManager.joinRoom(
          roomId,
          playerName,
          sessionToken,
          socket,
          clientIp,
          parsed.data.avatar,
        );

        if (!res.success) {
          ack?.({ success: false, error: res.error });
          if (res.error?.includes("started")) {
            socket.emit("LATE_JOIN_REJECTED", { message: res.error });
          } else if (res.error?.includes("not found")) {
            socket.emit("ROOM_NOT_FOUND", { message: res.error });
          } else {
            socket.emit("ACTION_ERROR", {
              code: "JOIN_FAILED",
              message: res.error || "Failed to join room.",
            });
          }
          return;
        }

        currentRoomId = roomId;
        currentPlayerId = res.playerId;

        socket.emit("INIT_SESSION", {
          roomId,
          playerId: res.playerId!,
          sessionToken: res.sessionToken!,
        });

        ack?.({ success: true });
      });

      // All user mutations are versioned, acknowledged and deduplicated.
      socket.on("SUBMIT_ACTION", async (payload, ack) => {
        const parsed = ActionRequestSchema.safeParse(payload);
        if (!parsed.success || !currentRoomId || !currentPlayerId) {
          ack?.({
            actionId: payload?.actionId ?? "",
            success: false,
            version: 0,
            code: "INVALID_PAYLOAD",
            error: "Join a room and submit a valid move.",
          });
          return;
        }
        const result = await roomManager.submitAction(
          currentRoomId,
          currentPlayerId,
          parsed.data,
        );
        if (!result.success)
          await roomManager.resyncSocket(
            currentRoomId,
            socket,
            currentPlayerId,
          );
        ack?.(result);
      });
      // Old open tabs must refresh, rather than silently bypass duplicate protection.
      for (const event of [
        "UPDATE_SETTINGS",
        "START_GAME",
        "START_NEXT_ROUND",
        "KICK_PLAYER",
        "REMOVE_AWAY_PLAYER",
        "DRAW_DECK",
        "DRAW_DISCARD",
        "LAY_DOWN_PHASE",
        "HIT_MELD",
        "DISCARD",
      ] as const) {
        socket.on(event, () =>
          socket.emit("ACTION_ERROR", {
            code: "REFRESH_REQUIRED",
            message:
              "Phasewise has been updated. Refresh this page to continue.",
          }),
        );
      }

      // 11. SEND_REACTION intent
      socket.on("SEND_REACTION", async (payload) => {
        if (!currentRoomId || !currentPlayerId) return;
        const parsed = SendReactionSchema.safeParse(payload);
        if (!parsed.success) return;

        const res = await roomManager.sendReaction(
          currentRoomId,
          currentPlayerId,
          parsed.data.emoji,
        );
        if (!res.success) {
          socket.emit("ACTION_ERROR", {
            code: "REACTION_FAILED",
            message: res.error || "Failed",
          });
        }
      });

      // 12. REQUEST_RESYNC intent
      socket.on("REQUEST_RESYNC", async (payload) => {
        if (!currentRoomId || !currentPlayerId) return;
        const parsed = RequestResyncSchema.safeParse(payload);
        if (!parsed.success) return;

        await roomManager.resyncSocket(currentRoomId, socket, currentPlayerId);
      });

      // Disconnect event
      socket.on("disconnect", async () => {
        await roomManager.handleDisconnect(socket.id);
      });
    },
  );

  if (process.env.SERVE_CLIENT === "true") {
    const clientDist =
      options.clientDirectory ??
      fileURLToPath(new URL("../../client/dist/", import.meta.url));
    app.use(express.static(clientDist));
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/") || req.path.startsWith("/socket.io/")) {
        res.sendStatus(404);
        return;
      }
      res.sendFile(path.join(clientDist, "index.html"));
    });
  }
  return { app, httpServer, io, roomManager, roomStore };
}
