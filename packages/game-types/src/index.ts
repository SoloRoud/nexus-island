export type QualityPreset = "low" | "medium" | "high";
export type EngineHealth = "starting" | "ready" | "degraded" | "error";

export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

export interface PhysicsSelfTestResult {
  passed: boolean;
  message: string;
  finalHeight: number;
}

export interface RuntimeDiagnostics {
  fps: number;
  quality: QualityPreset;
  engine: EngineHealth;
  physics: EngineHealth;
}
