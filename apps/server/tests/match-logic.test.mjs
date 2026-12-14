import test from "node:test";
import assert from "node:assert/strict";
import {
  calculatePlanePosition,
  calculateSafeZoneRadius
} from "../dist/rooms/matchLogic.js";

test("safe zone waits until its scheduled start", () => {
  assert.equal(calculateSafeZoneRadius(9_000, 10_000, 100_000), 68);
});

test("safe zone shrinks linearly and never passes its final radius", () => {
  assert.equal(calculateSafeZoneRadius(60_000, 10_000, 100_000), 39);
  assert.equal(calculateSafeZoneRadius(200_000, 10_000, 100_000), 10);
});

test("drop plane moves from its route start to its end", () => {
  const start = { x: -54, y: 29, z: -44 };
  const end = { x: 54, y: 29, z: 44 };
  const first = calculatePlanePosition(0, 0, 10_000, start, end, 0);
  const last = calculatePlanePosition(10_000, 0, 10_000, start, end, 0);
  assert.ok(first.x < 0 && first.z < 0);
  assert.ok(last.x > 0 && last.z > 0);
  assert.equal(last.y, 29);
});
