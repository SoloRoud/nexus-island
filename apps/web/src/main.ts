import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GAME_CONFIG } from "@nexus-island/game-config";
import type { QualityPreset } from "@nexus-island/game-types";
import { createRenderer, applyQualityProfile } from "./engine/renderer";
import { FrameTelemetry } from "./engine/telemetry";
import { createIsland } from "./world/createIsland";
import { createHud } from "./ui/createHud";
import { InputManager } from "./player/InputManager";
import { ThirdPersonCamera } from "./camera/ThirdPersonCamera";
import { MultiplayerClient } from "./network/MultiplayerClient";
import { RemotePlayerView } from "./network/RemotePlayerView";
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
  const previewControls = new OrbitControls(camera, renderer.domElement);
  previewControls.enableDamping = true;
  previewControls.dampingFactor = 0.055;
  previewControls.minDistance = 35;
  previewControls.maxDistance = 165;
  previewControls.maxPolarAngle = Math.PI * 0.48;
  previewControls.target.set(0, 4, 0);
  previewControls.update();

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

  const { group: island, character, collision } = createIsland();
  scene.add(island);
  const cameraObstacles = island.children.filter((object) => object !== character);

  const input = new InputManager();
  const followCamera = new ThirdPersonCamera(camera);
  const remotePlayers = new RemotePlayerView(scene);
  const playerPosition = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const multiplayerServerUrl = (import.meta.env.VITE_GAME_SERVER_URL ?? "").trim();

  let quality: QualityPreset = "medium";
  let isPlaying = false;
  let playerController: import("./player/PlayerController").PlayerController | null = null;
  let multiplayer: MultiplayerClient | null = null;

  const hud = createHud(
    interfaceHost,
    quality,
    (nextQuality) => {
      quality = nextQuality;
      applyQualityProfile(renderer, quality);
    },
    input,
    () => {
      if (!playerController) return;
      followCamera.reset();
      renderer.domElement.requestPointerLock();
    },
    (sensitivity) => followCamera.setSensitivity(sensitivity)
  );

  hud.setEngineStatus("ready");
  hud.setPhysicsResult(null);
  hud.setPlayerReady(false);
  hud.setMultiplayerStatus(multiplayerServerUrl ? "CONNECTING" : "SOLO · NO SERVER URL");

  document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === renderer.domElement;
    isPlaying = locked;
    input.clear();

    if (locked) previewControls.enabled = false;
    else if (!playerController) previewControls.enabled = true;
    hud.setPlaying(locked);
  });

  // Mouse motion changes only the follow-camera yaw/pitch. A/D are keyboard strafe.
  document.addEventListener("mousemove", (event) => {
    if (document.pointerLockElement === renderer.domElement) {
      followCamera.handleMouseMove(event);
    }
  });

  renderer.domElement.addEventListener("wheel", (event) => {
    if (!isPlaying) return;
    event.preventDefault();
    followCamera.handleWheel(event);
  }, { passive: false });

  window.addEventListener("nexus-reset-camera", () => {
    camera.position.set(75, 58, 88);
    previewControls.target.set(0, 4, 0);
    previewControls.update();
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    applyQualityProfile(renderer, quality);
  });

  const telemetry = new FrameTelemetry();
  const clock = new THREE.Clock();
  let lastFpsUpdate = 0;
  let lastHudUpdate = 0;
  let networkSendAccumulator = 0;

  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), GAME_CONFIG.rendering.maxDeltaSeconds);

    if (isPlaying && playerController) {
      playerController.update(delta, input, followCamera.getYaw());
      const position = playerController.getPosition(playerPosition);
      followCamera.update(
        playerController.getCameraTarget(cameraTarget),
        cameraObstacles,
        delta
      );

      // Replicate movement snapshots at 20 Hz. The server validates each accepted position.
      if (multiplayer?.connected) {
        networkSendAccumulator += delta;
        if (networkSendAccumulator >= 0.05) {
          multiplayer.sendTransform({
            x: position.x,
            y: position.y,
            z: position.z,
            yaw: followCamera.getYaw(),
            grounded: playerController.isGrounded()
          });
          networkSendAccumulator = 0;
        }
      }

      lastHudUpdate += delta;
      if (lastHudUpdate >= 0.1) {
        hud.setGrounded(playerController.isGrounded());
        hud.setPosition(position.x, position.y, position.z, playerController.getSpeed());
        lastHudUpdate = 0;
      }
    } else {
      previewControls.update();
    }

    remotePlayers.update(delta);
    renderer.render(scene, camera);

    const fps = telemetry.update(delta);
    lastFpsUpdate += delta;
    if (lastFpsUpdate >= 0.5) {
      hud.setFps(fps);
      lastFpsUpdate = 0;
    }
  });

  void import("./player/PlayerController")
    .then(({ PlayerController }) => PlayerController.create(character, collision))
    .then((controller) => {
      playerController = controller;
      hud.setPhysicsResult(controller.physicsTest);
      hud.setPlayerReady(true);
      if (!controller.physicsTest.passed) console.warn(controller.physicsTest.message);

      if (!multiplayerServerUrl) {
        hud.setMultiplayerStatus("SOLO · SERVER NOT CONFIGURED");
        return;
      }

      const network = new MultiplayerClient(multiplayerServerUrl);
      multiplayer = network;

      network.onStatus = (status) => hud.setMultiplayerStatus(status);
      network.onWelcome = (welcome) => {
        controller.setServerPosition(
          welcome.player.x,
          welcome.player.y,
          welcome.player.z,
          welcome.player.yaw
        );
        remotePlayers.applySnapshot(welcome.players, welcome.sessionId);
      };
      network.onPlayersSnapshot = (players) => {
        remotePlayers.applySnapshot(players, network.sessionId);
      };
      network.onCorrection = (acceptedPlayer, reason) => {
        controller.setServerPosition(
          acceptedPlayer.x,
          acceptedPlayer.y,
          acceptedPlayer.z,
          acceptedPlayer.yaw
        );
        console.warn(`[nexus network] server corrected movement: ${reason}`);
      };
      network.onLatency = (milliseconds) => {
        console.debug(`[nexus network] round-trip: ${Math.round(milliseconds)} ms`);
      };

      void network.connect("Explorer").catch((error: unknown) => {
        console.warn("[nexus network] multiplayer is unavailable:", error);
        hud.setMultiplayerStatus("OFFLINE · SOLO MODE");
      });
    })
    .catch((error: unknown) => {
      console.error("Player physics could not initialise:", error);
      hud.setEngineStatus("physics error");
      hud.setPhysicsResult({
        passed: false,
        finalHeight: Number.NaN,
        message: "Player physics could not initialise"
      });
    });

  window.addEventListener("beforeunload", () => {
    input.dispose();
    void multiplayer?.disconnect();
    remotePlayers.dispose();
    playerController?.dispose();
    renderer.dispose();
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
