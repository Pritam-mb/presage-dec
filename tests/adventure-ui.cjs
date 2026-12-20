const { _electron } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const assert = require("node:assert/strict");

(async () => {
  const browser = await _electron.launch({
    args: ["."],
    env: { ...process.env, PRESAGE_API_KEY: "" },
  });
  try {
    const page = await browser.firstWindow();
    page.setDefaultTimeout(9000);
    const shot = async (name) =>
      page.screenshot({
        animations: "disabled",
        path: path.join(require("node:os").tmpdir(), "obb-" + name + ".png"),
      });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1200));
    await page.goto(pathToFileURL(path.resolve("index.html")).href);
    const click = (id) => page.locator("#" + id).click({ force: true });
    const run = async (ms) => {
      for (let n = 0; n < ms; n += 80)
        await page.clock.fastForward(Math.min(80, ms - n));
    };
    async function visit(i) {
      // Select a station with the keyboard even when outside the camera viewport.
      await page.locator('[data-station="' + i + '"]').focus();
      await page.keyboard.press("Enter");
      await run(3600);
    }
    async function collect(i) {
      await visit(i);
      await click("cover");
      for (let k = 0; k < 4; k++) await click("rotate");
      await page.locator("#model-time").fill("1000");
      await click("sample-clue");
      assert(
        !/Inspect behind/.test(await page.locator("#clue-result").innerText()),
      );
      await click("leave-model");
    }
    await click("ad-start");
    await run(1500);
    await page.waitForSelector('#ad-stage .paper-scene');
    await shot("fracture");
    for (const i of [0, 1, 2]) await collect(i);
    await visit(3);
    await click("ad-back");
    await run(6500);
    await visit(0);
    await click("commit-fix");
    await click("ad-forward");
    await run(6500);
    assert.equal(await page.locator("#chapter-title").innerText(), "The Echo");
    await click("record-echo");
    await visit(4);
    await click("ad-forward");
    await run(3500);
    await click("ad-pause");
    await click("record-echo");
    await click("ad-back");
    await run(3600);
    await collect(6);
    await click("ad-forward");
    await run(1500);
    await click("ad-pause");
    await visit(5);
    await click("ad-forward");
    await run(1800);
    assert.match(await page.innerText("#ad-instructions"), /Lift 50%/);
    await shot("lift");
    await click("press");
    await click("ad-back");
    await run(2200);
    assert.match(await page.innerText("#ad-instructions"), /Press 0%/);
    await click("ad-forward");
    await run(1400);
    assert.equal(
      await page.locator("#chapter-title").innerText(),
      "The Paradox",
    );
    await visit(4);
    await shot("core");
    await collect(6);
    await visit(6);
    await click("route-relief");
    await visit(7);
    await click("climb");
    await click("interact");
    await click("ad-forward");
    await run(6500);
    assert.equal(await page.locator("#histories figure").count(), 3);
    await shot("finale");
    await click("ad-restart");
    assert.equal(await page.locator("#ad-book li").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: keyboard investigation, three clues, component, Echo, routed rescue, synchronized finale, restart",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
