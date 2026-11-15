# Table experience implementation

## Baseline and sequence

The starting checkout passes 105 tests and ESLint. Server integration tests need
localhost networking. The application is an npm-workspace TypeScript monorepo:
shared rules are authoritative in both the server and offline practice, the
Express/Socket.IO server projects private hands, and React renders that projection.

Implementation order: shared Wild rule; acknowledged/deduplicated actions; client
feature organization and preferences; responsive seating and themes; browser QA;
deployment and migration documentation. Existing game scoring and deck privacy stay
intact. Generated browser artifacts belong in ignored `outputs/`, not documentation.

## Acceptance

- Two through six seats follow authoritative turn order clockwise around the viewer.
- Table and Compact are selectable before joining and during play, independently of
  all five themes. Auto uses Table at 768px wide / 600px high and Compact otherwise.
- One mutation can be pending at a time. Duplicate network requests apply once.
- A natural card can replace only the Wild at its value; that Wild moves to a legal
  end of the same run. The room setting is on for new rooms and practice.
- Selection, custom order, privacy, reconnect, guided tour, keyboard, reduced motion,
  scoring, and mobile controls retain their behavior.
- Unit/integration, lint, build, browser, simulation, and visual checks are recorded
  in `verification.md`; hosting/migration instructions are in `deployment.md`.

Detailed contracts and the final feature map are maintained in `architecture.md`.
