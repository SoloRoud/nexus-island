import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GAME_CONFIG } from "@nexus-island/game-config";
import type { QualityPreset } from "@nexus-island/game-types";
import { createRenderer, applyQualityProfile } from "./engine/renderer";
import { FrameTelemetry } from "./engine/telemetry";
import { createIsland, terrainHeight } from "./world/createIsland";
import { createHud } from "./ui/createHud";
import { InputManager } from "./player/InputManager";
import { ThirdPersonCamera } from "./camera/ThirdPersonCamera";
import { MultiplayerClient, type MatchSnapshot, type PlayerLifeState } from "./network/MultiplayerClient";
import { RemotePlayerView } from "./network/RemotePlayerView";
import { DropPlaneView } from "./gameplay/DropPlaneView";
import { LootView } from "./gameplay/LootView";
import { GliderView } from "./gameplay/GliderView";
import { ResourceNodeView } from "./gameplay/ResourceNodeView";
import { BuildView } from "./gameplay/BuildView";
import type { BuildType } from "./network/MultiplayerClient";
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
  const transportView = new DropPlaneView(scene);
  const lootView = new LootView(scene);
  const gliderView = new GliderView(scene);
  const resourceView = new ResourceNodeView(scene);
  const buildView = new BuildView(scene);
  const buildTerrain = island.getObjectByName("Island terrain") as THREE.Mesh;
  const buildRaycaster = new THREE.Raycaster();
  const buildRayOrigin = new THREE.Vector3();
  const buildRayDirection = new THREE.Vector3();
  const playerPosition = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const multiplayerServerUrl = (import.meta.env.VITE_GAME_SERVER_URL ?? "").trim();

  let quality: QualityPreset = "medium";
  let isPlaying = false;
  let wantsToStartMatch = false;
  let playerController: import("./player/PlayerController").PlayerController | null = null;
  let multiplayer: MultiplayerClient | null = null;
  let matchState: MatchSnapshot | null = null;
  let localLifeState: PlayerLifeState = "lobby";
  let glidingActive = false;
  let buildMode = false;
  let selectedBuildType: BuildType = "wall";
  let buildYaw = 0;
  let buildLevel = 0;
  let buildPlacement: {x:number;y:number;z:number;yaw:number;valid:boolean;reason:string} | null = null;
  let materialInventory = {wood:0,stone:0,metal:0};
  let elapsedSeconds = 0;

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
      wantsToStartMatch = true;
      followCamera.reset();
      renderer.domElement.requestPointerLock();
      if (multiplayer?.connected) multiplayer.readyUp();
    },
    (sensitivity) => followCamera.setSensitivity(sensitivity)
  );

  hud.setEngineStatus("ready");
  hud.setPhysicsResult(null);
  hud.setPlayerReady(false);
  hud.setMultiplayerStatus(multiplayerServerUrl ? "CONNECTING" : "SOLO · NO SERVER URL");
  hud.setInventory([], 100, 0);
  hud.setMaterials(0,0,0);
  hud.setBuildStatus(false,"wall",0,0);
  hud.setMatchStatus("LOBBY", "CONNECTING TO MATCH SERVICE");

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
    if (buildMode) {
      buildYaw = (buildYaw + (event.deltaY > 0 ? Math.PI/2 : -Math.PI/2) + Math.PI*2) % (Math.PI*2);
      hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);
      return;
    }
    followCamera.handleWheel(event);
  }, { passive: false });

  window.addEventListener("keydown", (event) => {
    if (!isPlaying || event.repeat || !playerController) return;
    if (event.code === "KeyB" && localLifeState === "landed" && matchState?.phase === "active") {
      buildMode = !buildMode;
      if (buildMode) buildYaw = Math.round(followCamera.getYaw() / (Math.PI/2)) * (Math.PI/2);
      hud.setBuildStatus(buildMode,selectedBuildType,buildYaw,buildLevel);
      event.preventDefault();
    } else if (buildMode && event.code === "Digit1") {
      selectedBuildType="wall";hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);event.preventDefault();
    } else if (buildMode && event.code === "Digit2") {
      selectedBuildType="floor";hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);event.preventDefault();
    } else if (buildMode && event.code === "Digit3") {
      selectedBuildType="ramp";hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);event.preventDefault();
    } else if (buildMode && event.code === "KeyR") {
      buildYaw=(buildYaw+Math.PI/2)%(Math.PI*2);hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);event.preventDefault();
    } else if (buildMode && event.code === "PageUp") {
      buildLevel=Math.min(5,buildLevel+1);hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);event.preventDefault();
    } else if (buildMode && event.code === "PageDown") {
      buildLevel=Math.max(0,buildLevel-1);hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel);event.preventDefault();
    }
  });

  renderer.domElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !isPlaying || !buildMode || !playerController ||
        !multiplayer?.connected || matchState?.phase !== "active" || localLifeState !== "landed" ||
        !buildPlacement?.valid) return;
    event.preventDefault();
    multiplayer.placeBuild(selectedBuildType,buildPlacement.x,buildPlacement.z,buildPlacement.yaw,buildLevel);
  });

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

  const describeMatch = (state: MatchSnapshot): void => {
    let title: string = state.phase;
    let detail = state.eventMessage;

    if (state.phase === "lobby") {
      title = "LOBBY";
      detail = state.readyCount + "/" + state.playerCount + " READY · ENTER TO READY UP";
    } else if (state.phase === "countdown") {
      title = "LAUNCHING";
      detail = "TRANSPORT DEPARTS IN " +
        Math.max(0, Math.ceil((state.countdownEndsAt - Date.now()) / 1000)) + "S";
    } else if (state.phase === "drop") {
      title = "TRANSPORT";
      detail = "PRESS SPACE TO DROP · " +
        Math.max(0, Math.ceil((state.dropEndsAt - Date.now()) / 1000)) + "S";
    } else if (state.phase === "active") {
      title = "SURVIVE";
      detail = state.aliveCount + " ALIVE · SAFE ZONE " +
        Math.round(state.safeZoneRadius) + "M";
    } else if (state.phase === "finished") {
      title = "MATCH COMPLETE";
      detail = state.winnerName ? "WINNER · " + state.winnerName : "NO WINNER";
    }

    hud.setMatchStatus(title, detail, state.eventMessage);
  };

  const resolveBuildPlacement = (position: THREE.Vector3) => {
    buildRayOrigin.set(position.x,position.y+1.25,position.z);
    camera.getWorldDirection(buildRayDirection);
    buildRaycaster.set(buildRayOrigin,buildRayDirection);
    const hit=buildTerrain?buildRaycaster.intersectObject(buildTerrain,false)[0]:undefined;
    const rawX=hit&&hit.distance<=14?hit.point.x:position.x+Math.sin(followCamera.getYaw())*4.5;
    const rawZ=hit&&hit.distance<=14?hit.point.z:position.z+Math.cos(followCamera.getYaw())*4.5;
    const x=Math.round(rawX/3)*3,z=Math.round(rawZ/3)*3;
    const snappedYaw=Math.round(buildYaw/(Math.PI/2))*(Math.PI/2);
    const baseOffset=selectedBuildType==="wall"?1.5:selectedBuildType==="ramp"?1.5:0.12;
    const y=terrainHeight(x,z)+baseOffset+buildLevel*3;
    const pieces=matchState?.buildPieces??[];
    const sameCell=pieces.filter(piece=>Math.abs(piece.x-x)<0.5&&Math.abs(piece.z-z)<0.5);
    const cost=selectedBuildType==="wall"?{wood:10,stone:0}:
      selectedBuildType==="floor"?{wood:6,stone:2}:{wood:8,stone:2};
    let reason="";
    if(materialInventory.wood<cost.wood||materialInventory.stone<cost.stone)reason="NOT ENOUGH MATERIALS";
    else if(Math.hypot(position.x-x,position.z-z)>8.5)reason="TOO FAR · AIM CLOSER";
    else if(Math.hypot(x,z)>70)reason="OUTSIDE BUILD AREA";
    else if(pieces.length>=120)reason="BUILD LIMIT REACHED";
    else if(pieces.filter(piece=>piece.ownerSessionId===multiplayer?.sessionId).length>=24)reason="YOUR BUILD LIMIT REACHED";
    else if(sameCell.some(piece=>piece.level===buildLevel&&
      (piece.type===selectedBuildType||piece.type==="ramp"||selectedBuildType==="ramp")))reason="SPACE OCCUPIED";
    else if(buildLevel>0){
      const supported=selectedBuildType==="wall"
        ?sameCell.some(piece=>piece.type==="floor"&&piece.level===buildLevel)
        :sameCell.some(piece=>(piece.type==="wall"||piece.type==="ramp")&&piece.level===buildLevel-1);
      if(!supported)reason="NEEDS A SUPPORT PIECE";
    }
    return{x,y,z,yaw:snappedYaw,valid:reason.length===0,reason};
  };

  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), GAME_CONFIG.rendering.maxDeltaSeconds);
    elapsedSeconds += delta;

    if (isPlaying && playerController) {
      const isOnTransport = matchState?.phase === "drop" && localLifeState === "plane";
      const isFalling = localLifeState === "falling";
      const isMatchFinished = matchState?.phase === "finished" || localLifeState === "eliminated";

      if (isOnTransport) {
        if (input.consumeJumpRequest()) multiplayer?.requestDrop();
      } else if (isFalling && !isMatchFinished) {
        if (input.consumeJumpRequest()) {
          glidingActive = !glidingActive;
          playerController.setGliding(glidingActive);
        }
        playerController.update(delta,input,followCamera.getYaw());
        hud.setMatchStatus("DESCENT",glidingActive?"PARAGLIDER OPEN · SPACE TO FOLD":"FREEFALL · SPACE TO GLIDE");
      } else if (!isMatchFinished) {
        glidingActive=false;
        playerController.setGliding(false);
        playerController.update(delta,input,followCamera.getYaw());
      } else {
        input.consumeJumpRequest();
        glidingActive=false;
        playerController.setGliding(false);
      }

      const position = playerController.getPosition(playerPosition);
      if (matchState?.phase === "active" && localLifeState === "landed") {
        if (input.consumeInteractRequest()) {
          const resource=resourceView.nearest(position);
          const nearestLoot=lootView.nearest(position);
          if (resource) multiplayer?.harvestResource(resource.id);
          else if (nearestLoot) multiplayer?.collectItem(nearestLoot.id);
        }
        if (input.consumeUseItemRequest()) multiplayer?.useItem();
        const resource=resourceView.nearest(position);
        const nearestLoot=lootView.nearest(position);
        hud.setLootPrompt(resource?"E  ·  HARVEST "+resource.type.toUpperCase():
          nearestLoot?"E  ·  COLLECT "+nearestLoot.name:"");
      } else {
        input.consumeInteractRequest();input.consumeUseItemRequest();hud.setLootPrompt("");
      }
      if(localLifeState!=="landed")buildMode=false;
      gliderView.update(position,followCamera.getYaw(),isFalling&&playerController.getGliding());

      followCamera.update(
        playerController.getCameraTarget(cameraTarget),
        cameraObstacles,
        delta
      );

      if(buildMode&&localLifeState==="landed"&&matchState?.phase==="active"){
        buildPlacement=resolveBuildPlacement(position);
        buildView.setPreview(selectedBuildType,buildPlacement.x,buildPlacement.y,buildPlacement.z,
          buildPlacement.yaw,buildPlacement.valid,true);
        hud.setBuildStatus(true,selectedBuildType,buildYaw,buildLevel,buildPlacement.reason);
      }else{
        buildPlacement=null;
        buildView.clearPreview();
        hud.setBuildStatus(false,selectedBuildType,buildYaw,buildLevel);
      }

      if (
        multiplayer?.connected &&
        !isOnTransport &&
        !isMatchFinished
      ) {
        networkSendAccumulator += delta;
        if (networkSendAccumulator >= 0.05) {
          multiplayer.sendTransform({
            x: position.x,
            y: position.y,
            z: position.z,
            yaw: followCamera.getYaw(),
            grounded: playerController.isGrounded(),
            gliding: playerController.getGliding()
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

    transportView.update(matchState);
    lootView.update(delta, elapsedSeconds);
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
        hud.setMatchStatus("EXPLORATION", "SERVER URL NOT CONFIGURED · SOLO MODE");
        return;
      }

      const network = new MultiplayerClient(multiplayerServerUrl);
      multiplayer = network;

      network.onStatus = (status) => hud.setMultiplayerStatus(status);
      network.onWelcome = (welcome) => {
        localLifeState = welcome.player.lifeState;
        controller.setServerPosition(
          welcome.player.x,
          welcome.player.y,
          welcome.player.z,
          welcome.player.yaw
        );
        remotePlayers.applySnapshot(welcome.players, welcome.sessionId);
        hud.setInventory(
          welcome.inventory.items,
          welcome.inventory.health,
          welcome.inventory.shield
        );
        materialInventory={...welcome.inventory.materials};
        hud.setMaterials(materialInventory.wood,materialInventory.stone,materialInventory.metal);
        if (wantsToStartMatch && network.connected) network.readyUp();
      };
      network.onPlayersSnapshot = (players) => {
        remotePlayers.applySnapshot(players, network.sessionId);
        const self = players.find((player) => player.sessionId === network.sessionId);
        if (!self) return;
        localLifeState = self.lifeState;
        if (matchState?.phase === "drop" && self.lifeState === "plane") {
          controller.setServerPosition(self.x, self.y, self.z, self.yaw);
        }
      };
      network.onMatchState = (state) => {
        matchState = state;
        describeMatch(state);
        lootView.setItems(state.loot);
        resourceView.setNodes(state.resources);
        buildView.setPieces(state.buildPieces);
        controller.setBuildPieces(state.buildPieces);
      };
      network.onResourcesUpdated = (nodes) => resourceView.setNodes(nodes);
      network.onBuildPiecesUpdated = (pieces) => {
        buildView.setPieces(pieces);
        controller.setBuildPieces(pieces);
      };
      network.onPlayerDropped = (player) => {
        localLifeState = player.lifeState;
        glidingActive=false;
        controller.setServerPosition(player.x,player.y,player.z,player.yaw);
        controller.setGliding(false);
        input.clear();
      };
      network.onPlayerLanded = (player) => {
        localLifeState=player.lifeState;
        glidingActive=false;
        controller.setGliding(false);
        controller.setRespawnPoint();
        hud.setMatchStatus("LANDED","EXPLORE, HARVEST AND BUILD");
      };
      network.onInventoryUpdated = (inventory) => {
        hud.setInventory(inventory.items,inventory.health,inventory.shield);
        materialInventory={...inventory.materials};
        hud.setMaterials(materialInventory.wood,materialInventory.stone,materialInventory.metal);
      };
      network.onBuildRejected = (reason) => {
        const labels:Record<string,string>={
          "not-enough-materials":"NOT ENOUGH MATERIALS","needs-support":"NEEDS A SUPPORT PIECE",
          "occupied":"SPACE OCCUPIED","too-far":"TOO FAR","outside-build-area":"OUTSIDE BUILD AREA",
          "build-limit":"BUILD LIMIT REACHED","player-build-limit":"YOUR BUILD LIMIT REACHED"
        };
        hud.setBuildStatus(buildMode,selectedBuildType,buildYaw,buildLevel,labels[reason]??"BUILD REJECTED");
      };
      network.onLootUpdated = (items) => lootView.setItems(items);
      network.onMatchEvent = (message) => {
        hud.setMatchStatus(matchState?.phase ?? "EVENT", message, message);
      };
      network.onPlayerEliminated = (reason) => {
        localLifeState = "eliminated";
        hud.setLootPrompt("");
        hud.setMatchStatus("ELIMINATED", reason === "storm" ? "THE NEXUS STORM CAUGHT YOU" : "YOU ARE OUT");
      };
      network.onCorrection = (acceptedPlayer, reason) => {
        controller.setServerPosition(
          acceptedPlayer.x,
          acceptedPlayer.y,
          acceptedPlayer.z,
          acceptedPlayer.yaw
        );
        console.warn("[nexus network] server corrected movement: " + reason);
      };
      network.onLatency = (milliseconds) => {
        console.debug("[nexus network] round-trip: " + Math.round(milliseconds) + " ms");
      };

      void network.connect("Explorer")
        .then(() => {
          if (wantsToStartMatch) network.readyUp();
        })
        .catch((error: unknown) => {
          console.warn("[nexus network] multiplayer is unavailable:", error);
          hud.setMultiplayerStatus("OFFLINE · SOLO MODE");
          hud.setMatchStatus("EXPLORATION", "MULTIPLAYER SERVER UNAVAILABLE");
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
    transportView.dispose();
    lootView.dispose();
    gliderView.dispose();
    resourceView.dispose();
    buildView.dispose();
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
