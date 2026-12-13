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
