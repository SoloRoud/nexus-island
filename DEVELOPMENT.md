# Development guide

## Requirements
- Node.js 22.12+ (CI uses Node.js 24).
- npm.
- A browser with WebGL 2 support.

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

## GitHub Pages
Pushes to `main` trigger the Pages workflow. The site base path is `/nexus-island/`. In repository Settings → Pages, select GitHub Actions as the deployment source if it is not already configured.

The browser client can be hosted on Pages. The Colyseus server needs a separate Node.js host; Pages cannot run it.

## Preview controls
Drag to orbit the scene, use the mouse wheel to zoom, and press Reset View to return to the original camera position. The graphics selector changes rendering quality. Diagnostics shows renderer status, Rapier self-test and FPS.

## Dependency updates
Direct runtime and build dependencies are pinned to exact versions in application manifests. Review upstream release notes and run the complete CI workflow before updating the renderer, physics or networking framework.
