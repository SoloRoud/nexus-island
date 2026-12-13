# Changelog

## 0.2.0 — 2026-12-13 · Playable prototype
### Added
- Rapier kinematic player controller and capsule collider.
- Static collision shapes for the island terrain and important obstacles.
- WASD-relative movement, jump, sprint, gravity and ground detection.
- Third-person follow camera with pointer-lock mouse look and camera collision raycasts.
- Simple character limb animation while moving.
- Key rebinding, persistent browser controls and mouse sensitivity setting.
- Gameplay HUD with grounded state, position, speed and settings.

### Verified
- GitHub Actions TypeScript check and web build.
- GitHub Actions server build and HTTP health smoke test.

### Still pending
- Hands-on browser testing of controls, slopes, camera and performance on several devices.
- Multiplayer, bots, inventory, items, construction and Battle Royale match systems.

## 0.1.0 — 2026-12-13 · Foundation
### Added
- Initial npm workspace monorepo.
- Three.js 3D island scene and original provisional character.
- Orbit preview camera, quality presets and FPS telemetry.
- Rapier initialization and dynamic-body ground-contact self-test.
- Colyseus server foundation with a ping/pong room and HTTP health endpoint.
- GitHub Actions build verification and GitHub Pages deployment.
- Architecture, development and roadmap documentation.
