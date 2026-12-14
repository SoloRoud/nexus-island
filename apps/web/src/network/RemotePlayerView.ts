import * as THREE from "three";
import { createPreviewCharacter } from "../player/createPreviewCharacter";
import type { NetworkPlayerSnapshot } from "./MultiplayerClient";

interface RemoteAvatar {
  model: THREE.Group;
  target: THREE.Vector3;
  targetYaw: number;
  name: string;
  glider: THREE.Group;
}

export class RemotePlayerView {
  private readonly avatars = new Map<string, RemoteAvatar>();

  constructor(private readonly scene: THREE.Scene) {}

  applySnapshot(
    snapshots: NetworkPlayerSnapshot[],
    ownSessionId: string | null
  ): void {
    const seen = new Set<string>();

    for (const snapshot of snapshots) {
      if (snapshot.sessionId === ownSessionId) continue;
      seen.add(snapshot.sessionId);

      let avatar = this.avatars.get(snapshot.sessionId);
      if (!avatar) {
        const model = createPreviewCharacter();
        model.name = `Remote player · ${snapshot.name}`;
        model.scale.setScalar(0.96);
        model.position.set(snapshot.x, snapshot.y, snapshot.z);
        const glider = new THREE.Group();
        const canopy = new THREE.Mesh(
          new THREE.SphereGeometry(2.45,20,10,0,Math.PI*2,0,Math.PI/2),
          new THREE.MeshStandardMaterial({color:0x65bdf3,side:THREE.DoubleSide,roughness:0.55})
        );
        canopy.scale.set(1.2,0.62,0.72);canopy.position.y=4.1;glider.add(canopy);
        glider.visible=false;model.add(glider);this.scene.add(model);
        avatar = {
          model,target:new THREE.Vector3(snapshot.x,snapshot.y,snapshot.z),
          targetYaw:snapshot.yaw,name:snapshot.name,glider
        };
        this.avatars.set(snapshot.sessionId, avatar);
      }

      avatar.target.set(snapshot.x, snapshot.y, snapshot.z);
      avatar.targetYaw = snapshot.yaw;
      avatar.name = snapshot.name;
      avatar.glider.visible = snapshot.gliding;
    }

    for (const [sessionId, avatar] of this.avatars) {
      if (seen.has(sessionId)) continue;
      this.scene.remove(avatar.model);
      this.disposeObject(avatar.model);
      this.avatars.delete(sessionId);
    }
  }

  update(deltaSeconds: number): void {
    const alpha = 1 - Math.exp(-14 * Math.min(deltaSeconds, 0.1));

    for (const avatar of this.avatars.values()) {
      avatar.model.position.lerp(avatar.target, alpha);
      const angleDelta = Math.atan2(
        Math.sin(avatar.targetYaw - avatar.model.rotation.y),
        Math.cos(avatar.targetYaw - avatar.model.rotation.y)
      );
      avatar.model.rotation.y += angleDelta * alpha;
    }
  }

  dispose(): void {
    for (const avatar of this.avatars.values()) {
      this.scene.remove(avatar.model);
      this.disposeObject(avatar.model);
    }
    this.avatars.clear();
  }

  private disposeObject(root: THREE.Object3D): void {
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach((material) => material.dispose());
    });
  }
}
