import test from "node:test";
import assert from "node:assert/strict";
import { cameraRelativeMovement } from "../packages/game-core/src/movement.js";

const close = (actual, expected) => {
  assert.ok(Math.abs(actual - expected) < 1e-8, `expected ${expected}, received ${actual}`);
};

test("A always strafes left when camera yaw is zero", () => {
  const direction = cameraRelativeMovement({ strafe: -1, forward: 0 }, 0);
  close(direction.x, -1);
  close(direction.z, 0);
});

test("D always strafes right when camera yaw is zero", () => {
  const direction = cameraRelativeMovement({ strafe: 1, forward: 0 }, 0);
  close(direction.x, 1);
  close(direction.z, 0);
});

test("A and D stay lateral after the mouse rotates the camera", () => {
  const yaw = Math.PI / 2;
  const left = cameraRelativeMovement({ strafe: -1, forward: 0 }, yaw);
  const right = cameraRelativeMovement({ strafe: 1, forward: 0 }, yaw);
  close(left.x, 0);
  close(left.z, 1);
  close(right.x, 0);
  close(right.z, -1);
});

test("W follows camera direction; mouse yaw does not modify keyboard axes", () => {
  const forward = cameraRelativeMovement({ strafe: 0, forward: 1 }, Math.PI / 2);
  close(forward.x, 1);
  close(forward.z, 0);
  const left = cameraRelativeMovement({ strafe: -1, forward: 0 }, Math.PI / 2);
  close(left.x, 0);
  close(left.z, 1);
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
