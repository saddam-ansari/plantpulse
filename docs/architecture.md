# How PlantPulse works

One React client and one Express service share the browser origin. Vite proxies requests during development. Express serves the static build in production. PostgreSQL owns the durable state. All process values, scenarios and commands are simulated.

```mermaid
flowchart TD
  UI[React screen] --> Cache[TanStack Query]
  Cache --> HTTP[Express REST]
  HTTP --> Check{Session and role}
  Check -->|No session| Demo[Read shared demo]
  Check -->|Permitted| Private[Scoped sandbox operation]
  Check -->|Denied| Error[HTTP error]
  Demo --> DB[(PostgreSQL)]
  Private --> DB
  UI --> Socket[Socket.IO]
  Socket --> Rooms[Authorized workspace rooms]
  Rooms --> Loop[Five second scheduler]
  Loop --> Scan[Process scan]
  Scan --> DB
  Scan -->|Commit succeeded| Notify[Refresh room]
  Notify --> Cache
```

## Access and ownership

A request without a sandbox cookie reads the single shared demonstration workspace. Public API writes to that workspace fail. The server simulation updates its data while someone is watching. A private workspace lasts two hours. The owner can issue up to eight one-time passes per sandbox. No registration is required for any of these roles.

| Role | Allowed changes |
| --- | --- |
| Owner / admin | All operating actions, team passes, reset and removal of this sandbox |
| Supervisor | All operating actions including plant setup, equipment and instruments |
| Operator | Simulation, output commands and alarm acknowledgement |
| Instrumentation | Instruments, virtual controllers, mappings, channel enable state, calibration and alarm rules |
| Maintenance | Work orders and calibration records |
| Visitor | Read the permitted workspace and export visible data |

The owner receives an opaque HTTP-only session cookie. The database stores its hash. Redeeming a pass replaces the code hash with a session hash. The code cannot be reused. A guest leaving ends their own access. Owner exit, reset or expiry removes the workspace and its dependent records. Revocation takes effect on the next authorized request. A socket check also disconnects invalid guest sessions. The application does not send invitations or codes to anyone.

The optional account has an independent seven-day session and one saved tag preference. Passwords are salted and hashed with Node scrypt. Registration, login and deletion are separate from sandbox ownership. Signing out leaves a temporary sandbox open. On a shared computer use Exit too. There is one active account session per handle and no email recovery.

## Data model

- Workspace owns plants, the simulation state, temporary access records and audit entries. Plant owns areas. Area owns equipment, instruments and virtual controllers.
- An instrument can be associated with one piece of equipment. It has one optional input channel, a time series and calibration records. Creating a sensor in the UI allocates a virtual AI channel automatically.
- Each controller has numbered channels with unique tags within that controller. A channel may refer to equipment, a sensor or both. Write operations check the relevant workspace and area relationships. New equipment and instrument tags are kept distinct within a workspace for the diagram.
- Rules describe thresholds or quality conditions. Events store activation, acknowledgement and clearing timestamps. Maintenance orders refer to equipment. Reports aggregate those records and display recent audit entries.

The owner creates a copy of the demo in a database transaction. Parent IDs are remapped before child records are inserted. A failed copy rolls back. A workspace row lock keeps edits and scans from applying concurrently. An advisory lock serializes allocation of sandbox slots. Old sample measurements are limited during copying. The original template and visitor audit history are kept separate.

## Process model

| Signal | Exercise | Behaviour |
| --- | --- | --- |
| AI | FT-101 | 4–20 mA maps to 0–200 m³/h. A 12 mA signal represents 100 m³/h. |
| AO | P-101 speed reference | 0–100% scales a running pump. XV-101 adds a valve opening fraction. |
| DI | P-101 running feedback | 1 means running and 0 means stopped in this exercise. |
| DO | P-101 command | 1 requests start and 0 requests stop. Low intake and pump trip prevent restart. |

The training model uses bounded waveforms and simplified coupling. For the 50 m³ treated tank, the change in percent is `(inflow − outflow) × seconds × 100 / (3600 × 50)` with flows in m³/h. Level stays within 0–100%. Automatic steps are capped at ten seconds after gaps. Manual steps while paused use five simulated seconds. Simulated faults can override the indicated value. This is a teaching model with no hydraulic solver or physical I/O.

| Condition | What to watch |
| --- | --- |
| Normal | Remove scenario overrides. Restart a tripped pump manually. |
| Low intake | LT-101 near 14%, P-101 stopped and FT-101 at zero |
| Pump stopped | P-101 inhibited even if the normal intake level is available |
| High level | LT-103 shows 96% and a high-level alarm |
| Filter blockage | PT-102 near 10 bar, followed by delayed high and high-high events |
| Flow mismatch | FT-103 indicates reduced outflow and treated storage rises if inflow exceeds outflow |
| Sensor failure | AIT-102 is BAD |
| Stale signal | TT-101 is UNCERTAIN and its numeric display is suppressed |

A threshold alarm waits for its configured delay. Acknowledgement records recognition. A high alarm clears only below threshold minus deadband. A low alarm clears only above threshold plus deadband. Invalid measurements hold an existing threshold alarm and can trigger a separate quality alarm. Timestamps preserve acknowledgement after recovery. There is no manual command to force an unhealthy signal clear.

## Performance and boundaries

The scheduler scans a workspace while at least one browser is connected. PostgreSQL skips locked rows and the server avoids overlapping scans. Each successful scan notifies authorized sockets. REST returns the actual data after repeating access checks. TanStack Query caches active queries and refreshes them on notifications. A 30-second read fallback and a stale indicator help expose connection failures. Without a connected socket, a running indicator alone does not advance the model.

The historian retains the latest sample per five-minute bucket for about 24 hours. A transient that starts and clears inside one bucket may only be visible in alarm history. Trend requests cap results at 289. New sandboxes copy the 12 most recent samples per instrument. Equipment uses server-side sorting, filtering and pagination. Smaller tables render one page at a time. Chart points are memoized. Feature routes load on demand. Virtual scrolling adds little benefit at these row limits.

The scheduler and rate limiter are process-local. Scaling to multiple instances would need shared rate accounting, distributed socket rooms and a coordinated scheduler. Sandbox audit logs disappear with the workspace and cannot serve as regulatory records.
