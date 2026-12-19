const { _electron } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { join } = require("node:path");
const { tmpdir } = require("node:os");

(async () => {
  const browser = await _electron.launch({
    args: ["."],
    env: { ...process.env, PRESAGE_API_KEY: "" },
  });
  try {
    const page = await browser.firstWindow();
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.click("#ad-start");
    await page.waitForSelector('[data-rig="loaded"]');
    await page.click('[data-station="0"]');
    await page.click("#cover");
    await page.waitForTimeout(500);
    await page
      .locator("#model")
      .screenshot({ path: join(tmpdir(), "diag-model.png") });
    const gl = await page.evaluate(() => {
      const c = document.querySelector("#model");
      const ctx = c.getContext("webgl2") || c.getContext("webgl");
      return { w: c.width, h: c.height, ctx: !!ctx };
    });
    console.log(
      "MODEL:",
      JSON.stringify(gl),
      "errors:",
      errors.length ? errors : "none",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
