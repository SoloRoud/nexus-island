import * as THREE from "three";

export function createPreviewCharacter(): THREE.Group {
  const character = new THREE.Group();
  character.name = "Nexus preview character";

  const suit = new THREE.MeshStandardMaterial({
    color: 0x182b3c,
    roughness: 0.7,
    metalness: 0.24
  });
  const accent = new THREE.MeshStandardMaterial({
    color: 0x35e0d0,
    roughness: 0.35,
    metalness: 0.55,
    emissive: 0x063d3b,
    emissiveIntensity: 0.7
  });
  const visor = new THREE.MeshStandardMaterial({
    color: 0x9ffff0,
    roughness: 0.18,
    metalness: 0.5,
    emissive: 0x1d8d85,
    emissiveIntensity: 0.45
  });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.62, 5, 10), suit);
  torso.position.y = 1.25;
  torso.castShadow = true;
  character.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 16), suit);
  head.position.y = 2.08;
  head.castShadow = true;
  character.add(head);

  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.13, 0.13), visor);
  faceplate.position.set(0, 2.1, 0.245);
  character.add(faceplate);

  const chestMark = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 24), accent);
  chestMark.position.set(0, 1.47, 0.35);
  character.add(chestMark);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.48, 4, 8), suit);
    leg.position.set(side * 0.17, 0.48, 0);
    leg.name = side < 0 ? "leg-left" : "leg-right";
    leg.castShadow = true;
    character.add(leg);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.48, 4, 8), suit);
    arm.position.set(side * 0.47, 1.35, 0);
    arm.name = side < 0 ? "arm-left" : "arm-right";
    arm.rotation.z = side * -0.12;
    arm.castShadow = true;
    character.add(arm);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), accent);
    shoulder.position.set(side * 0.42, 1.64, 0);
    character.add(shoulder);
  }

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.2), accent);
  backpack.position.set(0, 1.43, -0.34);
  character.add(backpack);

  return character;
}
