# Roadmap

## Phase 0 — Foundation
- [x] Monorepo and workspace layout.
- [x] TypeScript and Vite configuration.
- [x] Three.js browser scene.
- [x] Rapier initialization and physics self-test.
- [x] Island preview and provisional character.
- [x] Initial UI, quality profiles and FPS telemetry.
- [x] Colyseus server shell, foundation room and health endpoint.
- [x] CI build and server health smoke test.
- [x] GitHub Pages deployment source configured and initial preview opened by the project owner.

## Phase 1 — Playable prototype
- [x] Third-person capsule character controller using Rapier.
- [x] WASD movement relative to camera, jumping, sprinting and gravity.
- [x] Ground detection, slope handling, autostep and fall recovery.
- [x] Terrain triangle-mesh collision and static obstacle colliders.
- [x] Follow camera with mouse look, zoom and obstacle avoidance.
- [x] Configurable keyboard bindings and mouse sensitivity.
- [x] HUD with grounded state, coordinates, speed and engine diagnostics.
- [ ] Hands-on browser verification of movement, jumping and camera behavior on target devices.
- [ ] Further performance profiling and collision tuning.

## Phase 2 — Multiplayer
- [ ] Hosted Colyseus connection and rooms.
- [ ] Server-owned player state and input validation.
- [ ] Synchronization, interpolation and reconnection.
- [ ] Network diagnostics and failure handling.

## Phase 3 — Battle Royale
- [ ] Lobby and match lifecycle.
- [ ] Drop sequence, landing and safe-zone simulation.
- [ ] Collectibles, inventory and match results.

## Phase 4 — Construction and world
- [ ] Modular building placement and server validation.
- [ ] Selective world changes and persistence.
- [ ] Sector streaming, regions and points of interest.

## Phase 5 — AI
- [ ] Bot perception, navigation, goals and memory.
- [ ] Exploration, resource collection and building.
- [ ] Measurable difficulty profiles.

## Phase 6 — Progression
- [ ] Profiles, statistics and accounts.
- [ ] Cosmetic collections and rewards.

## Phase 7 — Expansion
- [ ] More participants after load tests.
- [ ] Additional maps, modes, events and seasonal content.
- [ ] Advanced profiling and optimization.

A checked item indicates code exists; it does not replace browser, load or production verification.
