# Architecture

## Principles
- Browser client and authoritative server are separate deployable applications.
- Rendering, camera, physics, world presentation and UI live in separate modules.
- Shared contracts, constants and runtime configuration live in workspace packages.
- The server will validate all important gameplay actions once multiplayer is introduced.
- GitHub Pages publishes static client files only; it does not host Node.js or WebSockets.

## Client: apps/web
- Vite serves the development client and builds the static site.
- Three.js WebGLRenderer renders the island preview.
- OrbitControls currently provides a preview camera; player-follow camera is Phase 1.
- Rapier is initialized independently of render objects and tested with a falling body.
- Graphics profiles adjust pixel ratio and shadow quality.
- The preview character is presentation only and has no gameplay controller or collider yet.

## Server: apps/server
- Colyseus provides the future room and matchmaking boundary.
- The initial `nexus_foundation` room responds to a simple ping message.
- `GET /health` reports process health.
- No player state, match simulation or public production endpoint exists yet.

## Shared packages
- `game-core`: stable game identifiers and phase types.
- `game-types`: shared diagnostics and physics contracts.
- `game-config`: runtime and quality settings.

## Physics boundary
Three.js meshes are presentation. Rapier rigid bodies and colliders belong to the simulation layer. The Phase 0 test creates a dynamic sphere above a fixed floor and verifies that it settles at a plausible height.

## Deployment
The Pages workflow builds only `apps/web`. The server is built by CI and must be deployed to an independent Node.js-capable host. No private credentials or production server URLs are placed in the browser bundle.
