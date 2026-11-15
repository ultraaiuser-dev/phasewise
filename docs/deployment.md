# Hosting, custom domains, migration, and a home PC

Updated 15 November 2026. Provider interfaces and plans change; the official links
below are the source of truth. Commands run from the repository root unless noted.

## Understand what is deployed

Phasewise has two pieces: the React frontend and the long-running Node/Socket.IO
game server. The existing `.chatgpt.site` publishes `dist/` as a static frontend;
the production frontend configuration points to `https://phasewise-nv50.onrender.com`.
Offline practice works entirely in the browser. Online rooms require the server.

Buying a domain gives you an address, not hosting. You can attach that address to
Sites, Vercel, Render, or your own PC. A custom domain does not require leaving Sites.
Vercel Functions cannot act as this game's WebSocket server; use a persistent
backend alongside a static frontend. See [Vercel limits](https://vercel.com/docs/limits)
and [Render WebSockets](https://render.com/docs/websocket).

Room state and reconnect credentials live in server memory. Restarting, redeploying,
or moving the server loses active games. Finish games before deployment. Run one
server instance: multiple instances need a shared room store, coordination, and a
Socket.IO adapter, which this release does not implement. Browser localStorage is
per-origin: a new domain does not inherit a player's old saved session/preferences.

## Move from `.chatgpt.site` without losing the source

1. Keep a Git copy of the complete repository, including `package-lock.json`. Hosting
   output alone is insufficient to maintain the game. Save the current revision
   and a known-good frontend/server release for rollback. Do not export credentials.
2. Deploy the replacement backend and frontend using one of the routes below. Keep
   the original Site online during testing. Changing the frontend domain can reuse
   the existing backend; changing backend processes requires fresh rooms.
3. Set the new frontend's **build-time** `VITE_SERVER_URL` and the backend's
   **runtime** `ALLOWED_ORIGINS`. Temporarily allow both old and new frontend origins.
4. Verify from two devices and an incognito window: Create, Join, draw, discard,
   Wild movement, reconnect, a room-link refresh, scoring, and `/health` reporting
   `protocolVersion: 2`. Verify HTTPS and the WebSocket connection.
5. Change your custom domain's DNS to the replacement host using the exact records
   that host supplies. Wait for its validation/TLS status to succeed before sharing.
6. To retire the old public `.chatgpt.site` URL, use Sites sharing/access controls to
   restrict Phasewise to its owner. In Codex with Sites connected, request:
   **“Make the existing Phasewise Site accessible only to me; preserve its source.”**
   The native Sites operation is `update_site_access`, using Custom access and the
   owner alone. Confirm from a logged-out browser that the game is no longer public.
7. If you attached a purchased domain to Sites, remove that domain association after
   the replacement is working. Remove the old frontend origin from backend CORS.
8. Full erasure is separate from restricting access. The Sites tools available for
   this project do not expose project deletion; use a deletion control if offered
   by your Sites interface or ask product support for removal. Do not assume access
   restriction erases saved source/version history.

Deleting `.openai/hosting.json`, changing DNS, or deleting a local folder does **not**
unpublish the platform URL. Preserve that manifest until you have finished managing
the old Site. It is harmless when deploying the repository elsewhere. This guide
does not retire the current Site automatically.

## Route A: Vercel frontend plus Render backend

### Backend first

1. Push the source to a Git repository you control. Create a Render **Web Service**
   linked to it, with repository root as the working directory.
2. Set Build Command to:

   ```sh
   npm ci && npm run build -w packages/shared && npm run build -w packages/server
   ```

3. Set Start Command to `npm start`, health-check path to `/health`, and use Node 24
   LTS. Leave `PORT` to the provider; the server binds to `0.0.0.0` and reads it.
4. Set `ALLOWED_ORIGINS` to your frontend HTTPS origin. While migrating, comma-separate
   both origins. Keep `SERVE_CLIENT` unset/false for this split deployment.
5. Wait for the service to become healthy and record its HTTPS URL. Select a service
   plan appropriate to uninterrupted play; check current sleep/restart policies.

[Render's service guide](https://render.com/docs/web-services) describes Git-based
deployment and the required listening port. [Its custom-domain guide](https://render.com/docs/custom-domains)
covers DNS and certificates.

### Frontend

Import the same repository into Vercel. Use these explicit settings to build shared
code before Vite, avoiding stale/missing workspace output:

| Setting | Value |
| --- | --- |
| Root Directory | repository root |
| Framework | Other; explicit build/output settings below |
| Install Command | `npm ci` |
| Build Command | `npm run build -w packages/shared && npm run build -w packages/client` |
| Output Directory | `packages/client/dist` |
| Environment | `VITE_SERVER_URL=https://YOUR-BACKEND.onrender.com` |

The root `vercel.json` provides SPA rewrites so `/r/ABCDE` refreshes load the app.
Set the variable for Production and any Preview environment you intend to use.
`VITE_` variables are public browser configuration, never secrets. Rebuild after
changing them; server runtime settings cannot change an already-built frontend.
See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite).

### Purchased domain

For example, use `play.example.com` for Vercel and `api.example.com` for Render.
Add each hostname in the relevant provider's domain settings. At your registrar/DNS
provider, enter the exact CNAME/A/verification records displayed by that provider;
do not copy an old IP from a tutorial. Remove conflicting records for the hostname,
preserving unrelated mail records. Follow the provider's apex-domain guidance if
using `example.com` itself. Wait for domain verification and HTTPS issuance.

Then rebuild the frontend with `VITE_SERVER_URL=https://api.example.com` and set
backend `ALLOWED_ORIGINS=https://play.example.com`. An HTTPS page must connect to an
HTTPS backend. [Vercel domain setup](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
explains provider-specific records and validation.

## Route B: one persistent host for frontend and server

Render, a container/VPS host, or another platform with long-lived Node processes
and WebSocket support can serve both pieces. Use this configuration:

| Setting | Value |
| --- | --- |
| Install | `npm ci` |
| Build | `npm run build:selfhost` |
| Start | `npm start` |
| Runtime | `SERVE_CLIENT=true`, `ALLOWED_ORIGINS=https://YOUR-APP-HOSTNAME` |
| Health check | `/health` |

`build:selfhost` overrides the production backend URL with an empty value so the
browser uses its own origin. The Node server serves the built frontend and SPA
room routes when `SERVE_CLIENT=true`. Add your purchased domain to this host and
apply its DNS records. If changing hostname with this same-origin build, no public
backend URL is baked into the client; update allowed origins instead.

An alternative static host (such as Netlify or Cloudflare Pages) can serve
`packages/client/dist`, but it still needs Route A's external persistent server
and that host's SPA fallback configuration. This project is an Express server,
not a Cloudflare Worker; do not upload its Node server bundle as a Worker.

## Route C: self-host on your own PC

### Suggested hardware

These are engineering starting estimates for a small friends/family deployment,
not measured capacity guarantees. No GPU is needed; the server handles game state,
not video rendering or AI inference. Load-test your actual PC and internet before
advertising capacity or hosting many rooms.

| Use | Suggested specification |
| --- | --- |
| Small dedicated Linux host | 2 modern CPU cores, 2 GB RAM, 5 GB free SSD space for source/build/dependencies |
| Comfortable always-on host | 4 cores, 4 GB RAM, 10–20 GB free SSD, wired Ethernet |
| Windows + Docker Desktop/WSL2 + normal PC use | 4 cores, 8 GB total RAM minimum starting point; 16 GB is more comfortable |
| Internet | Stable broadband; start with 10 Mbps upload, test latency and actual usage; availability matters more than raw speed for a small group |

A modern mini PC or spare laptop is suitable for a small group. Keep it powered,
disable sleep during hosting, enable startup on boot, and consider a UPS. Building
and running browsers/Docker needs more RAM than running the server alone. Watch
process memory, CPU, event-loop delay, network traffic, and reconnect frequency.
There is no benchmark-backed concurrent-room limit in this release.

### LAN-only: Node, no domain required

Install Git and supported Node 24 LTS, clone the repository, and run:

```powershell
npm ci
npm run build:selfhost
$env:SERVE_CLIENT = 'true'
$env:PORT = '3001'
$env:ALLOWED_ORIGINS = 'http://192.168.1.50:3001'
npm start
```

Replace `192.168.1.50` with the PC's LAN IPv4 address (`ipconfig` on Windows).
Reserve that address in the router. Permit inbound TCP 3001 on the **private/LAN**
Windows Firewall profile. Devices on the same Wi-Fi open `http://192.168.1.50:3001`.
For Bash, use `export SERVE_CLIENT=true`, etc. Root/package `.env` files are not
automatically loaded by this server; either set environment variables or use Node's
`--env-file` option with a private deployment environment file.

### Public internet: Docker + purchased domain + HTTPS

Install Docker Engine/Compose on Linux or Docker Desktop with WSL2 on Windows.
The included Dockerfile builds both pieces; the runner uses a non-root Node user.

1. Point `play.example.com` to your public IP. Reserve the host's LAN IP.
2. In the router, forward TCP 80 and 443 to the host; allow those ports in the host
   firewall. Do not expose Node's 3001 directly to the internet. Check whether the
   ISP blocks inbound ports or uses CGNAT. Dynamic public IPs need a DNS updater.
3. Copy `deploy/.env.example` to `deploy/.env`; set `PHASEWISE_DOMAIN=play.example.com`.
4. From the repository root run:

   ```sh
   docker compose --env-file deploy/.env -f deploy/compose.yaml up -d --build
   docker compose --env-file deploy/.env -f deploy/compose.yaml logs -f --tail=100
   ```

5. Open `https://play.example.com/health`, then play from a phone on **mobile data**
   to test outside the home network. Caddy proxies HTTP/WebSockets and obtains
   certificates when DNS and public reachability are correct.
6. Update by fetching reviewed source and rerunning `up -d --build` between games.
   Container restarts still lose active rooms. Do not run `down -v` unless you mean
   to remove certificate/config volumes. Keep your domain, source, and config backed up.

The compose stack exposes only Caddy publicly. `TRUST_PROXY_HOPS=1` is correct for
this single-proxy topology; change it only when you understand another proxy layer.
[Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)
supports WebSocket upgrades; [automatic HTTPS](https://caddyserver.com/docs/automatic-https)
documents DNS/firewall prerequisites.

### CGNAT or no port forwarding: tunnel option

A Cloudflare Tunnel can publish the same-origin local service through outbound
connections. Add your domain to Cloudflare, install `cloudflared` on the PC, create
a tunnel, and map `play.example.com` to `http://localhost:3001`. Run the Node service
as above with `SERVE_CLIENT=true` and the public HTTPS allowed origin. Install the
tunnel and game process as services so they restart after reboot. Keep tunnel
tokens outside the repository. No inbound 3001/80/443 forwarding is required for
this route. The PC and tunnel must still remain running.

Follow the current [Tunnel setup guide](https://developers.cloudflare.com/tunnel/get-started/)
and [routing reference](https://developers.cloudflare.com/tunnel/concepts/routing/).
Provider policies and connection limits apply. Configure trusted proxy handling
for the actual topology instead of copying the compose hop count blindly.

### Run without Docker as a service

On Linux, place the checkout at `/opt/phasewise`, create an unprivileged `phasewise`
OS user, build with `npm run build:selfhost`, and use a systemd service with:

```ini
[Unit]
Description=Phasewise
After=network-online.target
Wants=network-online.target
[Service]
User=phasewise
WorkingDirectory=/opt/phasewise
Environment=NODE_ENV=production
Environment=SERVE_CLIENT=true
Environment=PORT=3001
Environment=ALLOWED_ORIGINS=https://play.example.com
ExecStart=/usr/bin/node /opt/phasewise/packages/server/dist/index.js
Restart=on-failure
[Install]
WantedBy=multi-user.target
```

Confirm the real Node path with `command -v node`; install the service in
`/etc/systemd/system/phasewise.service`, then run `systemctl daemon-reload` and
`systemctl enable --now phasewise`. Put Caddy in front or use the tunnel route.
On Windows, use Task Scheduler to run Node at startup with the working directory
set to the checkout and environment configured; choose restart-on-failure settings
and test after a real reboot. Prefer a managed service/container over leaving a
terminal open for unattended hosting.

## Troubleshooting and rollback

| Symptom | Check |
| --- | --- |
| Frontend loads, rooms fail | Backend `/health`, `protocolVersion`, VITE build URL, CORS origin, HTTPS/WSS, host sleep |
| Refreshing `/r/CODE` returns 404 | SPA rewrite, or `SERVE_CLIENT=true` with built client present |
| Local tests connect to Render | Use `npm run test:e2e`; its prebuild overrides the production URL with same-origin mode |
| Public domain works only at home | Test mobile data; check DNS, CGNAT, firewall, port forwarding and tunnel logs |
| Room vanishes after update | In-memory state restarted; start a fresh room |
| New frontend says refresh/update service | Deploy matching frontend/server protocol together; refresh old tabs |

Rollback both frontend and backend to the same known-good revision and rebuild with
the correct endpoint. Restore DNS only if necessary, keeping the previous host
available during propagation. A rollback restores application code, not erased
in-memory games. Avoid logging session tokens or full private game snapshots.

## References and validation boundary

The commands and configuration above match this repository. Builds, local tests,
and deployment verification are recorded separately in [verification](verification.md).
External migrations and home-router changes are instructions, not actions performed
by this update. Hardware estimates require real-device/load validation.
[Node release lifecycle](https://nodejs.org/en/about/previous-releases) is the
reference for choosing a supported runtime; use a tested LTS rather than the old
Node 20 image previously present in this project.
