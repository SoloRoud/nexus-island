import { Room, type Client } from "colyseus";

export class FoundationRoom extends Room {
  onCreate(): void {
    this.onMessage("ping", (client: Client) => {
      client.send("pong", { service: "nexus-island", timestamp: Date.now() });
    });
  }

  onJoin(client: Client): void {
    console.info(`[room] foundation client joined: ${client.sessionId}`);
  }

  onLeave(client: Client): void {
    console.info(`[room] foundation client left: ${client.sessionId}`);
  }
}
