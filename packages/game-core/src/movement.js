export function cameraRelativeMovement(input, yaw) {
  const strafe = Number.isFinite(input.strafe) ? Math.max(-1, Math.min(1, input.strafe)) : 0;
  const forward = Number.isFinite(input.forward) ? Math.max(-1, Math.min(1, input.forward)) : 0;
  const length = Math.hypot(strafe, forward);
  if (length < 0.0001) return { x: 0, z: 0 };

  const forwardX = Math.sin(yaw);
  const forwardZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const normalizedForward = forward / Math.max(1, length);
  const normalizedStrafe = strafe / Math.max(1, length);

  return {
    x: forwardX * normalizedForward + rightX * normalizedStrafe,
    z: forwardZ * normalizedForward + rightZ * normalizedStrafe
  };
}
