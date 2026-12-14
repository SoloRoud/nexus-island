import test from "node:test";
import assert from "node:assert/strict";
import {
  cameraRelativeMovement,
  yawFromMouseMovement
} from "../packages/game-core/src/movement.js";

const close = (actual, expected) => {
  assert.ok(Math.abs(actual - expected) < 1e-8, `expected ${expected}, received ${actual}`);
};

test("A moves screen-left when the camera is behind the character", () => {
  const direction = cameraRelativeMovement({ strafe: -1, forward: 0 }, 0);
  close(direction.x, 1);
  close(direction.z, 0);
});

test("D moves screen-right when the camera is behind the character", () => {
  const direction = cameraRelativeMovement({ strafe: 1, forward: 0 }, 0);
  close(direction.x, -1);
  close(direction.z, 0);
});

test("A and D remain lateral after the camera turns", () => {
  const yaw = Math.PI / 2;
  const left = cameraRelativeMovement({ strafe: -1, forward: 0 }, yaw);
  const right = cameraRelativeMovement({ strafe: 1, forward: 0 }, yaw);
  close(left.x, 0);
  close(left.z, -1);
  close(right.x, 0);
  close(right.z, 1);
});

test("W follows the character/camera forward direction", () => {
  const forward = cameraRelativeMovement({ strafe: 0, forward: 1 }, Math.PI / 2);
  close(forward.x, 1);
  close(forward.z, 0);
});

test("moving the mouse right turns the character toward screen-right", () => {
  const yaw = yawFromMouseMovement(0, 40, 1);
  assert.ok(yaw < 0, "rightward mouse movement should rotate toward negative X from the default view");
  const facing = cameraRelativeMovement({ strafe: 0, forward: 1 }, yaw);
  assert.ok(facing.x < 0, "character forward should point to the right side of the default camera view");
});

test("moving the mouse left turns the character toward screen-left", () => {
  const yaw = yawFromMouseMovement(0, -40, 1);
  assert.ok(yaw > 0, "leftward mouse movement should rotate toward positive X from the default view");
  const facing = cameraRelativeMovement({ strafe: 0, forward: 1 }, yaw);
  assert.ok(facing.x > 0, "character forward should point to the left side of the default camera view");
});

test("diagonal movement is normalized", () => {
  const direction = cameraRelativeMovement({ strafe: 1, forward: 1 }, 0);
  close(Math.hypot(direction.x, direction.z), 1);
});

test("neutral input produces no movement", () => {
  const direction = cameraRelativeMovement({ strafe: 0, forward: 0 }, 0.75);
  close(direction.x, 0);
  close(direction.z, 0);
});

test("mouse sensitivity is clamped", () => {
  close(yawFromMouseMovement(0, 100, 50), yawFromMouseMovement(0, 100, 2.5));
  close(yawFromMouseMovement(0, 100, 0.1), yawFromMouseMovement(0, 100, 0.5));
});
