# Fallout 76 Weapon Simulator

Increment 0 provides a local React and Node.js simulator backed by SQLite. The **Training Prototype** and its **Training Upgrade** are entirely synthetic. Values and operations demonstrate the application plumbing and do not represent verified Fallout 76 mechanics.

## Requirements

Install Node.js 24.24.0 and npm. The project includes `.nvmrc` and `.node-version`. SQLite is provided by Node's built-in `node:sqlite` module.

## Windows PowerShell and other platforms

From the repository root, run

```powershell
npm ci
npm run db:init
npm run build
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Select Training Upgrade to see damage increase and capacity decrease. Reset restores the baseline. Stop the server with Ctrl+C.

For development, run `npm run dev`. Startup automatically applies migrations and seeds the synthetic revision, so the separate initialization command is optional.

The database defaults to `data/simulator.sqlite`. To override it in PowerShell, set `$env:F76_DB_PATH = 'C:\\path\\to\\simulator.sqlite'` before starting. Use `$env:PORT = '3001'` to change the port. On Unix, use environment variables before the command or export them. The server listens on 127.0.0.1 only. Database files are excluded from Git. Stop the server before copying the database for backup.

## Verification

```powershell
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

The browser test starts its own server with an in-memory database on port 3107. An optional `PLAYWRIGHT_CHROMIUM_EXECUTABLE` environment variable selects an existing Chromium executable.

## Architecture

- `src/domain/simulator.ts` contains the pure additive simulation and trace logic.
- `src/server/database.ts` manages migrations, transactional seeding and revision-scoped queries.
- `db/migrations` contains ordered SQL migrations with recorded checksums.
- `src/server/api.ts` exposes the catalog and simulation API. Requests validate the loopback Host and Origin. POST requests require a local session token and JSON. There is no arbitrary SQL or filesystem API.
- `src/web` renders the catalog using the shared domain engine. Selection changes remain in browser memory.

The API exposes `GET /api/weapons`, `GET /api/revisions`, `GET /api/session` and `POST /api/simulate`. The POST body contains `revisionId`, `weaponId` and nullable `modId`. Send the session token in `X-Session-Token` with a matching Origin and application/json content type.

## Limitations and next increments

Only one synthetic revision, one example and one ordinary mod are supported. Legendary effects, real game data, inventory import and saved simulations remain future work. The prototype uses additive operations only. Windows installation and execution require verification on a Windows machine.
