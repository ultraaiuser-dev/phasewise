# Release notes — 15 November 2026

- Added clockwise Table seating, an adaptive Compact alternative, and saved layout
  controls before joining and during play. Melds appear once under their owner,
  with dense Table previews and an accessible full-card expansion dialog.
- Added Modern and Playful themes alongside the existing three choices. Replaced
  global color overrides with semantic surfaces and grouped stylesheets.
- Added guarded, acknowledged actions, authoritative version checks, bounded
  deduplication and serialized room writes. Repeated Create clicks are guarded.
  Delayed responses resynchronize instead of replaying uncertain moves. Old open
  clients receive a refresh-required message. Network protocol revision is 2.
- Added the optional same-run Wild-moving house rule. New rooms/practice enable
  it; older state without the setting preserves its previous rules. Hints and bots
  use the same explicit legal options as the UI and server.
- Shortened cosmetic selection/card travel and six-player dealing. Added focused
  subscriptions and memoized advice. Preserved reduced motion and guided learning.
- Fixed a reconnect race where an old socket could mark a restored session away.
  Request IDs also work on LAN HTTP origins without `crypto.randomUUID`.
- Grouped gameplay/settings by feature, separated styles, archived historical
  screenshots, and directed generated evidence to ignored `outputs/`.
- Added same-origin Node hosting, a Node 24 Docker image, optional Compose/Caddy
  examples, and migration/custom-domain/PC-hosting documentation.

Frontend and backend must be released together. Active rooms remain in memory and
are lost on server restart. No database migration is needed. This release does not
add account registration, persistent rooms, multi-instance hosting, or a guaranteed
concurrent-room capacity.
