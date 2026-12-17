import * as THREE from "three";
import { createPreviewCharacter } from "../player/createPreviewCharacter";

export interface StaticBoxCollider {
  x: number;
  y: number;
  z: number;
  halfX: number;
  halfY: number;
  halfZ: number;
}

export interface StaticCylinderCollider {
  x: number;
  y: number;
  z: number;
  halfHeight: number;
  radius: number;
}

export interface IslandCollisionData {
  terrainVertices: number[];
  terrainIndices: number[];
  boxes: StaticBoxCollider[];
  cylinders: StaticCylinderCollider[];
}

export function terrainHeight(x: number, z: number): number {
  const radius = Math.sqrt(x * x + z * z);
  const edge = THREE.MathUtils.smoothstep(radius, 58, 76);
  const hills =
    Math.sin(x * 0.075) * 2.1 +
    Math.cos(z * 0.09) * 1.7 +
    Math.sin((x + z) * 0.045) * 2.4;
  const ridge = Math.max(0, 1 - Math.abs(x + 18) / 27) * 8;
  return hills + ridge - edge * 12 - 1.1;
}

function createTerrain(): { mesh: THREE.Mesh; vertices: number[]; indices: number[] } {
  const geometry = new THREE.PlaneGeometry(154, 154, 112, 112);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors: number[] = [];
  const low = new THREE.Color(0x274b42);
  const mid = new THREE.Color(0x568b60);
  const high = new THREE.Color(0xa6a879);

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const y = terrainHeight(x, z);
    positions.setY(i, y);

    const blend = THREE.MathUtils.clamp((y + 3) / 12, 0, 1);
    const color = y > 6
      ? mid.clone().lerp(high, THREE.MathUtils.clamp((y - 6) / 8, 0, 1))
      : low.clone().lerp(mid, blend);
    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0
  });
  const terrain = new THREE.Mesh(geometry, material);
  terrain.name = "Island terrain";
  terrain.receiveShadow = true;

  const indices = geometry.index ? Array.from(geometry.index.array) : [];
  return {
    mesh: terrain,
    vertices: Array.from(positions.array),
    indices
  };
}

function addTree(
  group: THREE.Group,
  x: number,
  z: number,
  scale: number,
  collision: IslandCollisionData
): void {
  const y = terrainHeight(x, z);
  const tree = new THREE.Group();
  tree.position.set(x, y, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.65, 7),
    new THREE.MeshStandardMaterial({ color: 0x76513a, roughness: 1 })
  );
  trunk.position.y = 0.82;
  trunk.castShadow = true;
  tree.add(trunk);

  const crownMaterial = new THREE.MeshStandardMaterial({
    color: 0x2d8063,
    roughness: 0.92
  });
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 1),
    crownMaterial
  );
  crown.position.y = 1.85;
  crown.scale.set(1, 1.25, 1);
  crown.castShadow = true;
  tree.add(crown);
  group.add(tree);

  collision.cylinders.push({
    x,
    y: y + 0.82 * scale,
    z,
    halfHeight: 0.82 * scale,
    radius: 0.21 * scale
  });
}

function addBuilding(
  group: THREE.Group,
  collision: IslandCollisionData,
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  tint: number
): void {
  const y = terrainHeight(x, z);
  const building = new THREE.Group();
  building.position.set(x, y, z);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: tint, roughness: 0.72, metalness: 0.12 })
  );
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  building.add(body);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.25, 0.18, depth + 0.25),
    new THREE.MeshStandardMaterial({ color: 0x233d4a, roughness: 0.55, metalness: 0.3 })
  );
  roof.position.y = height + 0.08;
  roof.castShadow = true;
  building.add(roof);

  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x74e6de,
    emissive: 0x1a6a67,
    emissiveIntensity: 0.45,
    metalness: 0.25
  });
  for (let level = 0; level < Math.min(3, Math.floor(height / 1.7)); level += 1) {
    for (const side of [-1, 1]) {
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.62, 0.05),
        windowMaterial
      );
      windowMesh.position.set(side * width * 0.23, 1.15 + level * 1.65, depth / 2 + 0.03);
      building.add(windowMesh);
    }
  }
  group.add(building);

  collision.boxes.push(
    {
      x,
      y: y + height / 2,
      z,
      halfX: width / 2,
      halfY: height / 2,
      halfZ: depth / 2
    },
    {
      x,
      y: y + height + 0.08,
      z,
      halfX: (width + 0.25) / 2,
      halfY: 0.09,
      halfZ: (depth + 0.25) / 2
    }
  );
}

function addNexusLandmark(group: THREE.Group, collision: IslandCollisionData): void {
  const x = 0;
  const z = -4;
  const y = terrainHeight(x, z);
  const landmark = new THREE.Group();
  landmark.position.set(x, y, z);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(4.5, 5.4, 1.1, 12),
    new THREE.MeshStandardMaterial({ color: 0x243b4c, metalness: 0.72, roughness: 0.32 })
  );
  base.position.y = 0.55;
  base.castShadow = true;
  base.receiveShadow = true;
  landmark.add(base);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 1.15, 9.5, 10),
    new THREE.MeshStandardMaterial({
      color: 0x3c6170,
      metalness: 0.7,
      roughness: 0.25,
      emissive: 0x082b35
    })
  );
  pillar.position.y = 5.2;
  pillar.castShadow = true;
  landmark.add(pillar);

  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0x61f8e3,
    emissive: 0x20cdb7,
    emissiveIntensity: 1.4,
    metalness: 0.4,
    roughness: 0.2
  });

  for (let i = 0; i < 3; i += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.15 + i * 0.48, 0.095, 10, 48),
      ringMaterial
    );
    ring.position.y = 3.2 + i * 2.1;
    ring.rotation.x = Math.PI / 2 + (i % 2) * 0.3;
    ring.rotation.y = i * 0.45;
    ring.castShadow = true;
    landmark.add(ring);
  }

  const beacon = new THREE.PointLight(0x46ffe1, 22, 38, 2);
  beacon.position.y = 8.5;
  landmark.add(beacon);
  group.add(landmark);

  collision.cylinders.push(
    { x, y: y + 0.55, z, halfHeight: 0.55, radius: 4.9 },
    { x, y: y + 5.2, z, halfHeight: 4.75, radius: 0.95 }
  );
}

export function createIsland(): {
  group: THREE.Group;
  character: THREE.Group;
  collision: IslandCollisionData;
} {
  const group = new THREE.Group();
  group.name = "NEXUS ISLAND environment";

  const collision: IslandCollisionData = {
    terrainVertices: [],
    terrainIndices: [],
    boxes: [],
    cylinders: []
  };

  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 500),
    new THREE.MeshStandardMaterial({
      color: 0x0d5365,
      roughness: 0.28,
      metalness: 0.36
    })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -2.5;
  ocean.receiveShadow = true;
  group.add(ocean);

  const terrain = createTerrain();
  group.add(terrain.mesh);
  collision.terrainVertices = terrain.vertices;
  collision.terrainIndices = terrain.indices;

  const treeRows = [
    [-34, -26], [-28, -35], [-19, -31], [27, -30], [38, -20],
    [33, 2], [40, 13], [27, 29], [12, 38], [-25, 30], [-38, 16],
    [-41, 0], [-32, -6], [18, -43], [-8, 43], [48, 24], [-48, -22]
  ];
  treeRows.forEach(([x, z], index) => {
    addTree(group, x, z, 0.8 + (index % 4) * 0.13, collision);
  });

  addBuilding(group, collision, 19, 13, 5, 5, 8.5, 0xc3bba4);
  addBuilding(group, collision, 27, 14, 4.5, 5, 5.8, 0xb9a98e);
  addBuilding(group, collision, 21, 22, 6, 4, 4.5, 0x7d9ca0);
  addBuilding(group, collision, 31, 23, 4, 4, 7.1, 0xd1c9af);
  addBuilding(group, collision, -25, 18, 5, 6, 4.2, 0xc7b896);
  addNexusLandmark(group, collision);

  const character = createPreviewCharacter();
  character.position.set(8, terrainHeight(8, 7) - 0.1, 7);
  group.add(character);

  return { group, character, collision };
}
