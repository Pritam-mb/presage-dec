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
    page.setDefaultTimeout(12000);
    await page.setViewportSize({ width: 1280, height: 760 });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto(pathToFileURL(path.resolve("index.html")).href);
    await page.locator("#factory-start").click();
    await page.waitForSelector('[data-rig="factory3d"]');

    // Dismiss intro card and roam east across the big factory in default FOLLOW camera!
    await page.waitForTimeout(700);
    await page.locator("#factory-begin").click();
    await page.waitForTimeout(800);
    await page.keyboard.down("d");
    await page.waitForTimeout(1600);
    await page.keyboard.up("d");
    await page.waitForTimeout(400);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-follow.png"),
      animations: "allow",
    });

    // Switch to close HERO SHOULDER camera (V)!
    await page.keyboard.press("v");
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-shoulder.png"),
      animations: "allow",
    });

    // Switch to wide BLUEPRINT OVERVIEW camera (V) + toggle Map!
    await page.keyboard.press("v");
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-blueprint.png"),
      animations: "allow",
    });

    // Back to Follow camera in Night Shift dark mode!
    await page.keyboard.press("v");
    await page.keyboard.press("t");
    await page.waitForTimeout(850);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-follow-night.png"),
      animations: "allow",
    });

    assert.deepEqual(errors, []);
    console.log("PASS: Deck 04 roaming 40x24m factory (Follow, Shoulder, Blueprint, Night Shift), zero errors");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
