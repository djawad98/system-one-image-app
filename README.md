# System One image app

A Svelte 5 app that watches Aparat Sport live-preview images and rings when a selected country appears on the scoreboard. Clef returns a detection probability; the default alert threshold is **85%**.

[Project post](https://lnkd.in/p/dbNVZsd3) · [Architecture walkthrough](https://djawadg.ir/work/system-one-image-app/#walkthrough) · [CI checks](https://github.com/djawad98/system-one-image-app/actions/workflows/check.yml)

## Run

Node 22.12+ or Node 24, npm, and a running Clef-compatible endpoint:

```sh
npm ci
cp .env.example .env
# Set your endpoint, model, and browser-safe credentials in .env.
npm run dev
```

Paste an Aparat Sport URL or preview image URL, choose a country, and start monitoring. Check interval and threshold are configurable. Silence pauses alerts for the selected cooldown; Stop ends monitoring.

All `PUBLIC_*` values are included in the browser bundle. Use a local gateway or credentials intended for public browser use. Never put a private provider key in these fields. The example endpoint is local; the repo does not provide a Clef server.

## Flow

```mermaid
flowchart LR
  Input[Sport URL or preview image] --> Preview[Aparat preview]
  Preview --> Clef[Clef image model]
  Country[Selected country] --> Clef
  Clef --> Probability[Detection probability]
  Probability --> Threshold{Meets threshold?}
  Threshold -->|Yes, outside cooldown| Alarm[Sound alert]
  Threshold -->|No| Next[Wait for next check]
  Alarm --> Next
  Next --> Preview
```

## Check and build

```sh
npm test
npm run build
npm run preview
```

Vite proxies Aparat’s JSON API during development and preview. Static hosting needs an equivalent `/aparat-api` rewrite; the proxy is not bundled into the static output.

`npm test` checks preview URL validation, match ID extraction, and preview lookup without a live stream or Clef endpoint. GitHub Actions runs the tests and builds the app on pushes and pull requests.

## License

The app's source code is available under the [MIT License](LICENSE). Third-party services and stream content are subject to their own terms.
