import * as THREE from "three";

export interface LootSnapshot {
  id: string;
  type: "medkit" | "shield-cell";
  name: string;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface LootVisual {
  group: THREE.Group;
  snapshot: LootSnapshot;
}

export class LootView {
  private readonly visuals = new Map<string, LootVisual>();

  constructor(private readonly scene: THREE.Scene) {}

  setItems(items: LootSnapshot[]): void {
    const seen = new Set<string>();
    for (const item of items) {
      seen.add(item.id);
      if (item.collected) {
        this.remove(item.id);
        continue;
      }

      let visual = this.visuals.get(item.id);
      if (!visual) {
        const group = new THREE.Group();
        group.position.set(item.x, item.y, item.z);
        const color = item.type === "medkit" ? 0x72f0bc : 0x7dcbff;
        const material = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.7,
          metalness: 0.35,
          roughness: 0.28
        });
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 1), material);
        crystal.castShadow = true;
        group.add(crystal);

        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.5, 0.12, 12),
          new THREE.MeshStandardMaterial({ color: 0x173b4a, metalness: 0.6, roughness: 0.35 })
        );
        base.position.y = -0.42;
        group.add(base);

        const light = new THREE.PointLight(color, 2.4, 5);
        light.position.y = 0.4;
        group.add(light);
        this.scene.add(group);
        visual = { group, snapshot: item };
        this.visuals.set(item.id, visual);
      }
      visual.snapshot = item;
      visual.group.visible = true;
    }

    for (const id of this.visuals.keys()) {
      if (!seen.has(id)) this.remove(id);
    }
  }

  update(deltaSeconds: number, elapsedSeconds: number): void {
    for (const visual of this.visuals.values()) {
      visual.group.rotation.y += deltaSeconds * 0.8;
      visual.group.position.y = visual.snapshot.y + Math.sin(elapsedSeconds * 2.2 + visual.snapshot.x) * 0.13;
    }
  }

  nearest(position: THREE.Vector3, maxDistance = 3.6): LootSnapshot | null {
    let best: LootSnapshot | null = null;
    let bestDistance = maxDistance;
    for (const visual of this.visuals.values()) {
      if (!visual.group.visible) continue;
      const item = visual.snapshot;
      const distance = Math.hypot(position.x - item.x, position.z - item.z);
      if (distance < bestDistance) {
        best = item;
        bestDistance = distance;
      }
    }
    return best;
  }

  dispose(): void {
    for (const id of this.visuals.keys()) this.remove(id);
  }

  private remove(id: string): void {
    const visual = this.visuals.get(id);
    if (!visual) return;
    this.scene.remove(visual.group);
    visual.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
    this.visuals.delete(id);
  }
}
