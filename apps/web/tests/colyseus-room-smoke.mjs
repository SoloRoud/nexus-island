import assert from "node:assert/strict";
import { Client } from "@colyseus/sdk";

const endpoint = process.env.GAME_SERVER_URL ?? "http://127.0.0.1:2567";
const client = new Client(endpoint);

function waitForMessage(room, type, predicate = () => true, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out waiting for Colyseus message: ${type}`));
    }, timeoutMs);

    room.onMessage(type, (payload) => {
      if (!predicate(payload)) return;
      clearTimeout(timeout);
      resolve(payload);
    });
  });
}

let room;
try {
  room = await client.joinOrCreate("nexus_players", { name: "CI Explorer" });

  const welcomePromise = waitForMessage(room, "welcome");
  room.send("request-sync", {});
  const welcome = await welcomePromise;

  assert.equal(welcome.sessionId, room.sessionId, "server should identify this room session");
  assert.ok(welcome.player && typeof welcome.player.x === "number", "server should assign a spawn");
  assert.ok(Array.isArray(welcome.players), "welcome should include a player snapshot list");

  const start = welcome.player;
  const acceptedSnapshot = waitForMessage(
    room,
    "players-snapshot",
    (players) => Array.isArray(players) && players.some(
      (player) => player.sessionId === room.sessionId &&
        Math.abs(player.x - (start.x + 0.1)) < 0.001
    )
  );

  room.send("player-transform", {
    x: start.x + 0.1,
    y: start.y,
    z: start.z,
    yaw: start.yaw,
    grounded: true
  });

  const players = await acceptedSnapshot;
  assert.ok(
    players.some((player) => player.sessionId === room.sessionId),
    "server snapshot should include the joined player"
  );

  const pong = waitForMessage(room, "pong");
  room.send("ping", {});
  const pongPayload = await pong;
  assert.equal(typeof pongPayload.serverTime, "number", "server should answer ping with a timestamp");

  console.log("Colyseus room smoke test passed: join, welcome, transform replication and ping/pong.");
} finally {
  if (room) await room.leave();
}
