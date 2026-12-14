# NEXUS ISLAND

NEXUS ISLAND is an original third-person 3D browser-game project, developed in small phases with a separate browser client and Node.js multiplayer server.

## Current build — 0.5.0

### Phase 1: playable exploration
- Three.js island scene with ocean, contoured terrain, trees, a settlement and the Nexus landmark.
- Original provisional character with simple walking animation.
- Rapier capsule controller, terrain and obstacle colliders.
- WASD movement relative to camera, jump, sprint, gravity and ground detection.
- Third-person camera with mouse look, scroll zoom and obstacle avoidance.
- Rebindable keys, saved browser settings, mouse sensitivity, graphics profiles and FPS HUD.
- Explicit input separation: **mouse = camera look; A/D = lateral strafe; W/S = forward/backward**.

### Phase 2: multiplayer foundation
- Colyseus room `nexus_players`, with a maximum of 16 connections.
- Browser connection through the official `@colyseus/sdk`.
- Server-assigned spawn positions and player names.
- Server validation of finite coordinates, world bounds and maximum travel distance.
- Accepted player snapshots broadcast at 20 updates per second.
- Other players rendered as remote avatars with position and rotation interpolation.
- Ping/pong latency measurement and position correction when the server rejects an update.
- Optional connection: the exploration prototype still starts in solo mode when no server URL is configured.

**This is a multiplayer movement prototype, not a complete Battle Royale.** Lobbies, match lifecycle, bots, inventory, construction, items, combat and safe-zone systems are later milestones.

### Phase 3: Battle Royale session loop
- Server-driven lobby ready state and countdown; at least two explorers are required to launch.
- Transport aircraft follows a timed route over the island; each player can drop independently with Space.
- Rapier gravity and character collisions handle local falling and landing; server tracks the life-state transition.
- Server-managed safe-zone radius, delayed shrink, storm damage, health and shield.
- Server-validated collectible medkits and shield cells with a five-slot inventory; E collects and Q uses an item.
- Match completion and winner announcement when one explorer remains in a multi-player match.
- Original aircraft, safe-zone ring, loot pickups and Battle Royale HUD.

**Current scope:** room capacity remains 16. The server validates transforms and owns ready/match, loot, inventory and storm outcomes, but full server-side Rapier simulation, bots and 100-player load capacity are not implemented.

## Controls

1. Click **ENTER THE ISLAND** to capture the mouse and ready up.
2. **W / S** move forward/backward relative to the camera.
3. **A / D** strafe left/right. They do not rotate the camera.
4. Mouse movement rotates the camera. The wheel changes follow-camera distance.
5. **Space** jumps, **Shift** sprints, and **Escape** releases the pointer and pauses.
6. During the transport, press **Space** to drop. During freefall, press **Space** to deploy or fold the paraglider. After landing, press **E** near supplies or resource nodes; **Q** uses a consumable. Press **B** for build mode, **1/2/3** to choose wall/floor/ramp, **R** to rotate, and click to place.

Key bindings are stored in browser local storage.

## Repository layout

```text
apps/
  web/                 Three.js + Vite browser client
  server/              Colyseus Node.js server
packages/
  game-core/           Shared game identifiers and movement helper
  game-types/          Shared TypeScript contracts
  game-config/         Runtime and quality configuration
tests/                 Movement direction regression tests
.github/workflows/     CI and GitHub Pages deployment
render.yaml            Node server deployment blueprint
```

## Technology

| Component | Version |
|---|---:|
| Three.js | 0.187.0 |
| Rapier 3D compat | 0.21.0 |
| Vite | 8.4.2 |
| TypeScript | 7.0.2 |
| Colyseus server | 0.18.12 |
| Colyseus browser SDK | 0.18.10 |
| Node.js in CI | 24 |

The browser SDK and server follow the Colyseus 0.18 API. Colyseus rooms handle joining, messaging and synchronized player presence; accepted state is always produced by server room code.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

1. Copy `.env.example` to `.env` for local browser development.
2. Install dependencies:

```bash
npm install
```

3. Start the server in one terminal:

```bash
npm run build:server
npm run start:server
```

4. Start the browser client in another terminal:

```bash
npm run dev
```

The local multiplayer URL in `.env.example` is `http://localhost:2567`. When the server is unavailable, the browser falls back to solo exploration.

Run the movement and Battle Royale logic regression tests:

```bash
npm run test:movement
npm run test:match
```

Build both apps:

```bash
npm run build
```

## Deploy the multiplayer server

GitHub Pages hosts only the static browser client. The Colyseus server needs a separate Node.js host.

A `render.yaml` Blueprint is included for a Node web service:

1. Create a new Blueprint from this repository and use the `render.yaml` configuration.
2. Wait for the service to build and start. Its health endpoint is `/health`.
3. Copy the server's public base URL, for example `https://your-service.example`.
4. In GitHub, open **Settings → Secrets and variables → Actions → Variables**.
5. Create a repository variable named `VITE_GAME_SERVER_URL` containing the server base URL, with no trailing slash.
6. Run the **Deploy NEXUS ISLAND to GitHub Pages** workflow again.

The Pages workflow passes this variable into Vite at build time. Do not put credentials or private tokens in this public client variable. The server's `CORS_ORIGIN` environment variable is set to the GitHub Pages origin in the Blueprint and can be changed for another frontend domain.

## GitHub Pages

The browser site is built from `apps/web/dist` and published from the `main` branch using GitHub Actions:

`https://soloroud.github.io/nexus-island/`

The repository's Pages source must be **GitHub Actions**.

## Server health

The server health endpoint returns JSON at `http://localhost:2567/health` when running locally. CI compiles the browser and server, runs six movement-direction regression tests, then starts the server and tests a real Colyseus room join, welcome/spawn, accepted transform snapshot and ping/pong.

CI does not replace hands-on browser testing or deployment verification. Check keyboard behavior, pointer lock, collision, slopes, network latency and disconnect recovery on the intended browsers and devices.

## Further documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [ROADMAP.md](./ROADMAP.md)
- [DEVELOPMENT.md](./DEVELOPMENT.md)
- [CHANGELOG.md](./CHANGELOG.md)


### Phase 4: world interaction and building
- Harvestable wood, stone and metal nodes distributed around the island.
- Server-checked harvesting distance, node cooldowns and material rewards.
- Material inventory with wood, stone and metal counts.
- Build mode with wall, floor and ramp pieces; rotate with R, select with 1/2/3 and click to place.
- Server-side grid snapping, placement range, overlap checks, per-player/room limits and material costs.
- New structures and resource-node cooldowns replicated to all clients.
- Local Rapier collision boxes for placed build pieces.

### Improved transport descent
- Transport now follows its route at a higher altitude and uses a full winged aircraft model.
- Space drops the player from the aircraft; during freefall, Space toggles a steerable paraglider.
- Gliding reduces terminal descent speed and increases horizontal steering; remote players see the deployed canopy.

**Current scope:** the room remains capped at 16 players. Movement is client-simulated and server-validated. The building system is a foundation, not a complete competitive-grade edit/damage/upgrade system.
