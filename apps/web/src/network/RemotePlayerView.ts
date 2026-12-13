import * as THREE from "three";
import { createPreviewCharacter } from "../player/createPreviewCharacter";
import type { NetworkPlayerSnapshot } from "./MultiplayerClient";

interface RemoteAvatar {
  model: THREE.Group;
  target: THREE.Vector3;
  targetYaw: number;
  name: string;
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
        this.scene.add(model);

        avatar = {
          model,
          target: new THREE.Vector3(snapshot.x, snapshot.y, snapshot.z),
          targetYaw: snapshot.yaw,
          name: snapshot.name
        };
        this.avatars.set(snapshot.sessionId, avatar);
      }

      avatar.target.set(snapshot.x, snapshot.y, snapshot.z);
      avatar.targetYaw = snapshot.yaw;
      avatar.name = snapshot.name;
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
