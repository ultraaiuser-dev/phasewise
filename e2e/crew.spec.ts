import {test, expect} from "@playwright/test";

test("character persists and is visible to friends in the lobby", async ({page,browser})=>{
  await page.goto("/");
  await page.screenshot({path:"outputs/crew-desktop.png"});
  await page.setViewportSize({width:360,height:640});
  await page.screenshot({path:"outputs/crew-phone.png"});
  const portrait=page.locator(".maker .portrait");
  for(const feature of ["Hair","Eyes","Expression","Face base"]){
    const old=await portrait.getAttribute("aria-label");
    await page.getByRole("button",{name:"Next "+feature}).click();
    await expect(portrait).not.toHaveAttribute("aria-label",old!);
  }
  await page.getByRole("button",{name:"Randomize character"}).click();
  const saved=await portrait.getAttribute("aria-label");
  await page.reload();
  await expect(portrait).toHaveAttribute("aria-label",saved!);
  await page.getByLabel("Your Name").fill("Nova");
  await page.getByText("Create Lobby").click();
  const code=await page.getByTestId("room-code").innerText();
  const guest=await browser.newPage();
  await guest.goto("/r/"+code);
  await guest.getByLabel("Your name").fill("Skye");
  await guest.getByText("Join the table").click();
  await expect(guest.locator(".crew-player").filter({hasText:"Nova"}).locator("svg.portrait")).toHaveAttribute("aria-label",saved!);
  await page.getByLabel("Next game").click();
  await page.getByText("Back to Phasewise").click();
  await expect(page.getByText("Start Game")).toBeEnabled();
  await page.screenshot({path:"outputs/crew-lobby-phone.png",fullPage:true});
  await page.setViewportSize({width:1280,height:800});
  await page.screenshot({path:"outputs/crew-lobby.png"});
  await guest.close();
});
