export function cameraRelativeMovement(input, yaw) {
  const strafe = Number.isFinite(input.strafe) ? Math.max(-1, Math.min(1, input.strafe)) : 0;
  const forward = Number.isFinite(input.forward) ? Math.max(-1, Math.min(1, input.forward)) : 0;
  const length = Math.hypot(strafe, forward);
  if (length < 0.0001) return { x: 0, z: 0 };

  const forwardX = Math.sin(yaw);
  const forwardZ = Math.cos(yaw);

  // The third-person camera looks toward +Z at yaw 0. In this view,
  // screen-right is world -X, so D must use this basis vector.
  const rightX = -Math.cos(yaw);
  const rightZ = Math.sin(yaw);

  const normalizedForward = forward / Math.max(1, length);
  const normalizedStrafe = strafe / Math.max(1, length);

  return {
    x: forwardX * normalizedForward + rightX * normalizedStrafe,
    z: forwardZ * normalizedForward + rightZ * normalizedStrafe
  };
}

export function yawFromMouseMovement(currentYaw, movementX, sensitivity = 1) {
  const delta = Number.isFinite(movementX) ? movementX : 0;
  const scale = Number.isFinite(sensitivity)
    ? Math.max(0.5, Math.min(2.5, sensitivity))
    : 1;
  // Positive mouse movement is a turn to the player's screen-right.
  return currentYaw - delta * 0.0022 * scale;
}
