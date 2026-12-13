# Architecture

## Principles
- Browser client and authoritative server are separate deployable applications.
- Rendering, camera, physics, world presentation, input and UI live in separate modules.
- Shared contracts, constants and runtime configuration live in workspace packages.
- The server will validate all important gameplay actions once multiplayer is introduced.
- GitHub Pages publishes static client files only; it does not host Node.js or WebSockets.

## Client: apps/web

### Engine and rendering
- Vite serves the development client and builds the static site.
- Three.js WebGLRenderer renders the island.
- OrbitControls is used only for the initial scene preview.
- Graphics profiles adjust pixel ratio and shadow quality.
- FPS telemetry is calculated from the render loop.

### Player and input
- `player/InputManager.ts` owns the current key map, pressed-key state and one-shot jump requests.
- Key bindings can be reassigned in the HUD settings and are saved in browser local storage.
- `player/PlayerController.ts` owns the Rapier world, kinematic capsule, fixed-step movement, gravity, jump, ground state, recovery and visual synchronization.
- The character model is a separate Three.js group. It receives the simulated position and a simple limb swing; it is not itself the physics body.

### World and physics
- `world/createIsland.ts` creates the visual island and exports collision data for the terrain and static obstacles.
- The terrain collision is a Rapier triangle mesh.
- Buildings use cuboid colliders; trunks and the central Nexus structure use cylinder colliders.
- The character controller uses Rapier move-and-slide, autostep, slope limits and snap-to-ground.
- Physics updates use a fixed 1/60-second step. Gravity is supplied by the game controller because the character is kinematic.

### Camera and UI
- `camera/ThirdPersonCamera.ts` follows the player, reads yaw/pitch from pointer-locked mouse movement and raycasts against world meshes to keep the camera out of obstacles.
- `ui/createHud.ts` owns the start/pause presentation, grounded indicator, position/speed display, graphics settings, key rebinding and sensitivity control.
- The pointer is captured only after the user activates the Enter button. Escape releases it and returns to the pause/menu UI.

## Server: apps/server
- Colyseus provides the future room and matchmaking boundary.
- The initial `nexus_foundation` room responds to a simple ping message.
- `GET /health` reports process health.
- No player state, match simulation or public production endpoint exists yet.

## Shared packages
- `game-core`: stable game identifiers and phase types.
- `game-types`: shared diagnostics and physics contracts.
- `game-config`: runtime and quality settings.

## Deployment
The Pages workflow builds only `apps/web`. The server is built and health-checked by CI and must be deployed to an independent Node.js-capable host. No private credentials or production server URLs are placed in the browser bundle.
