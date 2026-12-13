# Development guide

## Requirements
- Node.js 22.12+ (CI uses Node.js 24).
- npm.
- A browser with WebGL 2 and pointer-lock support.

## Install and run
```bash
npm install
npm run dev
```
Open the URL printed by Vite.

## Build
```bash
npm run build
```
This runs the web TypeScript check and Vite build, then compiles the Node.js server.

## Start the server
```bash
npm run start:server
```
The health endpoint is `http://localhost:2567/health`. The room type `nexus_foundation` is only a connectivity foundation, not a match.

## Phase 1 controls
- Click **Enter the Island** to capture the mouse and start exploring.
- **W / A / S / D** move relative to the camera.
- **Space** jumps.
- **Shift** sprints while held.
- Mouse movement controls the third-person view while pointer lock is active.
- Mouse wheel changes the follow-camera distance.
- **Escape** releases the pointer and pauses exploration.
- Open **Settings** from the menu to change graphics quality, mouse sensitivity or key bindings.

Key bindings are stored in browser local storage. The player movement is simulated through Rapier's kinematic character controller with a fixed 1/60-second update.

## GitHub Pages
Pushes to `main` trigger the Pages workflow. The site base path is `/nexus-island/`. The GitHub Pages source must be set to **GitHub Actions** in repository Settings → Pages.

The browser client can be hosted on Pages. The Colyseus server needs a separate Node.js host; Pages cannot run it.

## Diagnostics and verification
The browser HUD displays engine state, Rapier self-test result, FPS, grounded state, player coordinates and speed. CI performs a TypeScript check, builds the browser and server, starts the server and checks its `/health` endpoint.

CI does not replace hands-on browser testing. Check movement, collision, slopes, pointer-lock behavior, camera occlusion and performance on the intended browsers and hardware.

## Dependency updates
Direct runtime and build dependencies are pinned to exact versions in application manifests. Review upstream release notes and run the complete CI workflow before updating the renderer, physics or networking framework.
