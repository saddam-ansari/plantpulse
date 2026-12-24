# PlantPulse

PlantPulse is a JavaScript training environment for running a virtual water treatment plant. Watch a pump trip, trace a flow transmitter to a controller, acknowledge an alarm and record maintenance in the browser. All signals and commands stay in software. Never connect this demo to real equipment or rely on it for plant operations.

## Start on Windows

Use Node.js 24, npm 11 and a running PostgreSQL database. The server uses Prisma 7. The application uses plain JavaScript. The Prisma CLI reads its generated `server/prisma7.config.ts` configuration.

1. Open PowerShell in the repository root. Pull the branch after preserving any uncommitted work. The commands below leave an existing environment file intact.

```powershell
git status --short
git pull --ff-only origin main
Set-Location .\server
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

2. In pgAdmin, create `plantpulse_db` if needed. Check the database name, user and password in `server/.env`. URL-encode special characters in the password. Use `CLIENT_URL=http://localhost:5173` with no trailing slash. Keep `.env` private.

3. From `server`, generate the client and apply pending migrations. For an existing database, take a backup first. The seed prepares the shared demonstration template, updates its sample records and fills missing five-minute history buckets. Keep the server stopped while seeding. Use it on a dedicated demo database only.

```powershell
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npx prisma migrate status
npm run db:seed
npm test
npm run dev
```

4. Open a second terminal at the repository root.

```powershell
Set-Location .\client
npm ci
npm run dev
```

Open [PlantPulse](http://localhost:5173), the [field guide](http://localhost:5173/docs) or the [overview](http://localhost:5173/demo). Vite proxies the API and Socket.IO to port 5000. Check [process health](http://localhost:5000/api/v1/health) and [database readiness](http://localhost:5000/api/v1/health/ready) separately.

## First exercise

1. On the shared overview, find the FT-101 flow reading. Open Instruments and click a tag to inspect a time range.
2. Choose **Start sandbox**, then **Simulation → Run low intake**. LT-101 falls and P-101 stops. The I/O page shows its digital feedback. A start command is rejected during the trip.
3. Select **Normal operation**, open **I/O management → PLC-101** and send **1** to P-101 Start Stop Command. Send **50%** to the speed reference. Check FT-101 after the next scan.
4. Run **Filter blockage**. Wait for two scans. Acknowledge the high pressure alarm, return to normal operation and verify that the event clears.
5. Export a trend or an activity report before leaving. **Reset** replaces your temporary workspace. **Exit** ends it for all participants if you own it.

## What is included

| Surface | Implemented behaviour |
| --- | --- |
| Public site | Landing page, architecture overview, field guide and read-only demo without login |
| Monitoring | SVG process diagram, equipment totals, live values, quality, connection state and 1, 6 or 24 hour trends |
| Engineering | Plants, areas, equipment, instruments, virtual controllers, signal mapping and analog scaling |
| Simulation | Eight operating conditions, single scan, pause, resume, pump trip and tank balance |
| Alarms | Thresholds, quality rules, delays, deadbands, acknowledgement, automatic clearing and event CSV |
| Maintenance | Work orders, assignment, scheduling, state changes and calibration records |
| Reports | Status totals, recent audit entries, activity CSV and summary CSV |
| Team access | Two-hour temporary workspaces, one-time role passes, revocation, reset, exit and expiry cleanup |
| Optional account | Handle and passphrase, preferred trend, sign out and account deletion |

The original plant contains five areas, 13 equipment records, 15 instruments, five virtual controllers and 34 channels (15 AI, 2 AO, 9 DI, 8 DO). A fresh seed adds 15 rules, two initial events, eight orders, 15 calibrations, five audit entries and 24 hours of example readings. The first live scan can clear seeded alarms. Sandbox copies start with up to 12 readings per instrument. The diagram follows the original process tags. New plant assets appear in the registers.

## Project guide

- [Architecture, permissions and simulation](docs/architecture.md)
- [All HTTP routes and examples](docs/http-api.md)
- [Testing, deployment and troubleshooting](docs/operations.md)
- [Hinglish walkthrough for developers](docs/learning-guide.md)

A single Express service can serve the built client and WebSockets. Deployment needs a host that supports a running Node process plus PostgreSQL. There is no provisioned hosting, paid API, equipment driver or certification. The application is designed for a small educational demo. It has no permanent plant workspaces, email recovery, high-availability setup or industrial safety guarantees.

License selection is pending.
