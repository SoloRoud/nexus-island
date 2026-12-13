import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GAME_CONFIG } from "@nexus-island/game-config";
import type { QualityPreset } from "@nexus-island/game-types";
import { createRenderer, applyQualityProfile } from "./engine/renderer";
import { FrameTelemetry } from "./engine/telemetry";
import { createIsland } from "./world/createIsland";
import { createHud } from "./ui/createHud";
import "./style.css";

async function start(): Promise<void> {
  const sceneHost = document.querySelector<HTMLElement>("#scene-root");
  const interfaceHost = document.querySelector<HTMLElement>("#interface-root");
  if (!sceneHost || !interfaceHost) throw new Error("NEXUS application roots were not found.");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x83aeb2);
  scene.fog = new THREE.FogExp2(0x83aeb2, 0.0038);

  const camera = new THREE.PerspectiveCamera(
    54,
    window.innerWidth / window.innerHeight,
    0.1,
    600
  );
  camera.position.set(75, 58, 88);

  const renderer = createRenderer(sceneHost);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 35;
  controls.maxDistance = 165;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.target.set(0, 4, 0);
  controls.update();

  const ambient = new THREE.HemisphereLight(0xdff8f2, 0x3c5960, 2.1);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffe6c1, 3.1);
  sun.position.set(-55, 90, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -100;
  sun.shadow.camera.right = 100;
  sun.shadow.camera.top = 100;
  sun.shadow.camera.bottom = -100;
  sun.shadow.bias = -0.00015;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x64d9d4, 0.65);
  fill.position.set(55, 25, -65);
  scene.add(fill);

  const { group: island } = createIsland();
  scene.add(island);

  let quality: QualityPreset = "medium";
  const hud = createHud(interfaceHost, quality, (nextQuality) => {
    quality = nextQuality;
    applyQualityProfile(renderer, quality);
  });

  window.addEventListener("nexus-reset-camera", () => {
    camera.position.set(75, 58, 88);
    controls.target.set(0, 4, 0);
    controls.update();
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    applyQualityProfile(renderer, quality);
  });

  hud.setEngineStatus("ready");
  hud.setPhysicsResult(null);

  const telemetry = new FrameTelemetry();
  const clock = new THREE.Clock();
  let lastFpsUpdate = 0;

  // Render the island immediately; the Rapier self-test is loaded as a separate chunk.
  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), GAME_CONFIG.rendering.maxDeltaSeconds);
    controls.update();
    renderer.render(scene, camera);

    const fps = telemetry.update(delta);
    lastFpsUpdate += delta;
    if (lastFpsUpdate >= 0.5) {
      hud.setFps(fps);
      lastFpsUpdate = 0;
    }
  });

  void import("./physics/selfTest")
    .then(({ runPhysicsSelfTest }) => runPhysicsSelfTest())
    .then((physicsResult) => {
      hud.setPhysicsResult(physicsResult);
      if (!physicsResult.passed) console.warn(physicsResult.message);
    })
    .catch((error: unknown) => {
      console.error("Rapier initialisation failed:", error);
      hud.setPhysicsResult({
        passed: false,
        finalHeight: Number.NaN,
        message: "Rapier could not initialise"
      });
    });
}

start().catch((error: unknown) => {
  console.error(error);
  const interfaceHost = document.querySelector<HTMLElement>("#interface-root");
  if (interfaceHost) {
    interfaceHost.innerHTML = `
      <section style="position:absolute;inset:30% 20px auto;color:white;text-align:center;font-family:sans-serif">
        <h1>NEXUS ISLAND</h1>
        <p>The 3D engine could not start. Check WebGL support and reload the page.</p>
      </section>
    `;
  }
});
