# Verification and reproduction

Baseline: 105 tests and ESLint passed before implementation. The final unit and
integration suite covers shared rules, the server, and jsdom client interactions.
The source aliases in Vitest avoid testing a stale shared build. Static-host routing
tests prepare their own temporary client fixture, so unit tests do not need a
previous frontend build.

## Commands

```sh
npm test
npm run lint
npm run test:e2e
npm run simulate
```

`test:e2e` first builds shared, server, and client with same-origin networking,
then uses the real Express/Socket.IO server and Chromium. It deliberately overrides
the production Render URL. Install Chromium first if needed:
`npx playwright install chromium`. Localhost integration/browser checks require
network permission in restricted execution environments.

For additional visual/performance/practice evidence, build with
`npm run build:selfhost`, run `node scripts/test-server.mjs`, then run:

```sh
node scripts/screenshots.mjs
node scripts/performance.mjs
node scripts/play-practice.mjs
node scripts/play-practice.mjs --crowded
```

The test harness has deterministic crowded-table endpoints under `/__test/`.
They are defined only in the localhost script, never in the production server.
The fixture uses the real 108-card catalog, unique identities, private projections,
and normal engine actions. Do not deploy this test-server script as production.
Generated output goes to ignored `outputs/`; curated references live under
`docs/screenshots/current`, with the prior release's images archived separately.

## Recorded results

| Check | Result |
| --- | --- |
| Unit/integration | 133 tests across 18 files passed, including LAN HTTP action IDs, reconnect races, and self-host SPA routing |
| Browser coverage | 17 tests passed: desktop/phone/keyboard tour; multiplayer reconnect; button/drag discard; layout/theme preferences; Wild previews/repeated moves; long-run expansion; rapid Create clicks and draws under latency |
| Build and lint | Production TypeScript/Vite build and ESLint passed |
| Visual matrix | 250 combinations: 2–6 players × five themes × two layouts × five viewports; zero reported geometry/runtime/duplicate-meld issues |
| Viewports | 360×640, 640×360, 768×1024, 1280×800, 1920×1080 |
| Simulation | 1,000 complete games; 24,060 rounds and 563,777 turns; no engine errors or conservation failures |
| Complete UI practice game | Five rounds, 74 human actions, no browser runtime errors |
| Docker Compose | Configuration validation passed using `deploy/.env.example` |

The matrix checks page overflow, action visibility, single meld rendering, seat
counts, and exactly one active seat. Desktop Table checks also verify visible seats
and an unobstructed draw pile. Explicit Table on a narrow/short screen can scroll
inside the table; Compact is the automatic default there. Expanded melds retain
one rendering per card and can scroll locally for full 1–12 runs.

Timing samples from Chromium 156.0.8078.4 at 1280×800 with six players:
20 selection samples, 95th percentile 41.9 ms, maximum 193.8 ms (including the
initial sample). The six-player deal finished approximately 574 ms after the table
became visible. These are local automated samples, not physical-phone FPS or public
network latency guarantees. `outputs/performance.json` records the measurement.

## Limits and operational checks

- Physical phone/tablet hardware and Safari/Firefox were not tested in this session.
  Phone/tablet layouts were exercised through Chromium viewport emulation.
- Docker's Linux daemon was not running, so the image/HTTPS stack was not executed.
  Compose syntax and the Node same-origin routing were checked separately.
- No concurrent-room capacity benchmark was performed. PC specifications in the
  hosting guide are starting estimates.
- Deployment is verified separately using Sites' returned deployment status, the
  backend's `/health` protocol revision, and a live multiplayer smoke check. The
  exact saved source revision belongs to the native Site version metadata.
- Public hosting migration, registrar/router changes, and retirement of the old
  Site are documented procedures; this update does not perform those migrations.

## Regression focus

When changing rules, run engine tests and simulation. When changing network
actions, exercise duplicate IDs, stale versions, both snapshot/ack orderings,
timeouts, rejection recovery and disconnect/rejoin. When changing layout, repeat
the crowded matrix and the phone tour: a screenshot without melds cannot detect
owner-card/pile overlap. Theme changes require readable card values/symbols, focus
rings, and active-turn contrast in both layouts.
