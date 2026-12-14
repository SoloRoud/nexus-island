# Architecture

## Principles
- Browser client and authoritative server are separate deployable applications.
- Rendering, camera, physics, world presentation, input and networking are separate modules.
- Shared contracts and movement math live in workspace packages.
- The server validates replicated player transforms and controls which snapshots are accepted.
- GitHub Pages publishes static client files only; it does not host Node.js or WebSockets.

## Client: apps/web

### Engine and world
- Vite builds the static browser client.
- Three.js WebGLRenderer renders the island and player models.
- Rapier owns local player collision and movement prediction.
- `world/createIsland.ts` exports terrain and static obstacle collision data.

### Input and movement
- `player/InputManager.ts` owns the key map and pressed-key state.
- `game-core/movement.js` converts strafe/forward axes into camera-relative world movement.
- A/D controls only the strafe axis. Mouse movement only changes third-person camera yaw/pitch.
- `player/PlayerController.ts` owns the local Rapier kinematic capsule, fixed-step movement, gravity, jump and recovery.

### Camera and UI
- `camera/ThirdPersonCamera.ts` follows the player and raycasts against world meshes to prevent camera clipping.
- `ui/createHud.ts` owns the start/pause presentation, grounded indicator, coordinates, speed, settings and network status.

### Networking
- `network/MultiplayerClient.ts` connects through `@colyseus/sdk`, joins `nexus_players`, requests the initial snapshot and sends player transforms at 20 Hz.
- `network/RemotePlayerView.ts` creates remote character models and interpolates their position and rotation.
- `VITE_GAME_SERVER_URL` is a public server base URL injected during the Vite build. When absent, the game remains in solo mode.
- The client sends positions from its local movement simulation. Server code validates each update before accepting and broadcasting it. This is a validated replication prototype, not yet a full server-run Rapier simulation.

## Server: apps/server

### HTTP and transport
- Colyseus 0.18 runs over `@colyseus/ws-transport`.
- The HTTP health route is `GET /health`.
- The Express-compatible server callback supplies CORS headers. `CORS_ORIGIN` controls the allowed frontend origin.

### Rooms
- `nexus_foundation` remains a minimal ping/pong connectivity room.
- `nexus_players` has a 16-player limit and assigns a spawn point on join.
- The room sanitizes display names and validates incoming transforms for finite values, allowed world bounds and maximum travel distance.
- Accepted player snapshots are broadcast every 50 ms (20 Hz).
- Invalid or excessive transforms are rejected and the sender receives the last accepted position.

The room validates movement reports, but it does not yet run the full island's Rapier collision simulation on the server. That is a later networking milestone before competitive matches.

## Shared packages
- `game-core`: game identifiers and camera-relative movement helper.
- `game-types`: shared diagnostics and physics contracts.
- `game-config`: runtime and quality settings.

## Deployment
The Pages workflow builds only the browser client. The Colyseus server is deployed independently using the included `render.yaml` blueprint or another Node.js-capable host. `VITE_GAME_SERVER_URL` is a public frontend configuration value, not a secret.


## Battle Royale session loop (Phase 3)

### Server-owned match state
- `PlayerRoom` owns the lifecycle: `lobby → countdown → drop → active → finished`.
- At least two connected explorers must ready up before the countdown begins. The room locks against late joins during the match countdown.
- Each player tracks a life state (`lobby`, `plane`, `falling`, `landed`, `eliminated`), health, shield and a five-slot consumable inventory.
- The transport route and safe-zone timing are based on the server clock. Shared helper functions in `apps/server/src/rooms/matchLogic.ts` make route and radius calculations deterministic and testable.
- Drop requests, item collection and item use are server messages. The server checks item proximity, inventory capacity and life/match state before accepting them.
- Storm damage is applied on the server; match results are broadcast when a multi-player match has a single surviving explorer.

### Client presentation
- `gameplay/DropPlaneView.ts` renders the transport and safe-zone boundary.
- `gameplay/LootView.ts` renders pickups and supplies proximity prompts.
- `MultiplayerClient` validates incoming match, player, loot and inventory messages before exposing typed callbacks to the game.
- `ui/createHud.ts` displays match phase, ready count, health, shield, inventory and pickup prompts.

The room still uses client-simulated Rapier movement with server-side transform validation. This is not yet a full authoritative physics simulation. The tested session capacity remains 16; bots, matchmaking queues, persistent accounts and 100-player load tests are not part of Phase 3.


## Flight and world interaction (Phase 4)

### Transport / paraglider
- The transport route now runs at Y=54; the room accepts player positions up to Y=80 during descent.
- Space requests a drop while seated. After the server sends the falling life-state, Space toggles the paraglider.
- Local Rapier physics uses lower gravity and capped descent speed while gliding. Horizontal camera-relative steering is faster.
- The gliding flag is part of player snapshots; remote avatars show a canopy while the player is gliding.

### Resources and building
- `PlayerRoom` owns harvestable nodes, cooldowns, wood/stone/metal balances and the build-piece collection.
- `harvest-resource` is accepted only during an active match, for a landed player near an available node.
- `place-build` requests are snapped to a three-metre grid and quarter-turn rotations, checked for distance, overlap, material costs and per-player/room limits.
- The server publishes resource and build snapshots, also included in welcome/match state.
- `ResourceNodeView` and `BuildView` render the world. `PlayerController.setBuildPieces` recreates local Rapier collision boxes for replicated pieces.
- Build types: wall, floor, ramp. Ramp collision is currently a simplified box; its visual mesh is inclined. This will need finer collision and persistence refinement.

The room remains capped at 16 players. Player movement is client-simulated and server-validated; structures are not persisted after the room is destroyed.
