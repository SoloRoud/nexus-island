import * as THREE from "three";

export interface DropRoute {
  phase: string;
  dropStartsAt: number;
  dropEndsAt: number;
  planeStart: { x: number; y: number; z: number };
  planeEnd: { x: number; y: number; z: number };
  safeZoneRadius: number;
}

export class DropPlaneView {
  private readonly group = new THREE.Group();
  private readonly safeRing: THREE.Mesh;
  private readonly planeMaterial = new THREE.MeshStandardMaterial({
    color: 0x203b4e,
    metalness: 0.6,
    roughness: 0.38
  });

  constructor(private readonly scene: THREE.Scene) {
    this.group.name = "Nexus transport aircraft";
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.34, 3.1, 5, 12),
      this.planeMaterial
    );
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    this.group.add(body);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 10),
      new THREE.MeshStandardMaterial({ color: 0x65f3dc, metalness: 0.45, roughness: 0.25 })
    );
    nose.position.z = 1.82;
    nose.scale.set(0.88, 0.78, 1.35);
    this.group.add(nose);

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.13, 0.82),
      this.planeMaterial
    );
    wing.position.y = -0.02;
    wing.castShadow = true;
    this.group.add(wing);

    const tailWing = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.1, 0.5),
      this.planeMaterial
    );
    tailWing.position.set(0, 0.34, -1.35);
    this.group.add(tailWing);

    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.72, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x65f3dc, metalness: 0.4, roughness: 0.32 })
    );
    fin.position.set(0, 0.45, -1.48);
    this.group.add(fin);

    const beacon = new THREE.PointLight(0x65f3dc, 8, 14);
    beacon.position.set(0, -0.4, 0);
    this.group.add(beacon);
    this.group.visible = false;
    this.scene.add(this.group);

    const ringGeometry = new THREE.TorusGeometry(1, 0.014, 8, 128);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x65f3dc,
      transparent: true,
      opacity: 0.82
    });
    this.safeRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.safeRing.rotation.x = Math.PI / 2;
    this.safeRing.position.y = 0.3;
    this.safeRing.visible = false;
    this.scene.add(this.safeRing);
  }

  update(route: DropRoute | null, nowMs = Date.now()): void {
    if (!route) {
      this.group.visible = false;
      this.safeRing.visible = false;
      return;
    }

    if (route.phase === "drop" && route.dropEndsAt > route.dropStartsAt) {
      const t = THREE.MathUtils.clamp(
        (nowMs - route.dropStartsAt) / (route.dropEndsAt - route.dropStartsAt),
        0,
        1
      );
      this.group.position.set(
        THREE.MathUtils.lerp(route.planeStart.x, route.planeEnd.x, t),
        THREE.MathUtils.lerp(route.planeStart.y, route.planeEnd.y, t),
        THREE.MathUtils.lerp(route.planeStart.z, route.planeEnd.z, t)
      );
      this.group.rotation.y = Math.atan2(
        route.planeEnd.x - route.planeStart.x,
        route.planeEnd.z - route.planeStart.z
      );
      this.group.visible = true;
    } else {
      this.group.visible = false;
    }

    if (route.phase === "active" && route.safeZoneRadius > 0) {
      this.safeRing.scale.setScalar(route.safeZoneRadius);
      this.safeRing.visible = true;
    } else {
      this.safeRing.visible = false;
    }
  }

  dispose(): void {
    this.scene.remove(this.group, this.safeRing);
    this.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
    this.safeRing.geometry.dispose();
    const material = this.safeRing.material;
    if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
    else material.dispose();
  }
}
