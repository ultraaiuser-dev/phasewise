// Local test server only. This module is never imported by the production server.
import { createDeck } from "../../packages/shared/dist/index.js";

export function prepareTable(
  room,
  {
    players = 6,
    stage = "action",
    crowded = true,
    wildRule = true,
    fullRun = false,
  } = {},
) {
  const state = room.state;
  const deck = createDeck();
  const take = (predicate) => {
    const index = deck.findIndex(predicate);
    if (index < 0) throw new Error("Fixture exhausted the deck");
    return deck.splice(index, 1)[0];
  };
  const takeId = (id) => take((c) => c.id === id);
  const held = [takeId("red-2-1"), takeId("red-5-1")];
  const host = state.players[0];
  host.hand = held;
  state.players = Array.from({ length: players }, (_, index) => ({
    ...host,
    id: index === 0 ? host.id : `fixture-${index}`,
    name: index === 0 ? host.name : `Player ${index + 1} Longname`,
    seatIndex: index,
    isHost: index === 0,
    hand: index === 0 ? held : [],
    hasLaidDownPhase: crowded,
    phaseCompletedThisRound: crowded,
    phase: index === 1 ? 2 : 1,
  }));
  state.tableMelds = [];
  if (crowded) {
    const runCards = Array.from({ length: fullRun ? 12 : 4 }, (_, index) =>
      index === 1
        ? takeId("wild-1")
        : take((c) => c.type === "number" && c.value === index + 1),
    );
    state.tableMelds.push({
      id: "fixture-run",
      ownerId: state.players[1].id,
      type: "run",
      minRunValue: 1,
      maxRunValue: fullRun ? 12 : 4,
      cards: runCards.map((c, index) => ({
        cardId: c.id,
        representedValue: index + 1,
        representedColor: c.color,
      })),
    });
    for (let index = 0; index < players; index++) {
      const count = index === 1 ? 1 : 2;
      for (let group = 0; group < count; group++) {
        const value = ((index * 2 + group) % 12) + 1;
        const cards = Array.from({ length: 3 }, () =>
          take((c) => c.type === "number" && c.value === value),
        );
        state.tableMelds.push({
          id: `fixture-set-${index}-${group}`,
          type: "set",
          ownerId: state.players[index].id,
          targetNumber: value,
          cards: cards.map((c) => ({
            cardId: c.id,
            representedValue: value,
            representedColor: c.color,
          })),
        });
      }
    }
  }
  state.discardPile = [take((c) => c.type === "number")];
  for (const player of state.players)
    while (player.hand.length < 10) player.hand.push(deck.shift());
  state.drawPile = deck;
  state.status = "playing";
  state.currentTurnPlayerId = host.id;
  state.turnStage = stage;
  state.settings.allowRunWildMove = wildRule;
  state.roundNumber = 1;
  state.version += 1;
  state.actionLog = [
    {
      id: "fixture-ready",
      timestamp: Date.now(),
      text: "Prepared crowded table for browser verification.",
    },
  ];
  return room;
}
