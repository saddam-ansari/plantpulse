# PlantPulse web client

Use the [repository setup](../README.md) to start the API before opening the client. From this directory run `npm ci` and `npm run dev`. Open [the demo](http://localhost:5173/demo).

- `src/App.jsx` lazy-loads the application shell and feature routes.
- `src/layouts/MainLayout.jsx` owns the query cache, socket notifications and workspace switching.
- `src/api.js` contains the fetch wrapper, access helpers, formatting and CSV export.
- `src/components` contains the process diagram, shared controls, navigation and landing page.
- `src/pages` contains the field guide and operating screens.
- `e2e/plant.spec.js` exercises the complete stack.

Run `npm run lint` and `npm run build` before release. See [operations](../docs/operations.md) for browser tests and same-origin hosting.
