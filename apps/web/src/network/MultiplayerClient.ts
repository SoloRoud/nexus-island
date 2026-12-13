import { Client } from "@colyseus/sdk";

export interface NetworkPlayerSnapshot {
  sessionId: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  updatedAt: number;
}

export interface NetworkWelcome {
  sessionId: string;
  player: NetworkPlayerSnapshot;
  players: NetworkPlayerSnapshot[];
  maxPlayers: number;
}

export interface PlayerTransform {
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
}

interface RoomLike {
  sessionId: string;
  send(type: string, payload: unknown): void;
  onMessage(type: string, callback: (payload: unknown) => void): void;
  onLeave(callback: (code: number) => void): void;
  onError(callback: (code: number, message?: string) => void): void;
  leave(): Promise<unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readSnapshot(value: unknown): NetworkPlayerSnapshot | null {
  if (!isRecord(value)) return null;
  const { sessionId, name, x, y, z, yaw, grounded, updatedAt } = value;
  if (
    typeof sessionId !== "string" ||
    typeof name !== "string" ||
    typeof x !== "number" || !Number.isFinite(x) ||
    typeof y !== "number" || !Number.isFinite(y) ||
    typeof z !== "number" || !Number.isFinite(z) ||
    typeof yaw !== "number" || !Number.isFinite(yaw) ||
    typeof grounded !== "boolean" ||
    typeof updatedAt !== "number" || !Number.isFinite(updatedAt)
  ) {
    return null;
  }

  return { sessionId, name, x, y, z, yaw, grounded, updatedAt };
}

function readSnapshots(value: unknown): NetworkPlayerSnapshot[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(readSnapshot)
    .filter((snapshot): snapshot is NetworkPlayerSnapshot => snapshot !== null);
}

export class MultiplayerClient {
  private client: Client | null = null;
  private room: RoomLike | null = null;
  private _sessionId: string | null = null;
  private lastPingSentAt = 0;

  onStatus?: (status: string) => void;
  onWelcome?: (welcome: NetworkWelcome) => void;
  onPlayersSnapshot?: (players: NetworkPlayerSnapshot[]) => void;
  onCorrection?: (player: NetworkPlayerSnapshot, reason: string) => void;
  onLatency?: (milliseconds: number) => void;

  constructor(private readonly serverUrl: string) {}

  get sessionId(): string | null {
    return this._sessionId;
  }

  get connected(): boolean {
    return this.room !== null;
  }

  async connect(playerName: string): Promise<void> {
    if (this.room) return;

    this.onStatus?.("CONNECTING");
    try {
      this.client = new Client(this.serverUrl);
      const joinedRoom = await this.client.joinOrCreate("nexus_players", {
        name: playerName
      });
      const room = joinedRoom as unknown as RoomLike;
      this.room = room;
      this._sessionId = room.sessionId;

      room.onMessage("welcome", (payload) => {
        if (!isRecord(payload)) return;
        const player = readSnapshot(payload.player);
        if (!player || typeof payload.sessionId !== "string") return;

        this._sessionId = payload.sessionId;
        const welcome: NetworkWelcome = {
          sessionId: payload.sessionId,
          player,
          players: readSnapshots(payload.players),
          maxPlayers: typeof payload.maxPlayers === "number" ? payload.maxPlayers : 16
        };
        this.onWelcome?.(welcome);
        this.onPlayersSnapshot?.(welcome.players);
        this.onStatus?.(`ONLINE · ${welcome.players.length}/${welcome.maxPlayers}`);
      });

      room.onMessage("players-snapshot", (payload) => {
        const players = readSnapshots(payload);
        this.onPlayersSnapshot?.(players);
        this.onStatus?.(`ONLINE · ${players.length}/16`);
      });

      room.onMessage("movement-rejected", (payload) => {
        if (!isRecord(payload)) return;
        const player = readSnapshot(payload.player);
        if (player && player.sessionId === this._sessionId) {
          this.onCorrection?.(
            player,
            typeof payload.reason === "string" ? payload.reason : "server-correction"
          );
        }
      });

      room.onMessage("pong", () => {
        if (this.lastPingSentAt > 0) {
          this.onLatency?.(performance.now() - this.lastPingSentAt);
          this.lastPingSentAt = 0;
        }
      });

      room.onLeave((code) => {
        this.room = null;
        this._sessionId = null;
        this.onStatus?.(`DISCONNECTED · ${code}`);
      });

      room.onError((code, message) => {
        this.onStatus?.(`NETWORK ERROR · ${code}`);
        if (message) console.warn("[nexus network]", message);
      });

      // The handlers are registered before requesting the initial room snapshot.
      room.send("request-sync", {});
      this.lastPingSentAt = performance.now();
      room.send("ping", {});
      this.onStatus?.("JOINED · SYNCING");
    } catch (error) {
      this.room = null;
      this._sessionId = null;
      this.onStatus?.("SERVER UNAVAILABLE");
      throw error;
    }
  }

  sendTransform(transform: PlayerTransform): void {
    this.room?.send("player-transform", transform);
  }

  async disconnect(): Promise<void> {
    const room = this.room;
    this.room = null;
    this._sessionId = null;
    if (room) await room.leave();
    this.onStatus?.("OFFLINE");
  }
}
