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
