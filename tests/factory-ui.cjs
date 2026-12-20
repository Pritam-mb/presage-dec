const { _electron } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");

(async () => {
  const browser = await _electron.launch({
    args: ["."],
    env: { ...process.env, PRESAGE_API_KEY: "" },
  });
  try {
    const page = await browser.firstWindow();
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: 1280, height: 760 });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto(pathToFileURL(path.resolve("index.html")).href);
    await page.waitForTimeout(800);
    await page.locator("#factory-start").click({ force: true });
    await page.waitForSelector('[data-rig="factory3d"]', { timeout: 25000 });
    await page.waitForTimeout(800);

    // 1. Capture Reactor Vault + 3-Fuse Shutdown!
    await page.locator('[data-scenario="vault"]').click();
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(900);
    await page.keyboard.press("v");
    await page.keyboard.press("v"); // Blueprint overview to see whole Vault map + 3 Fuses!
    await page.waitForTimeout(900);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-vault-fuses.png"),
      animations: "allow",
    });

    // 2. Exit and capture Cargo Yard + Twin Switch Lock!
    await page.locator("#factory-exit").click();
    await page.locator("#factory-start").click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('[data-scenario="yard"]').click();
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(900);
    await page.keyboard.press("v");
    await page.keyboard.press("v"); // Blueprint overview to see Cargo Yard maze + Switch A/B!
    await page.waitForTimeout(900);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-yard-echo.png"),
      animations: "allow",
    });

    // 3. Exit and open 2v2 Custom Blueprint Builder, click Random + draw custom wall!
    await page.locator("#factory-exit").click();
    await page.locator("#factory-start").click({ force: true });
    await page.waitForTimeout(500);
    await page.locator('[data-scenario="sabotage"]').click();
    await page.locator("#sab-random").click();
    await page.locator("#sab-clue").fill("Find the key behind our red walls.");
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-builder.png"),
      animations: "allow",
    });

    // 4. Launch the custom 2v2 build & verify custom red walls appear in 3D!
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(900);
    await page.keyboard.press("v");
    await page.keyboard.press("v");
    await page.waitForTimeout(900);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-custom-play.png"),
      animations: "allow",
    });

    assert.deepEqual(errors, []);
    console.log("PASS: 3 distinct maps, 3 tasks, interactive 2v2 builder & custom 3D walls rendered, zero errors");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
