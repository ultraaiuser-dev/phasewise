import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({ args: ["--no-proxy-server"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const response = await page.request.post("http://127.0.0.1:5180/__test/rooms", {
  data: { players: 6, stage: "draw", crowded: false },
});
const session = await response.json();
await page.addInitScript((session) => {
  for (const [key, value] of Object.entries({
    pw_room_id: session.roomId,
    pw_player_id: session.playerId,
    pw_session_token: session.sessionToken,
    pw_player_name: "You",
    pw_tour_suggested: "true",
    pw_sound_enabled: "false",
    pw_assist_mode: "false",
  }))
    localStorage.setItem(key, value);
}, session);
await page.goto("http://127.0.0.1:5180");
await page.getByTestId("game-table").waitFor();
const started = performance.now();
await page.waitForFunction(
  () => !document.querySelector('[data-testid="card-travel"]'),
);
const remainingDealMs = performance.now() - started;
const selectionSamples = await page
  .getByTestId("hand")
  .getByRole("button")
  .first()
  .evaluate(async (card) => {
    const samples = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      card.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      samples.push(performance.now() - start);
    }
    return samples;
  });
selectionSamples.sort((a, b) => a - b);
const result = {
  browser: await browser.version(),
  viewport: "1280x800",
  players: 6,
  samples: selectionSamples.length,
  selectionFeedbackP95Ms:
    selectionSamples[Math.ceil(selectionSamples.length * 0.95) - 1],
  selectionFeedbackMaxMs: Math.max(...selectionSamples),
  dealRemainingAfterVisibleMs: remainingDealMs,
  note: "Local automated Chromium samples; not physical-phone FPS or network latency benchmarks.",
};
await fs.mkdir("outputs", { recursive: true });
await fs.writeFile("outputs/performance.json", JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
await browser.close();
if (result.selectionFeedbackP95Ms > 100 || remainingDealMs > 800)
  process.exitCode = 1;
