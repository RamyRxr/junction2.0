# Aqua Farm web app

Next.js app for monitoring fish basins. Setup, screenshots and architecture are in the [main README](../README.md).

```bash
npm install
npm run dev        # http://localhost:3000
npm test
npm run typecheck
npm run build
```

No environment variables are needed. All data is simulated in the browser and saved in `localStorage` under the `aquafarm:` prefix. Administrators can reset it from the settings page.
