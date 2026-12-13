import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsSelfTestResult } from "@nexus-island/game-types";

export async function runPhysicsSelfTest(): Promise<PhysicsSelfTestResult> {
  // Rapier must already be initialized by the physics runtime.
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 60;

  const floorBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(5, 0.25, 5).setTranslation(0, -0.25, 0),
    floorBody
  );

  const fallingBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 4, 0)
  );
  world.createCollider(RAPIER.ColliderDesc.ball(0.5), fallingBody);

  for (let frame = 0; frame < 180; frame += 1) {
    world.step();
  }

  const finalHeight = fallingBody.translation().y;
  const passed = Number.isFinite(finalHeight) && finalHeight > 0.25 && finalHeight < 1.25;

  world.free();

  return {
    passed,
    finalHeight,
    message: passed
      ? "Rapier OK · cuerpo dinámico apoyado sobre el suelo"
      : "La prueba física no alcanzó el estado de reposo esperado"
  };
}
