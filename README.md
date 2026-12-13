# NEXUS ISLAND

NEXUS ISLAND is an original third-person 3D browser-game project. It is being developed in small, verifiable phases, starting with a real rendering, physics and movement foundation.

## Phase 1 — playable prototype (0.2.0)

The browser version now includes:

- A Three.js scene rendered with WebGL.
- An island with ocean, contoured terrain, trees, a small settlement and the Nexus landmark.
- An original provisional character with simple walking animation.
- A Rapier kinematic character controller with a capsule collider.
- WASD movement relative to camera direction, jumping, sprinting, gravity and ground detection.
- Static physics colliders for the terrain, buildings, tree trunks and Nexus structure.
- A third-person follow camera with mouse look, scroll zoom and raycast-based obstacle avoidance.
- Rebinding for movement, jump and sprint keys, saved in the browser.
- Adjustable mouse sensitivity, graphics profiles, FPS telemetry and a live player HUD.
- A separate Colyseus server foundation with a health endpoint and a small ping/pong room.
- GitHub Actions workflows for build verification and GitHub Pages deployment.

**This is a playable exploration prototype, not a complete Battle Royale yet.** Multiplayer matches, bots, inventory, items, building, combat, the aircraft drop sequence and safe-zone mechanics remain future milestones.

## Controls

1. Select **ENTER THE ISLAND** to begin. The game captures the mouse so it can control the third-person camera.
2. **W / A / S / D** move relative to the camera.
3. **Space** jumps and **Shift** sprints.
4. Move the mouse to look around. Use the scroll wheel to change camera distance.
5. Press **Escape** to release the mouse and pause. Open **Settings** to adjust sensitivity or rebind keys.

The controls can be reassigned in Settings. Key bindings are saved in the current browser using local storage.

## Repository layout

```text
apps/
  web/                 Three.js + Vite browser client
  server/              Colyseus server foundation
packages/
  game-core/           Shared game identifiers and phase types
  game-types/          Shared TypeScript contracts
  game-config/         Runtime and quality configuration
.github/workflows/     CI and GitHub Pages deployment
```

## Technology

| Component | Version |
|---|---:|
| Three.js | 0.187.0 |
| Rapier 3D compat | 0.21.0 |
| Vite | 8.4.2 |
| TypeScript | 7.0.2 |
| Colyseus | 0.18.12 |
| Node.js in CI | 24 |

Versions were checked against the current npm package listings on 13 December 2026.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Vite prints the local development URL. Build both applications with:

```bash
npm run build
```

Run the backend after building:

```bash
npm run start:server
```

The backend health endpoint is `http://localhost:2567/health`. The initial `nexus_foundation` room only responds to a simple ping/pong message; it is not matchmaking or a game session.

## GitHub Pages

The Pages workflow builds the browser client and deploys `apps/web/dist` from the `main` branch. In repository settings, choose **Settings → Pages → Build and deployment → Source: GitHub Actions** if Pages has not been configured before.

The frontend base path is configured for:

`https://soloroud.github.io/nexus-island/`

The backend is **not** hosted by GitHub Pages. It needs a separate Node.js-capable service before browser multiplayer can be connected. No production server URL or private credentials are configured.

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [ROADMAP.md](./ROADMAP.md)
- [DEVELOPMENT.md](./DEVELOPMENT.md)
- [CHANGELOG.md](./CHANGELOG.md)
