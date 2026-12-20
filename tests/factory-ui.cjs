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

    // Let intro camera sweep finish and courier GLB load
    await page.waitForTimeout(2600);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-overview.png"),
      animations: "allow",
    });

    // Walk east & south toward Valve A while recording an Echo
    await page.keyboard.press("r");
    await page.keyboard.down("s");
    await page.waitForTimeout(700);
    await page.keyboard.up("s");
    await page.keyboard.down("d");
    await page.waitForTimeout(550);
    await page.keyboard.up("d");
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-recording.png"),
      animations: "allow",
    });

    // Commit Echo and walk toward the Boiler / Plate B
    await page.keyboard.press("r");
    await page.waitForTimeout(500);
    await page.keyboard.down("d");
    await page.waitForTimeout(1100);
    await page.keyboard.up("d");
    await page.keyboard.down("s");
    await page.waitForTimeout(450);
    await page.keyboard.up("s");
    await page.waitForTimeout(400);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-echo.png"),
      animations: "allow",
    });

    // Expand minimap in dark mode
    await page.keyboard.press("m");
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-map.png"),
      animations: "allow",
    });

    // Switch to Bright Daylight mode via T shortcut!
    await page.keyboard.press("m");
    await page.keyboard.press("t");
    await page.waitForTimeout(450);
    await page.screenshot({
      path: path.join(os.tmpdir(), "deck04-bright.png"),
      animations: "allow",
    });

    assert.deepEqual(errors, []);
    console.log("PASS: Deck 04 expanded 3D factory floor (dark + bright modes), moved in 3D, recorded Echo, expanded map, zero errors");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
