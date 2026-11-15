import { PublicPlayer } from "@phasewise/shared";

/** The reducer advances through players[], including after membership changes. */
export function viewerSeats(players: PublicPlayer[], viewerId: string) {
  const index = Math.max(
    0,
    players.findIndex((p) => p.id === viewerId),
  );
  return [...players.slice(index), ...players.slice(0, index)];
}

// Clockwise from bottom, keeping a clear center and all card faces upright.
export const seatSlots: Record<number, string[]> = {
  2: ["south", "north"],
  3: ["south", "north-west", "north-east"],
  4: ["south", "west", "north", "east"],
  5: ["south", "west", "north-west", "north-east", "east"],
  6: ["south", "west", "north-west", "north", "north-east", "east"],
};

export function nextEligiblePlayer(players: PublicPlayer[], currentId: string) {
  const index = players.findIndex((p) => p.id === currentId);
  for (let step = 1; step <= players.length; step++) {
    const candidate = players[(index + step) % players.length];
    if (candidate.skipTurns === 0) return candidate;
  }
  return players[(index + 1) % players.length];
}
