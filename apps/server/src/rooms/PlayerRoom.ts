import { Room, type Client } from "colyseus";
import {
  calculatePlanePosition,
  calculateSafeZoneRadius
} from "./matchLogic.js";

type MatchPhase = "lobby" | "countdown" | "drop" | "active" | "finished";
type PlayerLifeState = "lobby" | "plane" | "falling" | "landed" | "eliminated";
type LootType = "medkit" | "shield-cell";

interface PlayerSnapshot {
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

interface PlayerRecord extends PlayerSnapshot {
  lastAcceptedAt: number;
  seatIndex: number;
  inventory: LootType[];
}

interface TransformPayload {
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
}

interface LootItem {
  id: string;
  type: LootType;
  name: string;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

const ROOM_LIMIT = 16;
const MIN_MATCH_PLAYERS = 2;
const WORLD_RADIUS_LIMIT = 72;
const MAX_VERTICAL_POSITION = 36;
const MAX_TRAVEL_SPEED = 13.5;
const SNAPSHOT_INTERVAL_MS = 50;
const MATCH_COUNTDOWN_MS = 5_000;
const DROP_DURATION_MS = 18_000;
const SAFE_ZONE_DELAY_MS = 12_000;
const SAFE_ZONE_SHRINK_MS = 120_000;
const SAFE_ZONE_START_RADIUS = 68;
const SAFE_ZONE_END_RADIUS = 10;
const STORM_DAMAGE_PER_SECOND = 8;
const MAX_INVENTORY_SLOTS = 5;

const SPAWNS: ReadonlyArray<readonly [number, number]> = [
  [8, 7], [12, 7], [4, 7], [8, 11],
  [8, 3], [13, 12], [3, 12], [13, 2],
  [3, 2], [17, 7], [-1, 7], [8, 17],
  [8, -3], [17, 15], [-1, 15], [17, -1]
];

const PLANE_START = { x: -54, y: 29, z: -44 };
const PLANE_END = { x: 54, y: 29, z: 44 };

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
  private readonly lootItems: LootItem[] = [];
  private matchPhase: MatchPhase = "lobby";
  private countdownEndsAt = 0;
  private dropStartsAt = 0;
  private dropEndsAt = 0;
  private safeZoneStartsAt = 0;
  private safeZoneRadius = SAFE_ZONE_START_RADIUS;
  private startingParticipants = 0;
  private winnerSessionId: string | null = null;
  private eventMessage = "WAITING FOR PLAYERS · READY UP TO START";

  onCreate(): void {
    this.maxClients = ROOM_LIMIT;
    this.patchRate = SNAPSHOT_INTERVAL_MS;
    this.createLootItems();

    this.onMessage("request-sync", (client) => {
      this.sendWelcome(client);
    });

    this.onMessage("ready-up", (client) => {
      this.handleReady(client);
    });

    this.onMessage("drop-request", (client) => {
      this.handleDropRequest(client);
    });

    this.onMessage("player-transform", (client, payload: unknown) => {
      this.handlePlayerTransform(client, payload);
    });

    this.onMessage("collect-item", (client, payload: unknown) => {
      this.handleCollectItem(client, payload);
    });

    this.onMessage("use-item", (client) => {
      this.handleUseItem(client);
    });

    this.onMessage("ping", (client) => {
      client.send("pong", { serverTime: Date.now() });
    });

    this.clock.setInterval(() => {
      this.updatePlanePositions();
      this.broadcast("players-snapshot", this.getSnapshots());
    }, SNAPSHOT_INTERVAL_MS);

    this.clock.setInterval(() => {
      this.updateMatchSimulation();
    }, 1_000);
  }

  onJoin(client: Client, options: unknown): void {
    if (this.matchPhase !== "lobby") {
      client.send("room-closed", { reason: "match-already-started" });
      return;
    }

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
      ready: false,
      lifeState: "lobby",
      health: 100,
      shield: 0,
      lastAcceptedAt: now,
      seatIndex: index,
      inventory: []
    };

    this.players.set(client.sessionId, player);
    client.userData = { playerName: player.name };
    this.sendWelcome(client);
    this.broadcast("player-joined", this.toSnapshot(player), { except: client });
    this.broadcast("players-snapshot", this.getSnapshots());
    this.sendMatchState();

    console.info("[players] " + player.name + " joined room " + this.roomId + "; " +
      this.players.size + "/" + ROOM_LIMIT);
  }

  onLeave(client: Client): void {
    const player = this.players.get(client.sessionId);
    this.players.delete(client.sessionId);
    this.broadcast("player-left", { sessionId: client.sessionId });
    if (player) {
      console.info("[players] " + player.name + " left room " + this.roomId);
    }
    this.sendMatchState();
    this.checkVictory();
  }

  private createLootItems(): void {
    const entries: Array<{ x: number; z: number; type: LootType }> = [
      { x: 8, z: 27, type: "medkit" },
      { x: -24, z: 18, type: "shield-cell" },
      { x: 35, z: 17, type: "medkit" },
      { x: -34, z: -18, type: "shield-cell" },
      { x: 38, z: -24, type: "medkit" },
      { x: -4, z: 39, type: "shield-cell" },
      { x: 24, z: -34, type: "medkit" },
      { x: -39, z: 5, type: "shield-cell" }
    ];

    entries.forEach((entry, index) => {
      this.lootItems.push({
        id: "loot-" + String(index + 1).padStart(2, "0"),
        type: entry.type,
        name: entry.type === "medkit" ? "FIELD MEDKIT" : "SHIELD CELL",
        x: entry.x,
        y: terrainHeight(entry.x, entry.z) + 0.7,
        z: entry.z,
        collected: false
      });
    });
  }

  private handleReady(client: Client): void {
    const player = this.players.get(client.sessionId);
    if (!player || this.matchPhase !== "lobby") return;

    player.ready = true;
    this.eventMessage = "ALL PLAYERS READY · LAUNCH SEQUENCE";
    this.broadcast("players-snapshot", this.getSnapshots());

    const everyoneReady = this.players.size >= MIN_MATCH_PLAYERS &&
      Array.from(this.players.values()).every((candidate) => candidate.ready);

    if (everyoneReady) {
      this.startCountdown();
    } else {
      this.eventMessage = this.players.size < MIN_MATCH_PLAYERS
        ? "WAITING FOR ANOTHER EXPLORER"
        : "WAITING FOR THE REST OF THE LOBBY";
      this.sendMatchState();
    }
  }

  private startCountdown(): void {
    if (this.matchPhase !== "lobby") return;
    this.matchPhase = "countdown";
    this.countdownEndsAt = Date.now() + MATCH_COUNTDOWN_MS;
    this.eventMessage = "TRANSPORT PREPARING · MATCH STARTS SOON";
    this.lock();
    this.sendMatchEvent("MATCH COUNTDOWN STARTED");
    this.sendMatchState();

    this.clock.setTimeout(() => {
      this.beginDrop();
    }, MATCH_COUNTDOWN_MS);
  }

  private beginDrop(): void {
    if (this.matchPhase !== "countdown") return;
    if (this.players.size < MIN_MATCH_PLAYERS) {
      this.matchPhase = "lobby";
      this.countdownEndsAt = 0;
      this.eventMessage = "NOT ENOUGH EXPLORERS · WAITING IN LOBBY";
      this.unlock();
      this.sendMatchState();
      return;
    }
    const now = Date.now();
    this.matchPhase = "drop";
    this.dropStartsAt = now;
    this.dropEndsAt = now + DROP_DURATION_MS;
    this.safeZoneStartsAt = this.dropEndsAt + SAFE_ZONE_DELAY_MS;
    this.safeZoneRadius = SAFE_ZONE_START_RADIUS;
    this.startingParticipants = this.players.size;
    this.eventMessage = "TRANSPORT IN FLIGHT · PRESS SPACE TO DROP";

    for (const player of this.players.values()) {
      player.lifeState = "plane";
      player.ready = true;
      player.grounded = false;
      player.health = 100;
      player.shield = 0;
      player.inventory = [];
      const position = calculatePlanePosition(
        now, this.dropStartsAt, DROP_DURATION_MS, PLANE_START, PLANE_END, player.seatIndex
      );
      player.x = position.x;
      player.y = position.y;
      player.z = position.z;
      player.yaw = position.yaw;
      player.updatedAt = now;
      player.lastAcceptedAt = now;
    }

    this.sendMatchEvent("THE TRANSPORT HAS LEFT THE HANGAR");
    this.broadcast("players-snapshot", this.getSnapshots());
    this.sendMatchState();
  }

  private updatePlanePositions(): void {
    if (this.matchPhase !== "drop") return;
    const now = Date.now();

    for (const player of this.players.values()) {
      if (player.lifeState !== "plane") continue;
      const position = calculatePlanePosition(
        now, this.dropStartsAt, DROP_DURATION_MS, PLANE_START, PLANE_END, player.seatIndex
      );
      player.x = position.x;
      player.y = position.y;
      player.z = position.z;
      player.yaw = position.yaw;
      player.updatedAt = now;
    }
  }

  private handleDropRequest(client: Client): void {
    const player = this.players.get(client.sessionId);
    if (!player || this.matchPhase !== "drop" || player.lifeState !== "plane") return;

    player.lifeState = "falling";
    player.y = Math.max(26, player.y - 0.4);
    player.grounded = false;
    player.updatedAt = Date.now();
    player.lastAcceptedAt = player.updatedAt;
    client.send("player-dropped", this.toSnapshot(player));
    this.broadcast("players-snapshot", this.getSnapshots());
    this.sendMatchState();
  }

  private handlePlayerTransform(client: Client, payload: unknown): void {
    const player = this.players.get(client.sessionId);
    if (!player || !isRecord(payload) || player.lifeState === "eliminated") return;

    if (
      this.matchPhase === "drop" && player.lifeState === "plane" ||
      this.matchPhase === "finished"
    ) {
      return;
    }

    const { x, y, z, yaw, grounded } = payload;
    if (
      !isFiniteNumber(x) ||
      !isFiniteNumber(y) ||
      !isFiniteNumber(z) ||
      !isFiniteNumber(yaw) ||
      typeof grounded !== "boolean"
    ) {
      this.rejectMovement(client, player, "invalid-transform");
      return;
    }

    const radius = Math.hypot(x, z);
    if (radius > WORLD_RADIUS_LIMIT || y < -8 || y > MAX_VERTICAL_POSITION) {
      this.rejectMovement(client, player, "outside-world");
      return;
    }

    const now = Date.now();
    const elapsed = Math.max(1 / 60, Math.min(0.35, (now - player.lastAcceptedAt) / 1000));
    const horizontalDistance = Math.hypot(x - player.x, z - player.z);
    const verticalDistance = Math.abs(y - player.y);
    const allowedHorizontal = MAX_TRAVEL_SPEED * elapsed + 0.45;
    const verticalSpeed = player.lifeState === "falling" ? 40 : MAX_TRAVEL_SPEED;
    const allowedVertical = verticalSpeed * elapsed + 0.65;

    if (horizontalDistance > allowedHorizontal || verticalDistance > allowedVertical) {
      this.rejectMovement(client, player, "movement-limit");
      return;
    }

    player.x = x;
    player.y = y;
    player.z = z;
    player.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    player.grounded = grounded;
    player.updatedAt = now;
    player.lastAcceptedAt = now;

    if (grounded && player.lifeState === "falling") {
      player.lifeState = "landed";
      client.send("player-landed", this.toSnapshot(player));
      this.sendMatchEvent(player.name + " HAS LANDED");
      this.sendMatchState();
    }
  }

  private rejectMovement(client: Client, player: PlayerRecord, reason: string): void {
    client.send("movement-rejected", {
      reason,
      player: this.toSnapshot(player)
    });
  }

  private handleCollectItem(client: Client, payload: unknown): void {
    const player = this.players.get(client.sessionId);
    if (!player || !isRecord(payload) || this.matchPhase !== "active") return;
    if (player.lifeState !== "landed" || typeof payload.itemId !== "string") return;
    if (player.inventory.length >= MAX_INVENTORY_SLOTS) {
      this.sendInventory(client, player);
      return;
    }

    const item = this.lootItems.find((candidate) =>
      candidate.id === payload.itemId && !candidate.collected
    );
    if (!item || Math.hypot(player.x - item.x, player.z - item.z) > 3.6) return;

    item.collected = true;
    player.inventory.push(item.type);
    client.send("loot-collected", { itemId: item.id, name: item.name });
    this.sendInventory(client, player);
    this.broadcast("loot-snapshot", this.getLootSnapshots());
    this.sendMatchState();
  }

  private handleUseItem(client: Client): void {
    const player = this.players.get(client.sessionId);
    if (!player || this.matchPhase !== "active" || player.lifeState !== "landed") return;

    const medkitIndex = player.inventory.findIndex((item) => item === "medkit" && player.health < 100);
    const shieldIndex = player.inventory.findIndex((item) => item === "shield-cell" && player.shield < 100);
    const useIndex = medkitIndex >= 0 ? medkitIndex : shieldIndex;
    if (useIndex < 0) {
      this.sendInventory(client, player);
      return;
    }

    const item = player.inventory.splice(useIndex, 1)[0];
    if (item === "medkit") player.health = Math.min(100, player.health + 45);
    if (item === "shield-cell") player.shield = Math.min(100, player.shield + 40);
    this.sendInventory(client, player);
  }

  private sendInventory(client: Client, player: PlayerRecord): void {
    client.send("inventory-updated", {
      items: [...player.inventory],
      health: player.health,
      shield: player.shield
    });
  }

  private updateMatchSimulation(): void {
    const now = Date.now();

    if (this.matchPhase === "drop" && now >= this.dropEndsAt) {
      for (const player of this.players.values()) {
        if (player.lifeState !== "plane") continue;
        player.lifeState = "falling";
        player.y = 27.5;
        player.grounded = false;
        player.lastAcceptedAt = now;
        const client = this.clients.getById(player.sessionId);
        client?.send("player-dropped", this.toSnapshot(player));
      }

      this.matchPhase = "active";
      this.eventMessage = "NEXUS STORM INBOUND · FIND THE SAFE ZONE";
      this.sendMatchEvent("NEXUS STORM INBOUND");
      this.broadcast("players-snapshot", this.getSnapshots());
      this.sendMatchState();
    }

    if (this.matchPhase === "active") {
      this.safeZoneRadius = calculateSafeZoneRadius(
        now,
        this.safeZoneStartsAt,
        SAFE_ZONE_SHRINK_MS,
        SAFE_ZONE_START_RADIUS,
        SAFE_ZONE_END_RADIUS
      );

      if (now >= this.safeZoneStartsAt) {
        for (const player of this.players.values()) {
          if (player.lifeState !== "landed" && player.lifeState !== "falling") continue;
          if (Math.hypot(player.x, player.z) <= this.safeZoneRadius) continue;

          let damage = STORM_DAMAGE_PER_SECOND;
          const absorbed = Math.min(player.shield, damage);
          player.shield -= absorbed;
          damage -= absorbed;
          player.health = Math.max(0, player.health - damage);

          if (player.health <= 0) {
            player.lifeState = "eliminated";
            player.grounded = false;
            this.sendMatchEvent(player.name + " WAS CAUGHT BY THE NEXUS STORM");
            const client = this.clients.getById(player.sessionId);
            client?.send("player-eliminated", { reason: "storm" });
            if (client) this.sendInventory(client, player);
          } else {
            const client = this.clients.getById(player.sessionId);
            if (client) this.sendInventory(client, player);
          }
        }
      }

      this.checkVictory();
    }

    if (this.matchPhase !== "lobby") {
      this.broadcast("players-snapshot", this.getSnapshots());
      this.sendMatchState();
    }
  }

  private checkVictory(): void {
    if (this.matchPhase !== "active" || this.startingParticipants < 2) return;
    const alive = Array.from(this.players.values())
      .filter((player) => player.lifeState !== "eliminated");

    if (alive.length > 1) return;
    this.matchPhase = "finished";
    this.winnerSessionId = alive[0]?.sessionId ?? null;
    this.eventMessage = alive[0]
      ? "VICTORY · " + alive[0].name + " IS THE LAST EXPLORER"
      : "MATCH OVER · THE ISLAND HAS CLAIMED EVERYONE";
    this.sendMatchEvent(this.eventMessage);
    this.sendMatchState();
  }

  private sendMatchEvent(message: string): void {
    this.eventMessage = message;
    this.broadcast("match-event", {
      message,
      serverTime: Date.now()
    });
  }

  private getMatchState(): Record<string, unknown> {
    const players = Array.from(this.players.values());
    return {
      phase: this.matchPhase,
      serverTime: Date.now(),
      playerCount: players.length,
      readyCount: players.filter((player) => player.ready).length,
      aliveCount: players.filter((player) => player.lifeState !== "eliminated").length,
      countdownEndsAt: this.countdownEndsAt,
      dropStartsAt: this.dropStartsAt,
      dropEndsAt: this.dropEndsAt,
      planeStart: PLANE_START,
      planeEnd: PLANE_END,
      safeZoneStartsAt: this.safeZoneStartsAt,
      safeZoneRadius: this.safeZoneRadius,
      winnerSessionId: this.winnerSessionId,
      winnerName: this.winnerSessionId
        ? this.players.get(this.winnerSessionId)?.name ?? null
        : null,
      eventMessage: this.eventMessage,
      loot: this.getLootSnapshots()
    };
  }

  private sendMatchState(): void {
    this.broadcast("match-state", this.getMatchState());
  }

  private getLootSnapshots(): Array<Omit<LootItem, "collected"> & { collected: boolean }> {
    return this.lootItems.map((item) => ({ ...item }));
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
      updatedAt: player.updatedAt,
      ready: player.ready,
      lifeState: player.lifeState,
      health: player.health,
      shield: player.shield
    };
  }

  private sendWelcome(client: Client): void {
    const player = this.players.get(client.sessionId);
    if (!player) return;

    client.send("welcome", {
      sessionId: client.sessionId,
      player: this.toSnapshot(player),
      players: this.getSnapshots(),
      maxPlayers: ROOM_LIMIT,
      match: this.getMatchState(),
      inventory: {
        items: [...player.inventory],
        health: player.health,
        shield: player.shield
      }
    });
  }
}
