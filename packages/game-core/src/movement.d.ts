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

/** Converts keyboard axes to normalized world movement using camera yaw only. */
export declare function cameraRelativeMovement(
  input: CameraRelativeAxes,
  yaw: number
): HorizontalDirection;
