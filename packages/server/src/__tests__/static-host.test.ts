import { afterAll, beforeAll, expect, it } from "vitest";
import { AddressInfo } from "node:net";
import { createServer } from "../server.js";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
let server: ReturnType<typeof createServer>;
let origin: string;
let clientDirectory: string;
beforeAll(async () => {
  const previous = process.env.SERVE_CLIENT;
  process.env.SERVE_CLIENT = "true";
  clientDirectory = mkdtempSync(path.join(tmpdir(), "phasewise-static-"));
  writeFileSync(
    path.join(clientDirectory, "index.html"),
    '<!doctype html><div id="root"></div>',
  );
  try {
    server = createServer({ clientDirectory });
  } finally {
    if (previous === undefined) delete process.env.SERVE_CLIENT;
    else process.env.SERVE_CLIENT = previous;
  }
  await new Promise<void>((resolve) =>
    server.httpServer.listen(0, "127.0.0.1", resolve),
  );
  origin = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
});
afterAll(async () => {
  server.io.close();
  if (path.dirname(clientDirectory) !== path.resolve(tmpdir()))
    throw new Error("Unexpected temporary directory");
  rmSync(clientDirectory, { recursive: true });
});
it("serves the production client for room URLs and reports protocol 2", async () => {
  const page = await fetch(`${origin}/r/ABCDE`);
  expect(page.status).toBe(200);
  expect(await page.text()).toContain('<div id="root">');
  expect((await (await fetch(`${origin}/health`)).json()).protocolVersion).toBe(
    2,
  );
});
it("does not ship fixture endpoints and never rewrites unknown API routes to HTML", async () => {
  expect(
    (await fetch(`${origin}/__test/rooms`, { method: "POST" })).status,
  ).toBe(404);
  expect((await fetch(`${origin}/api/missing`)).status).toBe(404);
});
