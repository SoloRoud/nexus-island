# Roadmap

## Phase 0 — Foundation
- [x] Monorepo and workspace layout.
- [x] TypeScript and Vite configuration.
- [x] Three.js browser scene.
- [x] Rapier initialization and physics self-test.
- [x] Island preview and provisional character.
- [x] Initial UI, quality profiles and FPS telemetry.
- [x] Colyseus server shell, health endpoint and GitHub Pages workflow.
- [x] Initial scene published and inspected by the project owner.

## Phase 1 — Playable exploration prototype
- [x] Third-person capsule character controller using Rapier.
- [x] WASD movement relative to camera, jumping, sprinting and gravity.
- [x] Ground detection, slope handling, autostep and fall recovery.
- [x] Terrain triangle-mesh collision and static obstacle colliders.
- [x] Follow camera with mouse look, zoom and obstacle avoidance.
- [x] Configurable keyboard bindings and mouse sensitivity.
- [x] HUD with grounded state, coordinates, speed and engine diagnostics.
- [x] Separate mouse-look from A/D strafe logic and add regression tests.
- [ ] Hands-on browser verification of controls and camera behavior on target devices.
- [ ] Further performance profiling and collision tuning.

## Phase 2 — Multiplayer foundation
- [x] Colyseus `nexus_players` room with a 16-player limit.
- [x] Client SDK connection and room join/sync messages.
- [x] Server-assigned spawn positions and sanitized display names.
- [x] Validate transforms, world bounds and maximum movement distance.
- [x] Broadcast accepted player snapshots at 20 Hz.
- [x] Render remote avatars with interpolation.
- [x] Handle server movement corrections and disconnect state.
- [x] Add latency ping/pong measurement.
- [x] Add local environment example and Render deployment Blueprint.
- [x] Automated CI room test: join, welcome/spawn, accepted transform snapshot and ping/pong.
- [ ] Deploy the Node server to a public host and set `VITE_GAME_SERVER_URL` in GitHub Actions variables.
- [ ] Browser-test with two separate clients and verify latency, disconnect and reconnection behavior.
- [ ] Add persistent reconnection tokens and server-side session recovery.

## Deployment status
- [x] GitHub Pages workflow builds and publishes the browser client.
- [x] Render Blueprint is committed for the separate Colyseus server.
- [ ] Create the Render service in the connected Render account and obtain its public URL.
- [ ] Set the GitHub Actions variable `VITE_GAME_SERVER_URL` to that public server URL and redeploy Pages.

## Phase 3 — Battle Royale session loop
- [x] Lobby state, server-side ready state and guarded match countdown (minimum 2 players).
- [x] Transport route and independent player drop requests.
- [x] Falling/landing life-state transitions and landing checkpoint.
- [x] Server-timed safe-zone radius and storm damage against health/shield.
- [x] Server-validated loot collection, limited inventory and consumable use.
- [x] Winner/result state for multi-player matches.
- [x] Three-dimensional aircraft, safe-zone ring, loot pickups and match HUD.
- [x] Automated regression tests for safe-zone math and aircraft route interpolation.
- [ ] Browser acceptance with two or more live clients: ready, drop, land, collect, use item, storm damage and winner.
- [ ] Tune match timing and safe-zone pacing from hands-on playtests.

**Phase 3 scope note:** room capacity remains 16. Player movement is still client-simulated and server-validated, not fully server-simulated with Rapier. Bots and 100-player load testing belong to later phases.

## Phase 4 — World interaction and building
- [x] Harvestable wood, stone and metal nodes with server distance/cooldown checks.
- [x] Material inventory with server-owned resource balances.
- [x] Modular wall, floor and ramp construction.
- [x] Server-validated grid snapping, range, overlap, material costs and structure limits.
- [x] Resource and structure snapshots replicated to connected clients.
- [x] Local Rapier collision boxes for constructed pieces.
- [ ] Structure damage, repair, upgrades and removal.
- [ ] Save world changes across matches and persistent sessions.
- [ ] Sector streaming, regions and additional points of interest.
- [ ] Browser acceptance with multiple clients harvesting and building together.

## Phase 5 — AI
- [ ] Bot perception, navigation, goals and memory.
- [ ] Exploration, resource collection and building.
- [ ] Measurable difficulty profiles.

## Phase 6 — Progression
- [ ] Profiles, statistics and accounts.
- [ ] Cosmetic collections and rewards.

## Phase 7 — Expansion
- [ ] Increase player counts only after load tests.
- [ ] Additional maps, modes, events and seasonal content.
- [ ] Advanced profiling and optimization.

A checked item means code exists and has passed the stated automated checks; it does not replace real-browser or production verification.


## Flight update
- [x] Raise the transport route above the island and replace the capsule-like visual with a winged aircraft model.
- [x] Add a steerable paraglider toggle during freefall.
- [x] Replicate the gliding flag so remote players render a canopy.
- [ ] Playtest jump timing, glide handling and landing on the live server.
