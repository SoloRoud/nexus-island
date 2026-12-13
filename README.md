# NEXUS ISLAND

NEXUS ISLAND is an original third-person 3D browser-game project. It is being developed in small, verifiable phases, starting with a real rendering and physics foundation.

## Phase 0 preview

The repository currently includes:

- A Three.js scene rendered with WebGL.
- A stylized island preview with ocean, terrain, trees, a small settlement and the Nexus landmark.
- An original provisional character model.
- An orbit camera with drag rotation, wheel zoom and reset.
- Low, medium and high graphics profiles.
- FPS telemetry and an engine diagnostics panel.
- Rapier initialization and a falling-body ground-contact self-test.
- A separate Colyseus server with a health endpoint and a small ping/pong foundation room.
- GitHub Actions workflows for build verification and GitHub Pages deployment.

**This is a Phase 0 foundation, not a playable Battle Royale yet.** Character movement, combat, inventory, bots, matchmaking and real multiplayer gameplay remain future milestones.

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

## Preview controls

- Drag with the primary mouse button: orbit the preview camera.
- Mouse wheel: zoom.
- **Reset View**: restore the initial camera angle.
- Graphics selector: change the rendering profile.
- Engine Diagnostics: show or hide engine status information.

These are preview controls only; WASD movement and gameplay controls are planned for Phase 1.

## Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [ROADMAP.md](./ROADMAP.md)
- [DEVELOPMENT.md](./DEVELOPMENT.md)
- [CHANGELOG.md](./CHANGELOG.md)
