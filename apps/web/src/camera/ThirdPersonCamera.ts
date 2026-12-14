import * as THREE from "three";
import { yawFromMouseMovement } from "@nexus-island/game-core/movement";

export class ThirdPersonCamera {
  private yaw = 0.22;
  private pitch = 0.22;
  private distance = 7.5;
  private sensitivity = 1;
  private readonly raycaster = new THREE.Raycaster();
  private readonly focus = new THREE.Vector3();
  private readonly desiredPosition = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private snapNextFrame = true;

  constructor(private readonly camera: THREE.PerspectiveCamera) {}

  getYaw(): number {
    return this.yaw;
  }

  setSensitivity(value: number): void {
    this.sensitivity = THREE.MathUtils.clamp(value, 0.5, 2.5);
  }

  handleMouseMove(event: MouseEvent): void {
    this.yaw = yawFromMouseMovement(this.yaw, event.movementX, this.sensitivity);
    this.pitch = THREE.MathUtils.clamp(this.pitch - event.movementY * 0.0022 * this.sensitivity, -0.12, 0.68);
  }

  handleWheel(event: WheelEvent): void {
    this.distance = THREE.MathUtils.clamp(this.distance + event.deltaY * 0.006, 4.2, 11.5);
  }

  reset(): void {
    this.yaw = 0.22;
    this.pitch = 0.22;
    this.distance = 7.5;
    this.snapNextFrame = true;
  }

  update(
    target: THREE.Vector3,
    obstacles: THREE.Object3D[],
    deltaSeconds: number
  ): void {
    this.focus.copy(target);
    this.focus.y += 0.72;

    const horizontal = Math.cos(this.pitch) * this.distance;
    this.offset.set(
      -Math.sin(this.yaw) * horizontal,
      Math.sin(this.pitch) * this.distance + 0.6,
      -Math.cos(this.yaw) * horizontal
    );

    this.desiredPosition.copy(this.focus).add(this.offset);
    this.direction.copy(this.offset).normalize();

    this.raycaster.set(this.focus, this.direction);
    this.raycaster.near = 0.15;
    this.raycaster.far = this.distance;

    const hits = this.raycaster.intersectObjects(obstacles, true);
    if (hits.length > 0) {
      const safeDistance = Math.max(2.0, hits[0].distance - 0.28);
      this.desiredPosition.copy(this.focus).addScaledVector(this.direction, safeDistance);
    }

    if (this.snapNextFrame) {
      this.camera.position.copy(this.desiredPosition);
      this.snapNextFrame = false;
    } else {
      const smoothing = 1 - Math.exp(-12 * Math.min(deltaSeconds, 0.1));
      this.camera.position.lerp(this.desiredPosition, smoothing);
    }

    this.camera.lookAt(this.focus);
  }
}
