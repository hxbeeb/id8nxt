# Pulse: service usage dashboard

A small React and Tailwind dashboard served by a Node API. It surfaces volume, weighted error rate, cost, mean daily p95 latency, service health, and the largest week-over-week error-rate regression.

## Run

Requires Node 20.19+.

```sh
npm install --prefix frontend
npm start
```

This builds the React app and starts the API and static server. Open [http://localhost:3000](http://localhost:3000).

## Check it

```sh
npm test
```

## Project layout

- `frontend/` — React app, Tailwind/Vite configuration, dependencies, and package manifest
- `backend/` — Node API, usage calculations, source data, tests, and package manifest; uses Node built-ins only
- root `package.json` — command orchestrator for building, running, and testing

## API

- `GET /api/services` — service filter options
- `GET /api/dashboard?service=search&start=2026-10-01&end=2026-10-30&search=sea` — summary, service rankings, and regression insight

## Data handling

The supplied source is preserved in `backend/data/service-usage.json`. On read, the API:

- normalizes service names (including `Payments-API` → `payments-api`);
- removes one exact duplicate record;
- excludes the two missing `p95_ms` values from the **mean daily p95** calculation, while retaining their other metrics.

Error rate is weighted (`total errors / total requests`). A p95 cannot be faithfully combined without raw latency distributions, so the UI deliberately labels its latency number as the mean of observed daily p95 measurements.

## One thing I would change with more time

I would confirm the suspicious 19 October `Payments-API` record with the data owner: its traffic profile resembles a different service and leaves uneven daily coverage. I have only applied a safe capitalization normalization rather than guessing a reassignment.
