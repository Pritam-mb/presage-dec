const { _electron } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");

const outDir = path.resolve("docs/post-shots");
const frameDir = path.join(os.tmpdir(), "obb_video_frames");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(frameDir, { recursive: true });

// Clear old frames
for (const f of fs.readdirSync(frameDir)) {
  try { fs.unlinkSync(path.join(frameDir, f)); } catch {}
}

async function burst(page, prefix, count, gapMs = 80, fn) {
  for (let i = 0; i < count; i++) {
    if (fn) await fn(i);
    await page.waitForTimeout(gapMs);
    await page.screenshot({
      path: path.join(frameDir, `${prefix}_${String(i).padStart(3, "0")}.jpg`),
      type: "jpeg",
      quality: 86,
      animations: "allow",
    });
  }
}

(async () => {
  const browser = await _electron.launch({
    args: ["."],
    env: { ...process.env, PRESAGE_API_KEY: "" },
  });
  try {
    const page = await browser.firstWindow();
    page.setDefaultTimeout(20000);
    await page.setViewportSize({ width: 1280, height: 720 });
    const shot = (name) =>
      page.screenshot({
        path: path.join(outDir, name),
        animations: "allow",
      });

    await page.goto(pathToFileURL(path.resolve("index.html")).href);
    await page.waitForTimeout(900);
    await shot("01-landing.png");
    console.log("Captured 01-landing.png");

    // 2. Camera Setup & Consent Dialog
    await page.locator("#camera").click({ force: true });
    await page.waitForTimeout(500);
    await shot("02-camera-setup.png");
    console.log("Captured 02-camera-setup.png");
    await page.locator("#cancel").click({ force: true });
    await page.waitForTimeout(400);

    // 3. Deck 04 Foundry Intro Card
    await page.locator("#factory-start").click({ force: true });
    await page.waitForSelector('[data-rig="factory3d"]', { timeout: 30000 });
    await page.waitForTimeout(1400);
    await shot("03-foundry-intro.png");
    console.log("Captured 03-foundry-intro.png");

    // 4. Begin Foundry (Paper & Ink + Follow cam) + record real roaming burst!
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(900);
    await page.keyboard.down("d");
    await burst(page, "foundry_walk", 18, 70);
    await page.keyboard.up("d");
    await shot("04-foundry-follow.png");
    console.log("Captured 04-foundry-follow.png + walk burst");

    // 5. Record Echo toward Valve A, commit, switch to Night Shift & burst Echo playback!
    await page.keyboard.press("r");
    await page.keyboard.down("s");
    await page.waitForTimeout(700);
    await page.keyboard.up("s");
    await page.keyboard.down("a");
    await page.waitForTimeout(500);
    await page.keyboard.up("a");
    await page.keyboard.press("r"); // commit Echo & rewind
    await page.keyboard.press("t"); // Night Shift dark mode
    await page.keyboard.press("v");
    await page.keyboard.press("v"); // Blueprint overview to show whole living factory
    await page.waitForTimeout(700);
    await burst(page, "night_echo", 20, 90);
    await shot("05-foundry-night-echo.png");
    console.log("Captured 05-foundry-night-echo.png + night echo burst");

    // 6. Paper Mode Blueprint Overview
    await page.keyboard.press("t");
    await page.waitForTimeout(500);
    await shot("06-foundry-blueprint.png");
    console.log("Captured 06-foundry-blueprint.png");

    // 7. 360 Orbit Camera behind Boiler
    await page.keyboard.press("v"); // back to Follow
    await page.waitForTimeout(600);
    await page.keyboard.down("l");
    await burst(page, "orbit", 16, 70);
    await page.keyboard.up("l");
    await shot("07-foundry-orbit.png");
    console.log("Captured 07-foundry-orbit.png + orbit burst");

    // 8. Auto Garage (2nd Floor)
    await page.locator("#factory-exit").click();
    await page.waitForTimeout(400);
    await page.locator("#factory-start").click({ force: true });
    await page.waitForTimeout(600);
    await page.locator('[data-scenario="vault"]').click();
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(800);
    await page.keyboard.press("v");
    await page.keyboard.press("v"); // Blueprint view
    await page.waitForTimeout(700);
    await shot("08-garage.png");
    console.log("Captured 08-garage.png");

    // 9. Windmill Farm (Barn Loft)
    await page.locator("#factory-exit").click();
    await page.waitForTimeout(400);
    await page.locator("#factory-start").click({ force: true });
    await page.waitForTimeout(600);
    await page.locator('[data-scenario="yard"]').click();
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(800);
    await page.keyboard.press("v");
    await page.keyboard.press("v");
    await page.waitForTimeout(700);
    await burst(page, "farm_spin", 12, 90);
    await shot("09-farm.png");
    console.log("Captured 09-farm.png + farm burst");

    // 10. 2v2 Custom Builder
    await page.locator("#factory-exit").click();
    await page.waitForTimeout(400);
    await page.locator("#factory-start").click({ force: true });
    await page.waitForTimeout(600);
    await page.locator('[data-scenario="sabotage"]').click();
    await page.locator("#sab-random").click();
    await page.locator("#sab-clue").fill("Find the key behind the red walls.");
    await page.waitForTimeout(350);
    await shot("10-builder-2v2.png");
    console.log("Captured 10-builder-2v2.png");

    // 11. Custom 2v2 Play
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(900);
    await page.keyboard.press("v");
    await page.keyboard.press("v");
    await page.waitForTimeout(800);
    await shot("11-custom-play.png");
    console.log("Captured 11-custom-play.png");

    console.log("ALL CAPTURES COMPLETE!");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
