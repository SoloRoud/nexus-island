export interface PlanePosition {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export function calculateSafeZoneRadius(
  nowMs: number,
  startsAtMs: number,
  durationMs: number,
  startRadius = 68,
  endRadius = 10
): number {
  if (nowMs <= startsAtMs) return startRadius;
  const progress = Math.max(0, Math.min(1, (nowMs - startsAtMs) / Math.max(1, durationMs)));
  return startRadius + (endRadius - startRadius) * progress;
}

export function calculatePlanePosition(
  nowMs: number,
  startsAtMs: number,
  durationMs: number,
  start: { x: number; y: number; z: number },
  end: { x: number; y: number; z: number },
  seatIndex: number
): PlanePosition {
  const progress = Math.max(0, Math.min(1, (nowMs - startsAtMs) / Math.max(1, durationMs)));
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const length = Math.max(0.001, Math.hypot(dx, dz));
  const lane = (seatIndex % 4 - 1.5) * 1.05;
  const offsetX = (dz / length) * lane;
  const offsetZ = (-dx / length) * lane;
  return {
    x: start.x + dx * progress + offsetX,
    y: start.y + (end.y - start.y) * progress,
    z: start.z + dz * progress + offsetZ,
    yaw: Math.atan2(dx, dz)
  };
}

export function snapBuildCoordinate(value:number,gridSize=3):number{return Math.round(value/gridSize)*gridSize;}
export function snapBuildYaw(yaw:number):number{return Math.round(yaw/(Math.PI/2))*(Math.PI/2);}
export function isBuildPlacementInRange(px:number,pz:number,x:number,z:number,maxDistance=8.5):boolean{
 return Math.hypot(px-x,pz-z)<=maxDistance;
}
