# Running and verifying PlantPulse

Follow the [setup guide](../README.md) for local development. Use Node 24, npm 11, PostgreSQL and committed lockfiles. Application code is JavaScript. There is no direct PLC or DCS connection.

## Configuration

| Setting | Local value | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL in the private server environment | Prisma CLI and PostgreSQL adapter |
| `CLIENT_URL` | `http://localhost:5173` | Exact browser origin for writes and Socket.IO. No trailing slash. |
| `PORT` | `5000` | Express listener and default Vite proxy target |
| `NODE_ENV` | `development` | Use `production` behind HTTPS to serve the built client and set Secure cookies. |
| `TRUST_PROXY_HOPS` | `0` | Set to 1 only if exactly one trusted reverse proxy is always between visitors and the API. |
| `SANDBOX_TEST_URL` | Dedicated empty local database ending in `/plantpulse_sandbox_test` | Optional database checks only |
| `PLANTPULSE_TEST_ORIGIN` | `http://localhost:5173` | Optional local browser test target |
| `CHROMIUM_PATH` | Unset | Optional path to a compatible local Chromium for browser tests |

Keep secrets outside source control. Never put a database password in a client variable. A visitor who has a team code can use its assigned permissions until revocation or expiry. Share it privately. Avoid personal information in this training environment.

## Verification

Run from the repository root in PowerShell.

```powershell
Set-Location .\server
npm ci
npx prisma validate
npx prisma generate
npm test
npm audit
Set-Location ..\client
npm ci
npm run lint
npm run build
npm audit
```

For database checks, create a **separate empty** database named `plantpulse_sandbox_test` on localhost. Do not run these checks on a development or hosted database. The scripts check the host and name, create temporary data and remove their own fixtures. The test URL must not contain query parameters. Open a separate PowerShell window in `server` with `SANDBOX_TEST_URL` already set privately.

```powershell
if (!$env:SANDBOX_TEST_URL) { throw 'Set SANDBOX_TEST_URL first' }
$oldUrl = $env:DATABASE_URL
try {
  $env:DATABASE_URL = $env:SANDBOX_TEST_URL
  npx prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { throw 'Test migration failed' }
  npm run test:postgres
} finally {
  $env:DATABASE_URL = $oldUrl
}
```

For browser tests start the API and client against a separate local demonstration plant seeded with the standard five areas. Use a third terminal at `client`. Playwright creates disposable workspaces and an account. Run the tests serially. An interrupted run can leave a temporary sandbox until expiry.

```powershell
npx playwright install chromium
npm run test:e2e
```

The suite checks scoped REST operations, rejected cross-workspace IDs, resets, signal conversion, alarm transitions, cookie isolation, mobile navigation, account preferences and revocation. The tests are designed for a local host. External hosting, distributed load and independent security review are separate release tasks.

## Hosting on a small budget

For the first public release choose a single Node process with WebSocket support, HTTPS and a small PostgreSQL instance. Check the provider's current storage, bandwidth, sleep and billing rules before creating resources. This repository does not subscribe to services. No paid API key is needed.

1. Install server and client packages with `npm ci` in each directory. Include build dependencies. Run `npx prisma generate` in `server` and `npm run build` in `client`. Keep `client/dist` next to the server directory in the runtime image.
2. Back up PostgreSQL and test restoration in a disposable database. Review pending SQL. Apply `npx prisma migrate deploy` in `server` once per release. Run `npm run db:seed` on a dedicated demo database initially or to refresh its template with the service stopped. It updates shared example records. Do not seed every time the process wakes.
3. Set the HTTPS browser origin, production environment, port and private database URL on the host. Forward WebSocket upgrades for `/socket.io`. Start `npm start` in `server`. Keep one process for this release.
4. Verify `/api/v1/health/ready`, `/docs`, a direct refresh at `/demo/instruments`, a working live trend and two isolated sessions. Verify unauthenticated writes fail, a team pass can be revoked and reset removes the old sandbox.
5. Monitor database storage, errors, service restart behaviour and provider quotas. Keep the previous build and backup until smoke tests pass. For rollback stop writes first, check schema compatibility, and restore a verified backup to a separate database if needed. Do not use `prisma migrate reset` on shared data.

## Limits and troubleshooting

- The server accepts at most 20 sandbox workspaces at once. It checks for expired workspaces every minute while awake. A sandbox can contain up to five plants, 20 areas, 200 equipment records, 100 instruments and 200 orders. Each area supports four virtual controllers and each instrument supports eight rules.
- The request limits use in-memory counters per IP. The general limit is 300 API requests per minute with 60 writes per minute. Creation and reset share 12 attempts per ten minutes. Account registration and login share 10 attempts per 15 minutes. The demo caps account registration at 500 accounts. A shared IP can hit the same limits.
- A 401 can indicate expiry or revoked access. Use **Return to demo**. For 403, check the exact browser origin, cookie and assigned role. Opening `127.0.0.1` with `localhost` configured can cause a mismatch.
- For a stale indicator check the server clock, scan timestamp, active WebSocket, database connectivity and host sleep state. The indicator appears when a running plant has no scan yet or its latest scan is more than 15 seconds old. Pausing keeps the last sample.
- A 409 can indicate a linked record, duplicate tag, unavailable output or pump trip. Recover the scenario before restarting P-101. A 429 means a rate or capacity limit was reached.
- If older demo rows exist, inspect them before a refresh. Do not run historic cleanup scripts automatically. If there are multiple shared templates with the same name, sandbox creation will fail until the data is reconciled.
