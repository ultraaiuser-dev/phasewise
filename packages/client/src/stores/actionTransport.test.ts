// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  createTutorialState,
  projectStateForPlayer,
  ActionRequest,
  ActionResult,
} from "@phasewise/shared";
import { useGameStore } from "./gameStore.js";
import { newActionId } from "./actionTransport.js";

let sent: {
  event: string;
  request: ActionRequest;
  ack: (result: ActionResult) => void;
}[];
beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  const state = projectStateForPlayer(createTutorialState(), "human-1");
  useGameStore.setState({
    mode: "playing",
    playerId: "human-1",
    gameState: state,
    botBusy: false,
    pendingAction: null,
    selectedCardIds: [state.myHand[0].id],
    layDownModalOpen: true,
    socket: {
      connected: true,
      emit: (
        event: string,
        request: ActionRequest,
        ack: (result: ActionResult) => void,
      ) => sent.push({ event, request, ack }),
    } as never,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  useGameStore.setState({ socket: null, pendingAction: null });
  vi.clearAllTimers();
  vi.useRealTimers();
});
it("can identify requests on a LAN HTTP origin without randomUUID", () => {
  vi.stubGlobal("crypto", {});
  const first = newActionId();
  expect(first.length).toBeGreaterThan(0);
  expect(newActionId()).not.toBe(first);
});
it("synchronously suppresses repeated inputs until acceptance and matching state", () => {
  const store = useGameStore.getState();
  store.drawDeck();
  store.drawDeck();
  store.discardCard("anything");
  expect(sent).toHaveLength(1);
  const version = store.gameState!.version + 1;
  sent[0].ack({ actionId: sent[0].request.actionId, success: true, version });
  expect(useGameStore.getState().pendingAction).not.toBeNull();
  useGameStore.getState().receiveState({ ...store.gameState!, version });
  expect(useGameStore.getState().pendingAction).toBeNull();
});
it("handles snapshot before acknowledgement", () => {
  const store = useGameStore.getState();
  store.drawDeck();
  const version = store.gameState!.version + 1;
  store.receiveState({ ...store.gameState!, version });
  expect(useGameStore.getState().pendingAction).not.toBeNull();
  sent[0].ack({ actionId: sent[0].request.actionId, success: true, version });
  expect(useGameStore.getState().pendingAction).toBeNull();
});
it("preserves selection and builder on rejection", () => {
  const store = useGameStore.getState();
  store.layDownPhase([]);
  sent[0].ack({
    actionId: sent[0].request.actionId,
    success: false,
    version: store.gameState!.version,
    error: "Rejected",
  });
  expect(useGameStore.getState().selectedCardIds).toEqual(
    store.selectedCardIds,
  );
  expect(useGameStore.getState().layDownModalOpen).toBe(true);
  expect(useGameStore.getState().pendingAction).toBeNull();
});
it("resynchronizes a timed-out action without replaying it", () => {
  const store = useGameStore.getState();
  store.drawDeck();
  vi.advanceTimersByTime(5000);
  expect(sent.map((s) => s.event)).toEqual(["SUBMIT_ACTION", "REQUEST_RESYNC"]);
  expect(useGameStore.getState().pendingAction?.resynchronizing).toBe(true);
  store.receiveState(store.gameState!);
  expect(useGameStore.getState().pendingAction).toBeNull();
});
it("does not queue gameplay while disconnected or accept older snapshots", () => {
  const store = useGameStore.getState();
  useGameStore.setState({ socket: { connected: false } as never });
  store.drawDeck();
  expect(sent).toHaveLength(0);
  store.receiveState({
    ...store.gameState!,
    version: store.gameState!.version - 1,
  });
  expect(useGameStore.getState().gameState!.version).toBe(
    store.gameState!.version,
  );
});
