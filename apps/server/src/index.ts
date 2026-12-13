import { createServer } from "node:http";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { FOUNDATION_ROOM_NAME } from "@nexus-island/game-core";
import { FoundationRoom } from "./rooms/FoundationRoom.js";

const port = Number(process.env.PORT ?? 2567);

const httpServer = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({
      status: "ok",
      service: "nexus-island-server",
      timestamp: new Date().toISOString()
    }));
    return;
  }

  response.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify({ error: "not_found" }));
});

const gameServer = new Server({
  transport: new WebSocketTransport({ server: httpServer })
});
gameServer.define(FOUNDATION_ROOM_NAME, FoundationRoom);

await gameServer.listen(port);
console.info(`[nexus-island] server listening on port ${port}`);
console.info(`[nexus-island] health endpoint: http://localhost:${port}/health`);
