import { expect, it } from "vitest";
import { createTutorialState, projectStateForPlayer } from "@phasewise/shared";
import { viewerSeats, seatSlots, nextEligiblePlayer } from "./seating.js";

it("rotates every two-to-six-player order around each viewer without sorting seats", () => {
  const original = projectStateForPlayer(createTutorialState(), "human-1")
    .players[0];
  for (let count = 2; count <= 6; count++) {
    const players = Array.from({ length: count }, (_, i) => ({
      ...original,
      id: `p${i}`,
      seatIndex: count - i,
    }));
    for (let viewer = 0; viewer < count; viewer++) {
      expect(viewerSeats(players, `p${viewer}`).map((p) => p.id)).toEqual(
        Array.from({ length: count }, (_, i) => `p${(viewer + i) % count}`),
      );
    }
    expect(seatSlots[count]).toHaveLength(count);
    expect(new Set(seatSlots[count]).size).toBe(count);
  }
});
it("shows the next eligible player, including a two-player Skip returning to the actor", () => {
  const players = projectStateForPlayer(
    createTutorialState(),
    "human-1",
  ).players.slice(0, 2);
  players[1].skipTurns = 1;
  expect(nextEligiblePlayer(players, players[0].id)?.id).toBe(players[0].id);
});
