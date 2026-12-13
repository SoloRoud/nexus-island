# Development guide

## Requirements
- Node.js 22.12+ (CI uses Node.js 24).
- npm.
- A browser with WebGL 2 and pointer-lock support.

## Install
```bash
npm install
```

For local multiplayer, copy `.env.example` to `.env`. It points the browser client at `http://localhost:2567`.

## Start the server
```bash
npm run build:server
npm run start:server
```

The health endpoint is `http://localhost:2567/health`. The Colyseus player room is `nexus_players`; the minimal `nexus_foundation` room is retained for basic connectivity checks.

## Start the browser client
In a second terminal:
```bash
npm run dev
```

Click **Enter the Island** to play. Use two browser windows or two separate devices pointed at the same running server to see remote player avatars.

## Controls
- **W / S** move forward/backward relative to the camera.
- **A / D** strafe left/right. They never rotate the camera.
- Mouse movement changes only camera yaw/pitch while pointer lock is active.
- **Space** jumps, **Shift** sprints, **Escape** releases the pointer and pauses.
- Open **Settings** to rebind keys or change mouse sensitivity.

Key bindings are stored in browser local storage. Local movement uses Rapier's kinematic controller with a fixed 1/60-second update.

## Multiplayer protocol
The browser joins `nexus_players`, requests a welcome/snapshot, then sends a compact position and orientation update every 50 ms while exploring. The room validates finite values, world bounds and movement distance, then broadcasts accepted snapshots at 20 Hz. Remote models interpolate between snapshots.

The current network stage is validated transform replication. The room does not yet simulate the full Rapier island collision world authoritatively, and it does not yet persist reconnection tokens. Do not treat this as production matchmaking.

## Deploy the server
A Render Blueprint is provided in `render.yaml`:
- Create a Blueprint from the repository.
- Wait for the Node service to build and start.
- Verify its `/health` endpoint.
- Copy its public base URL.
- Add a GitHub Actions repository variable named `VITE_GAME_SERVER_URL` with that base URL.
- Run the Pages deployment workflow again.

The server's `CORS_ORIGIN` defaults in the Blueprint to `https://soloroud.github.io`. Adjust it if the frontend is hosted on another origin. GitHub Pages cannot host the Colyseus process.

## Tests and builds
```bash
npm run test:movement
npm run build
```

CI runs six movement regression tests, checks TypeScript, builds both apps, starts the server, requests `/health`, and joins `nexus_players` to verify welcome/spawn, an accepted transform snapshot and ping/pong. Manual two-client network testing remains necessary.

## Deployment
The browser is published from `apps/web/dist` by GitHub Pages. The server must be hosted separately. Never place private tokens in `VITE_*` environment variables because those values are embedded into the public browser bundle.
