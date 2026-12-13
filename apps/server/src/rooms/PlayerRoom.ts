import { Room, type Client } from "colyseus";

interface PlayerSnapshot {
  sessionId: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  updatedAt: number;
}

interface PlayerRecord extends PlayerSnapshot {
  lastAcceptedAt: number;
}

interface TransformPayload {
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
}

const ROOM_LIMIT = 16;
const WORLD_RADIUS_LIMIT = 72;
const MAX_VERTICAL_POSITION = 36;
const MAX_TRAVEL_SPEED = 13.5;
const SNAPSHOT_INTERVAL_MS = 50;

const SPAWNS: ReadonlyArray<readonly [number, number]> = [
  [8, 7], [12, 7], [4, 7], [8, 11],
  [8, 3], [13, 12], [3, 12], [13, 2],
  [3, 2], [17, 7], [-1, 7], [8, 17],
  [8, -3], [17, 15], [-1, 15], [17, -1]
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function terrainHeight(x: number, z: number): number {
  const radius = Math.sqrt(x * x + z * z);
  const t = Math.max(0, Math.min(1, (radius - 58) / (76 - 58)));
  const edge = t * t * (3 - 2 * t);
  const hills =
    Math.sin(x * 0.075) * 2.1 +
    Math.cos(z * 0.09) * 1.7 +
    Math.sin((x + z) * 0.045) * 2.4;
  const ridge = Math.max(0, 1 - Math.abs(x + 18) / 27) * 8;
  return hills + ridge - edge * 12 - 1.1;
}

function sanitiseName(value: unknown): string {
  if (typeof value !== "string") return "Explorer";
  const clean = value
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}_ -]/gu, "")
    .trim()
    .slice(0, 16);
  return clean || "Explorer";
}

export class PlayerRoom extends Room {
  private readonly players = new Map<string, PlayerRecord>();

  onCreate(): void {
    this.maxClients = ROOM_LIMIT;
    this.patchRate = SNAPSHOT_INTERVAL_MS;

    this.onMessage("request-sync", (client) => {
      this.sendWelcome(client);
    });

    this.onMessage("player-transform", (client, payload: unknown) => {
      this.handlePlayerTransform(client, payload);
    });

    this.onMessage("ping", (client) => {
      client.send("pong", { serverTime: Date.now() });
    });

    this.clock.setInterval(() => {
      this.broadcast("players-snapshot", this.getSnapshots());
    }, SNAPSHOT_INTERVAL_MS);
  }

  onJoin(client: Client, options: unknown): void {
    const index = this.players.size % SPAWNS.length;
    const [x, z] = SPAWNS[index];
    const y = terrainHeight(x, z);
    const now = Date.now();

    const player: PlayerRecord = {
      sessionId: client.sessionId,
      name: sanitiseName(isRecord(options) ? options.name : undefined),
      x,
      y,
      z,
      yaw: 0.22,
      grounded: true,
      updatedAt: now,
      lastAcceptedAt: now
    };

    this.players.set(client.sessionId, player);
    client.userData = { playerName: player.name };
    this.sendWelcome(client);
    this.broadcast("player-joined", this.toSnapshot(player), { except: client });

    console.info(`[players] ${player.name} joined room ${this.roomId}; ${this.players.size}/${ROOM_LIMIT}`);
  }

  onLeave(client: Client): void {
    const player = this.players.get(client.sessionId);
    this.players.delete(client.sessionId);
    this.broadcast("player-left", { sessionId: client.sessionId });
    if (player) console.info(`[players] ${player.name} left room ${this.roomId}`);
  }

  private sendWelcome(client: Client): void {
    const player = this.players.get(client.sessionId);
    if (!player) return;

    client.send("welcome", {
      sessionId: client.sessionId,
      player: this.toSnapshot(player),
      players: this.getSnapshots(),
      maxPlayers: ROOM_LIMIT
    });
  }

  private handlePlayerTransform(client: Client, payload: unknown): void {
    const player = this.players.get(client.sessionId);
    if (!player || !isRecord(payload)) return;

    const { x, y, z, yaw, grounded } = payload;
    if (
      !isFiniteNumber(x) ||
      !isFiniteNumber(y) ||
      !isFiniteNumber(z) ||
      !isFiniteNumber(yaw) ||
      typeof grounded !== "boolean"
    ) {
      client.send("movement-rejected", {
        reason: "invalid-transform",
        player: this.toSnapshot(player)
      });
      return;
    }

    const radius = Math.hypot(x, z);
    if (radius > WORLD_RADIUS_LIMIT || y < -8 || y > MAX_VERTICAL_POSITION) {
      client.send("movement-rejected", {
        reason: "outside-world",
        player: this.toSnapshot(player)
      });
      return;
    }

    const now = Date.now();
    const elapsed = Math.max(
      1 / 60,
      Math.min(0.35, (now - player.lastAcceptedAt) / 1000)
    );
    const distance = Math.hypot(
      x - player.x,
      y - player.y,
      z - player.z
    );
    const allowedDistance = MAX_TRAVEL_SPEED * elapsed + 0.45;

    if (distance > allowedDistance) {
      client.send("movement-rejected", {
        reason: "movement-limit",
        player: this.toSnapshot(player)
      });
      return;
    }

    player.x = x;
    player.y = y;
    player.z = z;
    player.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    player.grounded = grounded;
    player.updatedAt = now;
    player.lastAcceptedAt = now;
  }

  private getSnapshots(): PlayerSnapshot[] {
    return Array.from(this.players.values(), (player) => this.toSnapshot(player));
  }

  private toSnapshot(player: PlayerRecord): PlayerSnapshot {
    return {
      sessionId: player.sessionId,
      name: player.name,
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: player.yaw,
      grounded: player.grounded,
      updatedAt: player.updatedAt
    };
  }
}
