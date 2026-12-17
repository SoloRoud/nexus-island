import * as THREE from "three";
import type { BuildPieceSnapshot, BuildType } from "../network/MultiplayerClient";

function addBox(
  group: THREE.Group,
  geometry: THREE.BoxGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function createBuildModel(type: BuildType, preview = false): THREE.Group {
  const group = new THREE.Group();
  const wood = preview
    ? new THREE.MeshStandardMaterial({ color: 0x49f3ac, transparent: true, opacity: 0.48, roughness: 0.7, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 0.86 });
  const plank = preview
    ? wood
    : new THREE.MeshStandardMaterial({ color: 0xb18458, roughness: 0.9 });
  const beam = preview
    ? wood
    : new THREE.MeshStandardMaterial({ color: 0x68472f, roughness: 0.92 });

  if (type === "wall") {
    // Framed timber wall with separated boards instead of a solid block.
    for (const x of [-1.4, 0, 1.4]) {
      addBox(group, new THREE.BoxGeometry(0.16, 3, 0.22), beam, x, 0, 0);
    }
    for (const y of [-1.4, 1.4]) {
      addBox(group, new THREE.BoxGeometry(3, 0.18, 0.22), beam, 0, y, 0);
    }
    for (const x of [-1.05, -0.63, -0.21, 0.21, 0.63, 1.05]) {
      addBox(group, new THREE.BoxGeometry(0.37, 2.62, 0.12), plank, x, 0, 0.045);
    }
  } else if (type === "floor") {
    // Individual deck boards with two darker support joists underneath.
    for (let index = 0; index < 7; index += 1) {
      const z = -1.28 + index * 0.425;
      addBox(group, new THREE.BoxGeometry(3, 0.11, 0.39), plank, 0, 0.02, z);
    }
    for (const z of [-1.22, 1.22]) {
      addBox(group, new THREE.BoxGeometry(3, 0.2, 0.18), beam, 0, -0.13, z);
    }
  } else {
    // Sloped deck with side rails. The same geometry is used by the preview.
    const deck = new THREE.Group();
    deck.rotation.x = -Math.PI / 4;
    group.add(deck);
    for (let index = 0; index < 7; index += 1) {
      const z = -1.72 + index * 0.57;
      addBox(deck, new THREE.BoxGeometry(3, 0.11, 0.52), plank, 0, 0, z);
    }
    for (const x of [-1.37, 1.37]) {
      addBox(deck, new THREE.BoxGeometry(0.18, 0.2, 4.25), beam, x, -0.12, 0);
    }
  }

  if (preview) {
    group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = false;
        object.receiveShadow = false;
      }
    });
  }
  return group;
}

function disposeGroup(group: THREE.Group): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    const list = Array.isArray(object.material) ? object.material : [object.material];
    list.forEach((material) => materials.add(material));
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

export class BuildView {
  private readonly pieces = new Map<string, THREE.Group>();
  private preview: THREE.Group | null = null;
  private previewType: BuildType | null = null;
  private previewMaterial: THREE.MeshStandardMaterial | null = null;

  constructor(private readonly scene: THREE.Scene) {}

  setPieces(snapshots: BuildPieceSnapshot[]): void {
    const seen = new Set<string>();
    for (const piece of snapshots) {
      seen.add(piece.id);
      if (this.pieces.has(piece.id)) continue;
      const group = createBuildModel(piece.type);
      group.position.set(piece.x, piece.y, piece.z);
      group.rotation.y = piece.yaw;
      this.scene.add(group);
      this.pieces.set(piece.id, group);
    }
    for (const id of this.pieces.keys()) {
      if (!seen.has(id)) this.remove(id);
    }
  }

  setPreview(
    type: BuildType,
    x: number,
    y: number,
    z: number,
    yaw: number,
    valid: boolean,
    visible: boolean
  ): void {
    if (!this.preview || this.previewType !== type) {
      this.clearPreview();
      this.preview = createBuildModel(type, true);
      this.previewType = type;
      this.preview.traverse((object) => {
        if (object instanceof THREE.Mesh && !this.previewMaterial) {
          this.previewMaterial = object.material as THREE.MeshStandardMaterial;
        }
      });
      this.previewMaterial = this.previewMaterial!;
      this.previewMaterial.color.setHex(0x49f3ac);
      this.previewMaterial.emissive.setHex(0x0b7048);
      this.previewMaterial.emissiveIntensity = 0.45;
      this.scene.add(this.preview);
    }

    this.preview.position.set(x, y, z);
    this.preview.rotation.y = yaw;
    this.preview.visible = visible;
    this.previewMaterial?.color.setHex(valid ? 0x49f3ac : 0xff5b69);
    this.previewMaterial?.emissive.setHex(valid ? 0x0b7048 : 0x741d2b);
  }

  clearPreview(): void {
    if (this.preview) {
      this.scene.remove(this.preview);
      disposeGroup(this.preview);
    }
    this.preview = null;
    this.previewType = null;
    this.previewMaterial = null;
  }

  dispose(): void {
    this.clearPreview();
    for (const id of this.pieces.keys()) this.remove(id);
  }

  private remove(id: string): void {
    const group = this.pieces.get(id);
    if (!group) return;
    this.scene.remove(group);
    disposeGroup(group);
    this.pieces.delete(id);
  }
}
