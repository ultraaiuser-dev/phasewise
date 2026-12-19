import { test, expect, Page } from "@playwright/test";

test("rapid Create clicks send one room request", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/rooms", async (route) => {
    requests++;
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.continue();
  });
  await page.goto("/");
  await page.getByLabel("Your Name", { exact: true }).fill("Fast clicks");
  await page
    .getByRole("button", { name: "Create Lobby" })
    .evaluate((button) => {
      (button as HTMLButtonElement).click();
      (button as HTMLButtonElement).click();
    });
  await expect(page.getByText("Game Lobby", { exact: true })).toBeVisible();
  expect(requests).toBe(1);
});

async function fixture(page: Page, options = {}) {
  const response = await page.request.post("/__test/rooms", { data: options });
  expect(response.ok()).toBe(true);
  const session = await response.json();
  await page.addInitScript(({ roomId, playerId, sessionToken }) => {
    localStorage.setItem("pw_room_id", roomId);
    localStorage.setItem("pw_player_id", playerId);
    localStorage.setItem("pw_session_token", sessionToken);
    localStorage.setItem("pw_player_name", "You");
    localStorage.setItem("pw_tour_suggested", "true");
    localStorage.setItem("pw_sound_enabled", "false");
  }, session);
  await page.goto("/");
  await expect(page.getByTestId("game-table")).toBeVisible();
}
test("landing preferences persist and layout responds to viewport until overridden", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Theme", { exact: true }).selectOption("playful");
  await page
    .getByRole("group", { name: "Table layout" })
    .getByRole("button", { name: "Table", exact: true })
    .click();
  await page.reload();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByLabel("Theme", { exact: true })).toHaveValue(
    "playful",
  );
  await expect(
    page.getByRole("button", { name: "Table", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await fixture(page, { players: 6 });
  await expect(page.getByTestId("game-table")).toHaveAttribute(
    "data-layout",
    "table",
  );
  await page
    .getByRole("button", { name: "Game settings and shortcuts" })
    .click();
  await page.getByRole("button", { name: "Auto", exact: true }).click();
  await page
    .getByRole("button", { name: "Close settings", exact: true })
    .click();
  await expect(page.getByTestId("game-table")).toHaveAttribute(
    "data-layout",
    "compact",
  );
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByTestId("game-table")).toHaveAttribute(
    "data-layout",
    "table",
  );
  expect(
    await page
      .locator(".player-station")
      .evaluateAll((elements) =>
        elements.map((el) => el.getAttribute("data-seat-order")),
      ),
  ).toEqual(["0", "1", "2", "3", "4", "5"]);
});

for (const layout of ["table", "compact"])
  test(`Wild replacement previews and repeats correctly in ${layout}`, async ({
    page,
  }) => {
    await page.addInitScript(
      (layout) => localStorage.setItem("pw_layout", layout),
      layout,
    );
    await fixture(page, { players: 4 });
    const run = page.getByTestId("meld-fixture-run");
    await expect(run).toHaveCount(1);
    for (const value of [2, 5]) {
      const hand = page.getByTestId("hand");
      const before = await hand.getByRole("button").count();
      await hand
        .locator(`[data-card-id="red-${value}-1"]`)
        .click({ position: { x: 8, y: 12 } });
      await run.click();
      const picker = page.getByTestId("hit-end-picker");
      await expect(picker).toContainText("Replace and move this Wild");
      await picker.getByRole("button", { name: /Right end/ }).click();
      await expect(hand.getByRole("button")).toHaveCount(before - 1);
      await expect(run.locator('[data-card-id="wild-1"]')).toHaveCount(1);
      await expect(run).toContainText(`Run 1–${value === 2 ? 5 : 6}`);
    }
  });

test("rapid draws with network latency consume exactly one card", async ({
  page,
  context,
}) => {
  await fixture(page, { players: 2, stage: "draw", crowded: false });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 250,
    downloadThroughput: 1250000,
    uploadThroughput: 1250000,
  });
  const before = await page.getByTestId("hand").getByRole("button").count();
  await page.getByTestId("draw-deck").evaluate((button) => {
    (button as HTMLButtonElement).click();
    (button as HTMLButtonElement).click();
  });
  await expect(page.getByTestId("hand").getByRole("button")).toHaveCount(
    before + 1,
  );
  await expect(page.getByTestId("draw-deck")).toBeDisabled();
  await expect(page.getByTestId("error-toast")).toHaveCount(0);
});

test("expanded long runs are readable once and full runs reject Wild movement", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await fixture(page, { players: 6, fullRun: true });
  await page
    .getByRole("button", { name: "Expand Player 2 Longname's melds" })
    .click();
  const run = page.getByTestId("meld-fixture-run");
  await expect(run).toHaveCount(1);
  await expect(run.locator("[data-card-id]")).toHaveCount(12);
  await page.getByRole("button", { name: "Close expanded melds" }).click();
  await page
    .getByTestId("hand")
    .locator('[data-card-id="red-2-1"]')
    .click({ position: { x: 8, y: 12 } });
  await run.click();
  await expect(page.getByTestId("hit-end-picker")).toHaveCount(0);
  await expect(page.getByTestId("error-toast")).toBeVisible();
});
