import { beforeEach, afterEach, expect, it } from "vitest";
import { ActionRequest, ActionRequestSchema } from "@phasewise/shared";
import { createServer } from "../server.js";

let server: ReturnType<typeof createServer>;
let roomId: string;
let playerId: string;
beforeEach(async () => {
  server = createServer();
  const room = await server.roomManager.createRoom("Host", "test");
  roomId = room.roomId!;
  playerId = room.playerId!;
});
afterEach(async () => {
  server.io.close();
});
const request = (): ActionRequest => ({
  actionId: crypto.randomUUID(),
  expectedVersion: 1,
  action: {
    type: "UPDATE_SETTINGS",
    settings: { shortGame: true, turnTimerSeconds: 0, allowRunWildMove: false },
  },
});
it("applies simultaneous duplicate requests once and returns the original result", async () => {
  const action = request();
  const [a, b] = await Promise.all([
    server.roomManager.submitAction(roomId, playerId, action),
    server.roomManager.submitAction(roomId, playerId, action),
  ]);
  expect(a.success).toBe(true);
  expect(b).toEqual(a);
  expect((await server.roomStore.get(roomId))!.state.version).toBe(2);
  expect(
    await server.roomManager.submitAction(roomId, playerId, action),
  ).toEqual(a);
});
it("rejects another stale request and reusing an ID for different content", async () => {
  const action = request();
  await server.roomManager.submitAction(roomId, playerId, action);
  expect(
    (await server.roomManager.submitAction(roomId, playerId, request())).code,
  ).toBe("STALE_STATE");
  expect(
    (
      await server.roomManager.submitAction(roomId, playerId, {
        ...action,
        action: { type: "DRAW_DECK" },
      })
    ).code,
  ).toBe("ACTION_ID_REUSED");
  expect((await server.roomStore.get(roomId))!.state.version).toBe(2);
});
it("serializes different mutations and keeps host authorization authoritative", async () => {
  const [a, b] = await Promise.all([
    server.roomManager.submitAction(roomId, playerId, request()),
    server.roomManager.submitAction(roomId, playerId, request()),
  ]);
  expect([a, b].filter((r) => r.success)).toHaveLength(1);
  const unauthorized = await server.roomManager.submitAction(roomId, "other", {
    ...request(),
    expectedVersion: 2,
  });
  expect(unauthorized.success).toBe(false);
  expect(unauthorized.error).toContain("host");
});
it("rejects unversioned payloads and client-forged automatic turns", () => {
  expect(
    ActionRequestSchema.safeParse({ action: { type: "DRAW_DECK" } }).success,
  ).toBe(false);
  expect(
    ActionRequestSchema.safeParse({
      ...request(),
      action: { type: "AUTO_PLAY_TURN" },
    }).success,
  ).toBe(false);
});

it("does not mark a restored session away when its old socket later disconnects", async () => {
  const room = (await server.roomStore.get(roomId))!;
  const token = Object.keys(room.sessions)[0];
  await server.roomManager.joinRoom(
    roomId,
    "Host",
    token,
    { id: "old", join() {} } as never,
    "test",
  );
  await server.roomManager.joinRoom(
    roomId,
    "Host",
    token,
    { id: "new", join() {} } as never,
    "test",
  );
  await server.roomManager.handleDisconnect("old");
  expect((await server.roomStore.get(roomId))!.state.players[0].isAway).toBe(
    false,
  );
});
