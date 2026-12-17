import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsSelfTestResult } from "@nexus-island/game-types";
import type { IslandCollisionData } from "../world/createIsland";
import { InputManager } from "./InputManager";
import { runPhysicsSelfTest } from "../physics/selfTest";
import { cameraRelativeMovement } from "@nexus-island/game-core/movement";
import type { BuildPieceSnapshot } from "../network/MultiplayerClient";

const FIXED_STEP = 1 / 60;
const CAPSULE_HALF_HEIGHT = 0.75;
const CAPSULE_RADIUS = 0.38;
const CAPSULE_BOTTOM_OFFSET = CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS;

export class PlayerController {
  readonly physicsTest: PhysicsSelfTestResult;

  private readonly world: RAPIER.World;
  private readonly body: RAPIER.RigidBody;
  private readonly collider: RAPIER.Collider;
  private readonly characterController: RAPIER.KinematicCharacterController;
  private readonly spawn = new THREE.Vector3();
  private readonly cameraTarget = new THREE.Vector3();
  private readonly leftArm: THREE.Object3D | null;
  private readonly rightArm: THREE.Object3D | null;
  private readonly leftLeg: THREE.Object3D | null;
  private readonly rightLeg: THREE.Object3D | null;

  private accumulator = 0;
  private verticalVelocity = 0;
  private grounded = false;
  private horizontalSpeed = 0;
  private animationTime = 0;
  private gliding = false;
  private readonly buildingBodies: RAPIER.RigidBody[] = [];
  private buildSignature = "";

  private constructor(
    private readonly character: THREE.Group,
    world: RAPIER.World,
    body: RAPIER.RigidBody,
    collider: RAPIER.Collider,
    characterController: RAPIER.KinematicCharacterController,
    physicsTest: PhysicsSelfTestResult
  ) {
    this.world = world;
    this.body = body;
    this.collider = collider;
    this.characterController = characterController;
    this.physicsTest = physicsTest;
    this.leftArm = character.getObjectByName("arm-left") ?? null;
    this.rightArm = character.getObjectByName("arm-right") ?? null;
    this.leftLeg = character.getObjectByName("leg-left") ?? null;
    this.rightLeg = character.getObjectByName("leg-right") ?? null;
    this.syncVisual();
  }

  static async create(
    character: THREE.Group,
    collision: IslandCollisionData
  ): Promise<PlayerController> {
    await RAPIER.init();
    const physicsTest = await runPhysicsSelfTest();

    const world = new RAPIER.World({ x: 0, y: -24, z: 0 });
    world.timestep = FIXED_STEP;

    const staticBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const terrainCollider = RAPIER.ColliderDesc.trimesh(
      Float32Array.from(collision.terrainVertices),
      Uint32Array.from(collision.terrainIndices)
    ).setFriction(0.9);
    world.createCollider(terrainCollider, staticBody);

    for (const box of collision.boxes) {
      const descriptor = RAPIER.ColliderDesc
        .cuboid(box.halfX, box.halfY, box.halfZ)
        .setTranslation(box.x, box.y, box.z)
        .setFriction(0.85);
      world.createCollider(descriptor, staticBody);
    }

    for (const cylinder of collision.cylinders) {
      const descriptor = RAPIER.ColliderDesc
        .cylinder(cylinder.halfHeight, cylinder.radius)
        .setTranslation(cylinder.x, cylinder.y, cylinder.z)
        .setFriction(0.8);
      world.createCollider(descriptor, staticBody);
    }

    const spawn = character.position.clone();
    const bodyCenterY = spawn.y + CAPSULE_BOTTOM_OFFSET + 0.1;
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc
        .kinematicPositionBased()
        .setTranslation(spawn.x, bodyCenterY, spawn.z)
    );
    const collider = world.createCollider(
      RAPIER.ColliderDesc
        .capsule(CAPSULE_HALF_HEIGHT, CAPSULE_RADIUS)
        .setFriction(0),
      body
    );

    const characterController = world.createCharacterController(0.015);
    characterController.setMaxSlopeClimbAngle(48 * Math.PI / 180);
    characterController.setMinSlopeSlideAngle(62 * Math.PI / 180);
    characterController.enableAutostep(0.34, 0.2, false);
    characterController.enableSnapToGround(0.28);

    world.step();

    const controller = new PlayerController(
      character,
      world,
      body,
      collider,
      characterController,
      physicsTest
    );
    controller.spawn.copy(spawn);
    return controller;
  }

  update(frameDelta: number, input: InputManager, yaw: number): void {
    this.accumulator += Math.min(frameDelta, 0.1);

    while (this.accumulator >= FIXED_STEP) {
      this.fixedUpdate(input, yaw);
      this.accumulator -= FIXED_STEP;
    }

    // Apply mouse-look to the visible character every render update, not only
    // when a fixed physics step happens. The faceplate points along local +Z.
    this.character.rotation.y = yaw;
    this.syncVisual();
  }

  getCameraTarget(target = this.cameraTarget): THREE.Vector3 {
    const position = this.body.translation();
    return target.set(position.x, position.y - CAPSULE_BOTTOM_OFFSET + 1.15, position.z);
  }

  getPosition(target = new THREE.Vector3()): THREE.Vector3 {
    const position = this.body.translation();
    return target.set(position.x, position.y - CAPSULE_BOTTOM_OFFSET, position.z);
  }

  setServerPosition(x: number, y: number, z: number, yaw: number): void {
    this.spawn.set(x, y, z);
    this.body.setTranslation({
      x,
      y: y + CAPSULE_BOTTOM_OFFSET + 0.1,
      z
    }, true);
    this.verticalVelocity = 0;
    this.grounded = false;
    this.accumulator = 0;
    this.gliding = false;
    this.character.rotation.y = yaw;
    this.syncVisual();
  }

  setRespawnPoint(): void {
    const position = this.getPosition();
    this.spawn.copy(position);
    this.gliding = false;
  }

  setGliding(active: boolean): void {
    this.gliding = active && !this.grounded;
    if (this.gliding && this.verticalVelocity > -2) this.verticalVelocity = -2;
  }

  getGliding(): boolean { return this.gliding; }

  setBuildPieces(pieces: BuildPieceSnapshot[]): void {
    const signature = pieces.map(piece => [piece.id,piece.type,piece.x,piece.y,piece.z,piece.yaw].join(":")).join("|");
    if (signature === this.buildSignature) return;
    this.buildSignature = signature;
    for (const body of this.buildingBodies) this.world.removeRigidBody(body);
    this.buildingBodies.length = 0;
    for (const piece of pieces) {
      let halfX=1.5,halfY=0.12,halfZ=1.5;
      let descriptor=RAPIER.RigidBodyDesc.fixed().setTranslation(piece.x,piece.y,piece.z);
      if(piece.type==="wall"){
        const quarterTurn=Math.abs(Math.sin(piece.yaw))>0.5;
        halfX=quarterTurn?0.12:1.5;halfY=1.5;halfZ=quarterTurn?1.5:0.12;
      }else if(piece.type==="ramp"){
        halfX=1.5;halfY=0.11;halfZ=2.125;
        const yawRotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),piece.yaw);
        const slopeRotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/4);
        const rotation=yawRotation.multiply(slopeRotation);
        descriptor=descriptor.setRotation({x:rotation.x,y:rotation.y,z:rotation.z,w:rotation.w});
      }
      const body=this.world.createRigidBody(descriptor);
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(halfX,halfY,halfZ).setFriction(0.82),body);
      this.buildingBodies.push(body);
    }
  }

  isGrounded(): boolean {
    return this.grounded;
  }

  getSpeed(): number {
    return this.horizontalSpeed;
  }

  dispose(): void {
    this.world.removeCharacterController(this.characterController);
    this.world.free();
  }

  private fixedUpdate(input: InputManager, yaw: number): void {
    let current = this.body.translation();

    if (current.y < -15) {
      this.body.setTranslation({
        x: this.spawn.x,
        y: this.spawn.y + CAPSULE_BOTTOM_OFFSET + 0.1,
        z: this.spawn.z
      }, true);
      current = this.body.translation();
      this.verticalVelocity = 0;
      this.grounded = false;
    }

    const axes = input.getMovementAxes();
    const movementLength = Math.hypot(axes.strafe, axes.forward);
    const direction = cameraRelativeMovement(axes, yaw);

    const speed = this.gliding ? 10.5 : input.isSprinting() ? 9.0 : 5.8;
    this.horizontalSpeed = movementLength > 0.001 ? speed : 0;

    if (this.grounded) {
      if (input.consumeJumpRequest()) {
        this.verticalVelocity = 8.3;
        this.grounded = false;
      } else {
        this.verticalVelocity = -2.0;
        input.consumeJumpRequest();
      }
    } else {
      input.consumeJumpRequest();
      if (this.gliding) this.verticalVelocity = Math.max(this.verticalVelocity - 3.8 * FIXED_STEP, -7.2);
      else this.verticalVelocity = Math.max(this.verticalVelocity - 24 * FIXED_STEP, -34);
    }

    this.characterController.computeColliderMovement(this.collider, {
      x: direction.x * speed * FIXED_STEP,
      y: this.verticalVelocity * FIXED_STEP,
      z: direction.z * speed * FIXED_STEP
    });

    const corrected = this.characterController.computedMovement();
    this.body.setNextKinematicTranslation({
      x: current.x + corrected.x,
      y: current.y + corrected.y,
      z: current.z + corrected.z
    });

    this.world.step();
    this.grounded = this.characterController.computedGrounded();
    if (this.grounded) this.gliding = false;
    this.animationTime += FIXED_STEP;
    this.animateLimbs(movementLength > 0.001);
  }

  private syncVisual(): void {
    const position = this.body.translation();
    this.character.position.set(
      position.x,
      position.y - CAPSULE_BOTTOM_OFFSET - 0.1,
      position.z
    );
  }

  private animateLimbs(moving: boolean): void {
    const swing = moving ? Math.sin(this.animationTime * 10) * 0.48 : 0;
    if (this.leftArm) this.leftArm.rotation.x = swing;
    if (this.rightArm) this.rightArm.rotation.x = -swing;
    if (this.leftLeg) this.leftLeg.rotation.x = -swing * 0.8;
    if (this.rightLeg) this.rightLeg.rotation.x = swing * 0.8;
  }
}
