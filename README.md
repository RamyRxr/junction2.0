# Aqua Farm

Water-quality monitoring for fish farms in Algeria. It shows which basin needs attention, which measurement is wrong, and what to do about it.

Built for Challenge 4 of the **JunctionX Algeria 2025** hackathon: *digitizing aquaculture in Algeria for smart and responsive management of fish ponds*.

![Overview: every basin drawn as a tank, with open alerts beside it](docs/dashboard.jpg)

| One basin | Arabic, dark theme |
| --- | --- |
| ![Current measurements against their optimal range, and advice](docs/basin.jpg) | ![The same overview in Arabic, right to left](docs/dashboard-ar-dark.jpg) |

## What it does

- **Overview.** Every basin is drawn as a tank. The fill is the water level, the colour is the status.
- **Basins.** Nine measurements per basin, each shown against its optimal range, with 24-hour, 7-day and 30-day history and advice when something is off.
- **Alerts.** Raised when a measurement leaves its optimal range and closed when it returns. A user can take charge of an alert, not dismiss it.
- **Manual readings.** For a hand test or a broken probe. Impossible values are refused.
- **Reports.** Compliance and averages per basin, exported to CSV or printed.
- **Four roles.** Administrator, technician, farmer and viewer, each seeing only their own sites.
- **French and Arabic**, including right-to-left layout, plus light and dark themes, on phone and desktop.

## Current state

The web app and the API both work, but **they are not connected yet**:

- The web app runs on **simulated data** generated in the browser. Your changes are saved in that browser only, and its sign-in is a demo, not security.
- The API stores real accounts, farms, ponds, readings and alerts, with its own tests. It does not raise alerts from readings by itself.
- There is no live demo online yet.

## Run the web app

Needs Node.js 22.12 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 and pick one of the demo accounts on the sign-in page.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests for thresholds, simulation, alerts, reports and CSV |
| `npm run typecheck` | TypeScript check |
| `npm run build` | Production build |

## Run the API

See [backend-fastapi/README.md](backend-fastapi/README.md). It runs on SQLite with no database to install, or on PostgreSQL.

## Measurements

| Measurement | Accepted limits (critical beyond) |
| --- | --- |
| Temperature | 18 to 30 °C |
| pH | 6.5 to 8.5 |
| Dissolved oxygen | at least 5 mg/L |
| Ammonia | at most 0.25 mg/L |
| Nitrites | at most 0.5 mg/L |
| Nitrates | at most 40 mg/L |
| Turbidity | at most 50 NTU |
| Water level | 1 to 5 m |
| Salinity | at most 6 g/L in freshwater, 4 to 28 g/L in brackish water, 28 to 42 g/L in salt water |

Limits can be changed in the settings, except salinity, which depends on the type of water.

## How it is built

| Part | Tools |
| --- | --- |
| Web app | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Radix UI, Recharts, Vitest |
| API | FastAPI, SQLAlchemy 2, Pydantic, PostgreSQL or SQLite, pytest |

```text
frontend/src/
  domain/       Rules with no interface code: thresholds, alerts, simulation, reports
  providers/    Shared state: farm data, sign-in, language and theme
  components/   Interface, grouped by feature
  i18n/         French and Arabic texts
  app/          One folder per page
backend-fastapi/
  app/          API, access rules and notifications
  tests/        API tests
```

Two choices worth knowing:

- **Status is calculated, never stored.** Alerts, colours and reports all come from the same threshold rules, so two screens cannot disagree.
- **The simulation is repeatable.** A value depends only on the basin, the measurement and the time, so history stays the same after a reload and can be tested.

## Next steps

1. Connect the web app to the API. `frontend/src/providers/farm-data.tsx` is the only place pages get their data from.
2. Raise alerts on the server when a reading arrives.
3. Put a demo online.

## Team

Made by the JunctionX Algeria 2025 Challenge 4 team, starting from the [original hackathon repository](https://github.com/Issamhxr/junctionxalgeria). Ramy ([@RamyRxr](https://github.com/RamyRxr)) worked mainly on the design during the event, and later redesigned the interface and reworked the code in this version.

## License

[MIT](LICENSE)
