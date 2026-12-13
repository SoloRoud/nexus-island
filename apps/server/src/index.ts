import { createServer } from "node:http";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { FOUNDATION_ROOM_NAME, PLAYER_ROOM_NAME } from "@nexus-island/game-core";
import { FoundationRoom } from "./rooms/FoundationRoom.js";
import { PlayerRoom } from "./rooms/PlayerRoom.js";

interface HttpRequestLike {
  method: string;
  headers: { origin?: string };
}

interface HttpResponseLike {
  setHeader(name: string, value: string): void;
  status(code: number): HttpResponseLike;
  end(): void;
  json(body: unknown): void;
}

type HttpNext = () => void;

const port = Number(process.env.PORT ?? 2567);
const allowedOrigin = process.env.CORS_ORIGIN ?? "*";
const httpServer = createServer();

const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer }),
  express: (app) => {
    app.use((request: HttpRequestLike, response: HttpResponseLike, next: HttpNext) => {
      const requestOrigin = request.headers.origin;
      const allowedOrigins = allowedOrigin.split(",").map((value) => value.trim());

      if (allowedOrigins.includes("*")) {
        response.setHeader("Access-Control-Allow-Origin", "*");
      } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
        response.setHeader("Access-Control-Allow-Origin", requestOrigin);
        response.setHeader("Vary", "Origin");
      }

      response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

      if (request.method === "OPTIONS") {
        response.status(204).end();
        return;
      }

      next();
    });

    app.get("/health", (_request: HttpRequestLike, response: HttpResponseLike) => {
      response.status(200).json({
        status: "ok",
        service: "nexus-island-server",
        multiplayer: true,
        timestamp: new Date().toISOString()
      });
    });
  }
});

gameServer.define(FOUNDATION_ROOM_NAME, FoundationRoom);
gameServer.define(PLAYER_ROOM_NAME, PlayerRoom);

await gameServer.listen(port);
console.info(`[nexus-island] server listening on port ${port}`);
console.info(`[nexus-island] health endpoint: http://localhost:${port}/health`);
console.info(`[nexus-island] player room: ${PLAYER_ROOM_NAME} (max 16)`);
