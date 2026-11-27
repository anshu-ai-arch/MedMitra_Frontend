# MedMitra frontend

React interface for finding a pharmacy and preparing for a healthcare visit. The default build serves these public pages and does not collect symptom text. A localhost-only engineering preview can send synthetic symptom examples to the sibling `MedMitra_Backend` checkout.

## Local Mac workflow

Use Node 22.18.0 and npm.

```sh
npm ci
npm start
```

Open `http://127.0.0.1:3000`. The development server binds to loopback by default. To exercise the model locally, start the backend in preview mode using its README, then run `VITE_LOCAL_PREVIEW=1 npm start`. The frontend preview is restricted to `localhost` or `127.0.0.1` and calls `http://127.0.0.1:8000/predict`. Use synthetic examples only.

```sh
npm test
npm run lint
npm run build
npm run verify:release
```

Vite publishes the public build to `dist/`. Production compilation omits the development-only model preview. The frontend is a static site. Render settings, deployment gates, and the verification record are in [LAUNCH.md](LAUNCH.md).
