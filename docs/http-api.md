# PlantPulse HTTP API

All paths below start with `/api/v1`. The app uses JSON. Read operations need no account. Without a sandbox cookie the plant data is shared and read-only. Browser writes require the exact configured `Origin`. Use the same cookie jar on subsequent requests. Do not put passphrases or team codes in URLs. The application does not accept a client-supplied workspace ID for switching ownership.

## Health, account and workspaces

| Method | Path | Result or input |
| --- | --- | --- |
| GET | `/health` | Service status, time and uptime |
| GET | `/health/database`, `/health/ready` | PostgreSQL connectivity |
| GET | `/workspaces/demo` | Public workspace metadata |
| GET | `/workspaces/current` | Workspace for the current cookie |
| POST | `/workspaces/sandbox` | Create a copy (201) or resume the current session (200) |
| POST | `/workspaces/sandbox/reset` | Owner replaces the workspace and rotates the cookie |
| DELETE | `/workspaces/sandbox` | Owner removes sandbox, guest leaves, invalid cookie is cleared |
| GET | `/account` | Current handle and preferred tag, or null |
| POST | `/account/register`, `/account/login` | `handle` and `password`. Use 3–32 letters, digits or underscores and 15–128 password characters. |
| POST | `/account/logout` | End the account session |
| PATCH | `/account` | `favoriteTag` string or null |
| DELETE | `/account` | Delete the signed-in account and preference |
| GET, POST | `/team` | Owner lists passes or creates a pass with `role`. Save the returned code immediately. |
| POST | `/team/join` | Enter `code` in a browser with no current sandbox |
| DELETE | `/team/:id` | Owner revokes a pass |

Team role values are `OPERATOR`, `INSTRUMENTATION`, `MAINTENANCE`, `SUPERVISOR` and `VISITOR`. [See the permission table](architecture.md).

## Plant and automation

| Method | Path | Result or input |
| --- | --- | --- |
| GET | `/overview` | Workspace and role, areas, assets, latest readings, controllers, channels and open alarm count |
| GET, POST | `/plants` | List plants including areas or create with `name` and optional `description` |
| GET, PATCH, DELETE | `/plants/:id` | Read, rename or remove an empty plant |
| GET, POST | `/areas` | List or add with `plantId`, `name` and optional `description`. Includes a new virtual controller on creation. |
| PATCH, DELETE | `/areas/:id` | Rename or remove an empty area and its unused controllers |
| GET, POST | `/equipment` | Filtered page or create with `areaId`, `tag`, `name`, `type` and optional `status`, `description` |
| GET, PATCH, DELETE | `/equipment/:id` | Linked details, partial edit or guarded deletion |
| GET, POST | `/instruments` | List with readings or add a transmitter. Fields are `areaId`, optional `equipmentId`, `tag`, `name`, `type`, `unit`, `minRange`, `maxRange` and optional `isActive`. |
| GET, PATCH, DELETE | `/instruments/:id` | Read, update scaling or delete with history when no rule or calibration blocks removal |
| GET | `/instruments/:id/measurements?hours=6` | 1–24 hours of samples in ascending time order |
| GET, POST | `/controllers` | List controllers or add with `areaId`, `tag` and `name` |
| PATCH | `/controllers/:id` | `status` is ONLINE, OFFLINE or FAULT |
| GET, POST | `/io-channels` | List channels or map `controllerId`, `equipmentId` and `signalType` (DI, DO or AO). AI is allocated through Instruments. |
| POST | `/io-channels/:id/assign` | Move a mapping to `controllerId` within the same area |
| PATCH | `/io-channels/:id` | `isEnabled` or `outputValue`. Digital commands use 0 or 1. Analog references use 0–100. |
| DELETE | `/io-channels/:id` | Remove a nonessential equipment mapping |
| PATCH | `/simulation` | `running` boolean or `scenario` |
| POST | `/simulation/step` | Request a single scan |

Equipment list options are `page`, `limit` (1–100), `search`, `areaId`, `type`, `status`, `sortBy` and `sortOrder`. Sort by tag, name, type, status, createdAt or updatedAt. The response includes `pagination.currentPage`, `pageSize`, `totalRecords` and `totalPages`.

Scenario values are `NORMAL`, `LOW_INTAKE`, `PUMP_STOPPED`, `HIGH_LEVEL`, `FILTER_BLOCKAGE`, `FLOW_MISMATCH`, `SENSOR_FAILURE` and `STALE_SIGNAL`.

## Alarms, maintenance and reporting

| Method | Path | Result or input |
| --- | --- | --- |
| GET | `/alarms` | Rules, open events and last 100 cleared events |
| POST | `/alarm-rules` | `name`, `instrumentId`, `severity`, `condition` and `threshold`. Use null for BAD_QUALITY. |
| PATCH | `/alarm-rules/:id` | `threshold`, `deadband` and `delaySeconds` (0–600) |
| PATCH | `/alarms/:id/acknowledge` | Acknowledge an active event |
| GET | `/maintenance` | Up to 200 recent orders and 200 calibration records |
| POST | `/maintenance` | `equipmentId`, `title`, `type`, `priority` and optional `assignedTo`, `scheduledAt` |
| PATCH | `/maintenance/:id` | `status` is IN_PROGRESS, ON_HOLD, COMPLETED or CANCELLED |
| POST | `/calibrations` | `instrumentId`, `performedBy`, `result`, `asFoundValue`, `asLeftValue` and optional `nextDueAt` |
| GET | `/reports` | Grouped counts and latest 100 audit entries. CSV is created in the browser. |

## PowerShell smoke test

This creates and then removes a new local sandbox in an isolated web session. It does not alter the shared template.

```powershell
$api = 'http://localhost:5000/api/v1'
$headers = @{ Origin = 'http://localhost:5173' }
Invoke-RestMethod "$api/health/ready"
Invoke-RestMethod "$api/equipment?page=1&limit=5&sortBy=tag"
Invoke-RestMethod "$api/workspaces/sandbox" -Method Post -Headers $headers -SessionVariable demoSession
try {
  $body = @{ scenario = 'LOW_INTAKE' } | ConvertTo-Json
  Invoke-RestMethod "$api/simulation" -Method Patch -WebSession $demoSession -Headers $headers -ContentType 'application/json' -Body $body
  $view = Invoke-RestMethod "$api/overview" -WebSession $demoSession
  $view.data.equipment | Where-Object tag -eq 'P-101' | Select-Object tag, status
} finally {
  Invoke-RestMethod "$api/workspaces/sandbox" -Method Delete -Headers $headers -WebSession $demoSession
}
```

Expect P-101 to be STOPPED. Responses normally contain `success` and `data`. Health responses expose status directly. An error has `success: false` and a message. Equipment validation may include field errors. Common statuses are 400 for validation, 401 for an invalid session, 403 for access or origin checks, 404 for missing or out-of-scope records, 409 for blocked changes, 429 for quotas and 503 for a missing demo template.
