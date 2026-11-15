// One origin for browser tests: actual Socket.IO server plus built client.
import express from "express";
import path from "node:path";
import { createServer } from "../packages/server/dist/server.js";
import { prepareTable } from "../e2e/fixtures/tableState.mjs";
const { app, httpServer, roomManager, roomStore } = createServer();
// Deterministic fixtures exist only on this localhost test harness.
app.post("/__test/rooms", async (req, res) => {
  try {
    roomManager.resetLimiters();
    const created = await roomManager.createRoom("You", "fixture");
    const room = await roomStore.get(created.roomId);
    await roomStore.set(created.roomId, prepareTable(room, req.body));
    res.json(created);
  } catch (error) {
    res.status(400).json({ error: String(error) });
  }
});
app.use(express.static(path.resolve("packages/client/dist")));
app.get("*", (_req, res) =>
  res.sendFile(path.resolve("packages/client/dist/index.html")),
);
httpServer.listen(5180, "127.0.0.1", () =>
  console.log("Browser test server http://127.0.0.1:5180"),
);
