import { Client } from "@colyseus/sdk";

export type PlayerLifeState = "lobby" | "plane" | "falling" | "landed" | "eliminated";
export type MatchPhase = "lobby" | "countdown" | "drop" | "active" | "finished";
export type LootType = "medkit" | "shield-cell";

export interface NetworkPlayerSnapshot {
  sessionId: string;
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  updatedAt: number;
  ready: boolean;
  lifeState: PlayerLifeState;
  health: number;
  shield: number;
}

export interface NetworkLootSnapshot {
  id: string;
  type: LootType;
  name: string;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export interface MatchSnapshot {
  phase: MatchPhase;
  serverTime: number;
  playerCount: number;
  readyCount: number;
  aliveCount: number;
  countdownEndsAt: number;
  dropStartsAt: number;
  dropEndsAt: number;
  planeStart: { x: number; y: number; z: number };
  planeEnd: { x: number; y: number; z: number };
  safeZoneStartsAt: number;
  safeZoneRadius: number;
  winnerSessionId: string | null;
  winnerName: string | null;
  eventMessage: string;
  loot: NetworkLootSnapshot[];
}

export interface NetworkInventory {
  items: LootType[];
  health: number;
  shield: number;
}

export interface NetworkWelcome {
  sessionId: string;
  player: NetworkPlayerSnapshot;
  players: NetworkPlayerSnapshot[];
  maxPlayers: number;
  match: MatchSnapshot;
  inventory: NetworkInventory;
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
  ) return null;

  const lifeState = value.lifeState;
  const allowedLifeStates: PlayerLifeState[] = ["lobby", "plane", "falling", "landed", "eliminated"];
  return {
    sessionId, name, x, y, z, yaw, grounded, updatedAt,
    ready: value.ready === true,
    lifeState: allowedLifeStates.includes(lifeState as PlayerLifeState)
      ? lifeState as PlayerLifeState
      : "lobby",
    health: typeof value.health === "number" ? value.health : 100,
    shield: typeof value.shield === "number" ? value.shield : 0
  };
}

function readSnapshots(value: unknown): NetworkPlayerSnapshot[] {
  if (!Array.isArray(value)) return [];
  return value.map(readSnapshot).filter((snapshot): snapshot is NetworkPlayerSnapshot => snapshot !== null);
}

function readPoint(value: unknown, fallback: { x: number; y: number; z: number }) {
  if (!isRecord(value)) return fallback;
  return {
    x: typeof value.x === "number" ? value.x : fallback.x,
    y: typeof value.y === "number" ? value.y : fallback.y,
    z: typeof value.z === "number" ? value.z : fallback.z
  };
}

function readLoot(value: unknown): NetworkLootSnapshot[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    if (
      typeof item.id !== "string" ||
      (item.type !== "medkit" && item.type !== "shield-cell") ||
      typeof item.name !== "string" ||
      typeof item.x !== "number" ||
      typeof item.y !== "number" ||
      typeof item.z !== "number"
    ) return [];
    return [{
      id: item.id,
      type: item.type,
      name: item.name,
      x: item.x,
      y: item.y,
      z: item.z,
      collected: item.collected === true
    }];
  });
}

function readMatchSnapshot(value: unknown): MatchSnapshot | null {
  if (!isRecord(value)) return null;
  const phases: MatchPhase[] = ["lobby", "countdown", "drop", "active", "finished"];
  if (!phases.includes(value.phase as MatchPhase)) return null;

  return {
    phase: value.phase as MatchPhase,
    serverTime: typeof value.serverTime === "number" ? value.serverTime : Date.now(),
    playerCount: typeof value.playerCount === "number" ? value.playerCount : 0,
    readyCount: typeof value.readyCount === "number" ? value.readyCount : 0,
    aliveCount: typeof value.aliveCount === "number" ? value.aliveCount : 0,
    countdownEndsAt: typeof value.countdownEndsAt === "number" ? value.countdownEndsAt : 0,
    dropStartsAt: typeof value.dropStartsAt === "number" ? value.dropStartsAt : 0,
    dropEndsAt: typeof value.dropEndsAt === "number" ? value.dropEndsAt : 0,
    planeStart: readPoint(value.planeStart, { x: -54, y: 29, z: -44 }),
    planeEnd: readPoint(value.planeEnd, { x: 54, y: 29, z: 44 }),
    safeZoneStartsAt: typeof value.safeZoneStartsAt === "number" ? value.safeZoneStartsAt : 0,
    safeZoneRadius: typeof value.safeZoneRadius === "number" ? value.safeZoneRadius : 68,
    winnerSessionId: typeof value.winnerSessionId === "string" ? value.winnerSessionId : null,
    winnerName: typeof value.winnerName === "string" ? value.winnerName : null,
    eventMessage: typeof value.eventMessage === "string" ? value.eventMessage : "",
    loot: readLoot(value.loot)
  };
}

function readInventory(value: unknown): NetworkInventory {
  if (!isRecord(value)) return { items: [], health: 100, shield: 0 };
  const items = Array.isArray(value.items)
    ? value.items.filter((item): item is LootType => item === "medkit" || item === "shield-cell")
    : [];
  return {
    items,
    health: typeof value.health === "number" ? value.health : 100,
    shield: typeof value.shield === "number" ? value.shield : 0
  };
}

export class MultiplayerClient {
  private client: Client | null = null;
  private room: RoomLike | null = null;
  private _sessionId: string | null = null;
  private lastPingSentAt = 0;

  onStatus?: (status: string) => void;
  onWelcome?: (welcome: NetworkWelcome) => void;
  onPlayersSnapshot?: (players: NetworkPlayerSnapshot[]) => void;
  onMatchState?: (match: MatchSnapshot) => void;
  onPlayerDropped?: (player: NetworkPlayerSnapshot) => void;
  onPlayerLanded?: (player: NetworkPlayerSnapshot) => void;
  onInventoryUpdated?: (inventory: NetworkInventory) => void;
  onLootUpdated?: (items: NetworkLootSnapshot[]) => void;
  onMatchEvent?: (message: string) => void;
  onPlayerEliminated?: (reason: string) => void;
  onLatency?: (milliseconds: number) => void;
  onCorrection?: (player: NetworkPlayerSnapshot, reason: string) => void;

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
      const joinedRoom = await this.client.joinOrCreate("nexus_players", { name: playerName });
      const room = joinedRoom as unknown as RoomLike;
      this.room = room;
      this._sessionId = room.sessionId;

      room.onMessage("welcome", (payload) => {
        if (!isRecord(payload)) return;
        const player = readSnapshot(payload.player);
        const match = readMatchSnapshot(payload.match);
        if (!player || !match || typeof payload.sessionId !== "string") return;

        this._sessionId = payload.sessionId;
        const welcome: NetworkWelcome = {
          sessionId: payload.sessionId,
          player,
          players: readSnapshots(payload.players),
          maxPlayers: typeof payload.maxPlayers === "number" ? payload.maxPlayers : 16,
          match,
          inventory: readInventory(payload.inventory)
        };
        this.onWelcome?.(welcome);
        this.onPlayersSnapshot?.(welcome.players);
        this.onMatchState?.(match);
        this.onLootUpdated?.(match.loot);
        this.onInventoryUpdated?.(welcome.inventory);
        this.onStatus?.("ONLINE · " + welcome.players.length + "/" + welcome.maxPlayers);
      });

      room.onMessage("players-snapshot", (payload) => {
        this.onPlayersSnapshot?.(readSnapshots(payload));
      });

      room.onMessage("match-state", (payload) => {
        const match = readMatchSnapshot(payload);
        if (match) {
          this.onMatchState?.(match);
          this.onLootUpdated?.(match.loot);
        }
      });

      room.onMessage("player-dropped", (payload) => {
        const player = readSnapshot(payload);
        if (player) this.onPlayerDropped?.(player);
      });

      room.onMessage("player-landed", (payload) => {
        const player = readSnapshot(payload);
        if (player) this.onPlayerLanded?.(player);
      });

      room.onMessage("inventory-updated", (payload) => {
        this.onInventoryUpdated?.(readInventory(payload));
      });

      room.onMessage("loot-snapshot", (payload) => {
        this.onLootUpdated?.(readLoot(payload));
      });

      room.onMessage("match-event", (payload) => {
        if (isRecord(payload) && typeof payload.message === "string") {
          this.onMatchEvent?.(payload.message);
        }
      });

      room.onMessage("player-eliminated", (payload) => {
        this.onPlayerEliminated?.(
          isRecord(payload) && typeof payload.reason === "string" ? payload.reason : "match-ended"
        );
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
        this.onStatus?.("DISCONNECTED · " + code);
      });

      room.onError((code, message) => {
        this.onStatus?.("NETWORK ERROR · " + code);
        if (message) console.warn("[nexus network]", message);
      });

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

  readyUp(): void {
    this.room?.send("ready-up", {});
  }

  requestDrop(): void {
    this.room?.send("drop-request", {});
  }

  collectItem(itemId: string): void {
    this.room?.send("collect-item", { itemId });
  }

  useItem(): void {
    this.room?.send("use-item", {});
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
