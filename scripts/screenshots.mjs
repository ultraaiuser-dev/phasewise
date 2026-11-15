import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({ args: ["--no-proxy-server"] });
await fs.mkdir("outputs/screenshots", { recursive: true });
const issues = [],
  results = [];
const viewports = [
  [360, 640],
  [640, 360],
  [768, 1024],
  [1280, 800],
  [1920, 1080],
];
for (const [width, height] of viewports) {
  for (const players of [2, 3, 4, 5, 6])
    for (const theme of ["dark", "light", "high-contrast", "modern", "playful"])
      for (const layout of ["table", "compact"]) {
        const page = await browser.newPage({
          viewport: { width, height },
          reducedMotion: "reduce",
        });
        page.on("pageerror", (error) =>
          issues.push({
            width,
            height,
            players,
            theme,
            layout,
            error: error.message,
          }),
        );
        const response = await page.request.post(
          "http://127.0.0.1:5180/__test/rooms",
          { data: { players } },
        );
        const session = await response.json();
        await page.addInitScript(
          ({ session, theme, layout }) => {
            for (const [key, value] of Object.entries({
              pw_theme: theme,
              pw_layout: layout,
              pw_room_id: session.roomId,
              pw_player_id: session.playerId,
              pw_session_token: session.sessionToken,
              pw_player_name: "You",
              pw_tour_suggested: "true",
              pw_sound_enabled: "false",
            }))
              localStorage.setItem(key, value);
          },
          { session, theme, layout },
        );
        await page.goto("http://127.0.0.1:5180");
        await page.getByTestId("game-table").waitFor();
        const geometry = await page.evaluate(() => {
          const box = (selector) =>
            document.querySelector(selector)?.getBoundingClientRect().toJSON();
          const melds = [...document.querySelectorAll(".meld-group")].map(
            (el) => el.getAttribute("data-testid"),
          );
          return {
            width: document.documentElement.scrollWidth,
            height: document.documentElement.scrollHeight,
            piles: box(".piles"),
            header: box(".table-header"),
            footer: box(".player-area"),
            clippedSeats: [...document.querySelectorAll(".seat")].filter(
              (el) => {
                const r = el.getBoundingClientRect(),
                  a = document
                    .querySelector(".table-arena")
                    .getBoundingClientRect();
                return r.top < a.top || r.bottom > a.bottom + 1;
              },
            ).length,
            pilesBlocked: (() => {
              const el = document.querySelector('[data-testid="draw-deck"]'),
                r = el.getBoundingClientRect();
              return (
                document
                  .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                  ?.closest('[data-testid="draw-deck"]') !== el
              );
            })(),
            duplicateMelds: melds.length !== new Set(melds).size,
            seatCount: document.querySelectorAll(".player-station").length,
            activeSeats: document.querySelectorAll('.seat[aria-current="step"]')
              .length,
            blockedActions: [
              ...document.querySelectorAll(".action-bar button"),
            ].some((el) => {
              const r = el.getBoundingClientRect();
              return r.bottom > innerHeight || r.right > innerWidth;
            }),
          };
        });
        const filename = `${width}x${height}-${players}p-${theme}-${layout}.png`;
        if (
          geometry.width > width ||
          geometry.height > height ||
          geometry.piles.y < geometry.header.bottom ||
          geometry.duplicateMelds ||
          geometry.seatCount !== players ||
          geometry.activeSeats !== 1 ||
          geometry.blockedActions ||
          (layout === "table" &&
            width >= 1000 &&
            height >= 800 &&
            (geometry.clippedSeats > 0 || geometry.pilesBlocked))
        )
          issues.push({ filename, ...geometry });
        results.push({ filename, ...geometry });
        // Curate all six-player themes/layouts and representative player counts on desktop.
        if (
          players === 6 ||
          (width === 1280 && theme === "modern" && layout === "table")
        )
          await page.screenshot({ path: `outputs/screenshots/${filename}` });
        await page.close();
      }
  console.log(`Verified ${width}x${height}`);
}
await fs.writeFile(
  "outputs/screenshots/geometry.json",
  JSON.stringify({ checked: results.length, issues, results }, null, 2),
);
console.log(JSON.stringify({ checked: results.length, issues: issues.length }));
await browser.close();
if (issues.length) process.exitCode = 1;
