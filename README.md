# Phasewise

Playcrew is the multiplayer game platform. Its lobby currently offers Phasewise.

A browser-based multiplayer card game inspired by Phase 10. Join with a five-letter
room code, practice offline with bots, or take the playable guided tour. No accounts
are required. The server owns online rules and private hands.

## Run locally

Use Node 24 LTS and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open [the client](http://localhost:5173); the server runs on port 3001. Vite proxies
API and Socket.IO traffic to the local server. Open a second browser/private window
to join a room. For phones on the same LAN, open the PC's LAN address on port 5173
and permit the development ports in the private-network firewall profile.

## This release

- Clockwise Table seating for two through six players, with one meld display per
  owner, active-player/card-stack highlighting, and next-player guidance.
- Saved Auto/Table/Compact choice on the landing page and in settings. Auto selects
  Table on tablets/desktops with enough space; every device can override it.
- Evening, Daylight, High contrast, Modern, and Playful themes. Evening stays default.
- Immediate pending feedback, one outstanding mutation per player, server-side
  deduplication, version checks, and safe resynchronization.
- Faster cosmetic motion and bounded deal animations; reduced-motion support.
- Optional same-run Wild movement, enabled in new rooms and practice. Replace the
  Wild matching a natural card and move that Wild to a legal end of its own run.

## Documentation

- [Architecture and folder map](docs/architecture.md)
- [Rules and the Wild-moving house rule](docs/rules.md)
- [Implementation and acceptance record](docs/implementation.md)
- [Tests, browser QA, performance and verification limits](docs/verification.md)
- [Deployment, custom domains, leaving Sites, and PC self-hosting](docs/deployment.md)

Gameplay components live under `packages/client/src/features/game`; presentation
settings under `features/settings`; CSS is grouped in `src/styles`. Shared rules
and server coordination stay in their respective packages. Generated reports,
screenshots, traces, and Site archives go to ignored `outputs/`. Curated images in
`docs/screenshots` are versioned references, not the output target for test scripts.

## Quality commands

```sh
npm test
npm run lint
npm run build
npm run test:e2e
npm run simulate
```

`test:e2e` builds a same-origin client before testing the real localhost server;
it does not use the production Render endpoint. Chromium must be installed for
Playwright (`npx playwright install chromium`). See the verification guide for
crowded-table screenshots and the complete practice driver.

## Hosting

For Vercel, import the repository root as a project. The included `vercel.json`
builds the static frontend and supports room links. Set `VITE_SERVER_URL` to the
Render service URL for Production and Preview, or use the checked-in
`packages/client/.env.production` default. Keep the persistent game server on Render.
Connect the repository to both services for automatic deployments on pushes.
Choose the frontend address under the Vercel project’s Domains settings. Add that
HTTPS origin to Render’s `ALLOWED_ORIGINS`, then redeploy the server. See the
[deployment guide](docs/deployment.md) for the full setup and verification steps.

The current Sites frontend uses the existing persistent Render backend. To package
it, run `npm run build:site` after building shared code. The Site identity is retained
in `.openai/hosting.json`. Sites deployment uses the Sites source/publish workflow.

For a single Node host, run `npm run build:selfhost`, set `SERVE_CLIENT=true`, set
`ALLOWED_ORIGINS` to your frontend origin, then `npm start`. The Dockerfile and
`deploy/compose.yaml` provide an optional same-origin HTTPS setup. Follow the full
[deployment guide](docs/deployment.md) before changing domains or hosting.

Room state is in memory: restarting a server loses active rooms. This release uses
network protocol revision 2; release frontend and backend together and refresh old
tabs. Frontend `VITE_SERVER_URL` is public build-time configuration; backend `PORT`,
`ALLOWED_ORIGINS`, and optional `SERVE_CLIENT` are runtime environment variables.
The server does not automatically load `.env` files.

## License and credits

MIT. Phase 10 is a registered trademark of Mattel. Phasewise is independent and
is not affiliated with, endorsed by, or sponsored by Mattel. Original card artwork
and procedural Web Audio are included. Outfit (Rodrigo Fuenzalida) and JetBrains
Mono (JetBrains) are distributed under the SIL Open Font License.
