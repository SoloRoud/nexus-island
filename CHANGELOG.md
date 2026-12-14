# Changelog

## 0.3.0 — 2026-12-13 · Multiplayer foundation
### Added
- Camera-relative movement helper with A/D strafe separated from mouse camera look.
- Automated regression tests for left/right movement across camera yaw angles.
- Colyseus browser SDK integration and `nexus_players` room.
- Server-assigned player spawns, display-name sanitization and 16-player room capacity.
- Server validation for transform values, world bounds and maximum travel distance.
- 20 Hz accepted player snapshots and interpolated remote character avatars.
- Server movement corrections and ping/pong latency measurement.
- Optional server URL configuration, local environment example and Render Blueprint.

### Verified by GitHub Actions
- Six movement direction regression tests pass, including A/D strafe after camera rotation.
- Client TypeScript and Vite production build pass.
- Server TypeScript build and HTTP `/health` smoke test pass.
- Real Colyseus room smoke test passes: join, welcome/spawn, accepted position snapshot and ping/pong.
- GitHub Pages build, artifact upload and deployment pass.

### Not yet complete
- Public server deployment and Pages variable configuration.
- Two-client browser test and real latency measurement.
- Full server-side Rapier collision simulation and persistent reconnection.
- Battle Royale lobby, match lifecycle, AI and world gameplay systems.

## 0.2.0 — 2026-12-13 · Playable exploration prototype
### Added
- Rapier kinematic player controller and capsule collider.
- Static collision shapes for the island terrain and important obstacles.
- WASD-relative movement, jump, sprint, gravity and ground detection.
- Third-person follow camera with pointer-lock mouse look and camera collision raycasts.
- Simple character limb animation while moving.
- Key rebinding, persistent browser controls and mouse sensitivity setting.
- Gameplay HUD with grounded state, position, speed and settings.

## 0.1.0 — 2026-12-13 · Foundation
### Added
- Initial npm workspace monorepo.
- Three.js 3D island scene and original provisional character.
- Orbit preview camera, quality presets and FPS telemetry.
- Rapier initialization and dynamic-body ground-contact self-test.
- Colyseus server foundation with a ping/pong room and HTTP health endpoint.
- GitHub Actions build verification and GitHub Pages deployment.
- Architecture, development and roadmap documentation.


## 0.4.0 — 2026-12-14 · Battle Royale session loop
### Added
- Server-owned match lifecycle, ready-up, minimum-player guard and launch countdown.
- Timed transport route and independent player drop requests.
- Falling and landing state transitions.
- Server-timed safe-zone shrink and storm damage, with health and shield.
- Server-validated collectible medkits and shield cells with limited inventory and consumable use.
- Multi-player winner and match-complete event.
- Three-dimensional transport, safe-zone boundary, loot pickups and Battle Royale HUD.
- Regression tests for aircraft route interpolation and safe-zone radius.

### Known scope boundaries
- 16-player room capacity; no 100-player load test.
- Player Rapier movement is client-simulated and server-validated, not server-simulated.
- No bots, matchmaking queue, persistent accounts, weapons or building in this phase.
- Two-client browser acceptance remains required.


## 0.5.0 — 2026-12-14 · Flight handling and world building
### Added
- Higher transport route and redesigned aircraft silhouette with fuselage, wings, tail and engines.
- Deployable/foldable paraglider during freefall, reduced descent speed and stronger horizontal steering.
- Glider state replication and remote-player canopy visuals.
- Harvestable wood, stone and metal nodes with server-side distance and cooldown checks.
- Material balances and HUD counters.
- Server-validated wall, floor and ramp placement with snapped grid, rotation, resource costs and piece limits.
- Resource/build views and local Rapier collision boxes.
- Regression tests for build grid, rotation and placement range.

### Remaining verification
- Real browser test of freefall, glider feel and landing.
- Multi-client resource harvesting and structure replication test.
- Structure persistence, damage and upgrades remain future work.
