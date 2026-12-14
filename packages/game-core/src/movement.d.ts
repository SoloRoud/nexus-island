export interface CameraRelativeAxes {
  /** Negative is A/left; positive is D/right. */
  strafe: number;
  /** Positive is W/forward; negative is S/backward. */
  forward: number;
}

export interface HorizontalDirection {
  x: number;
  z: number;
}

/** Converts keyboard axes to normalized world movement using the camera's screen basis. */
export declare function cameraRelativeMovement(
  input: CameraRelativeAxes,
  yaw: number
): HorizontalDirection;

/** Converts horizontal mouse movement into the matching player/camera yaw. */
export declare function yawFromMouseMovement(
  currentYaw: number,
  movementX: number,
  sensitivity?: number
): number;
