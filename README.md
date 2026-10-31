# PlantPulse

**Industrial Monitoring and Automation Simulation Platform**

PlantPulse is a browser-based platform designed to simulate industrial processes and provide an interactive environment for exploring industrial monitoring, instrumentation, automation concepts, and process control.

## Project Goals

- Simulate virtual industrial equipment such as tanks, pumps, motors, and valves.
- Monitor simulated process measurements and instrument signals.
- Explore industrial HMI/SCADA-style dashboards.
- Configure virtual input and output channels.
- Understand alarms, interlocks, and basic control logic.
- Experiment with isolated interactive simulation sessions.

## Demo Experience

PlantPulse will provide two public experiences:

- **Read-only exploration:** Explore a shared demonstration plant and its simulated process data.
- **Interactive sandbox:** Experiment with an isolated simulation session without affecting other visitors.

Registration will be optional. Visitors can explore the public experiences without creating an account.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Server state | TanStack Query |
| Backend | Node.js, Express |
| Real-time communication | Socket.IO |
| Validation | Zod |
| Database | PostgreSQL |
| ORM | Prisma |
| Testing | Vitest, Supertest, Playwright |

## Repository Structure

- `client/` — Frontend application
- `server/` — Backend application
- `prisma/` — Database schema and migrations
- `docs/` — Project and technical documentation
- `diagrams/` — Architecture and workflow diagrams

## Development Status

**Current stage:** Phase 1 — Project Foundation

Development will proceed incrementally, with each feature documented, implemented, tested, and reviewed before moving to the next phase.

## Important Notice

PlantPulse is an educational software simulation platform. It is not a certified industrial control, safety, PLC, DCS, or SCADA system and is not intended to control physical equipment.

All initial process measurements and equipment states are simulated.

## License

License not yet selected.