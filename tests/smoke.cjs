const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { _electron } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const app = await _electron.launch({
    args: ["."],
    env: { ...process.env, PRESAGE_API_KEY: "" },
  });
  try {
    const p = await app.firstWindow();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const wait = async (s) =>
      p.getByText(s, { exact: true }).first().waitFor({ timeout: 10000 });
    const press = async () => p.keyboard.press("Space");
    await wait("Rewind the collapse.");
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: join(tmpdir(), "obb.png") });
    assert(await p.evaluate(() => !!window.__smartspectraBridge));
    // Observe only oscillators scheduled by the game. No microphone access.
    await p.evaluate(() => {
      window.tones = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.tones++;
        return start.apply(this, args);
      };
    });
    await p.click("#courier");
    assert.equal(await p.evaluate(() => window.tones), 2);
    await p.click("#sound");
    assert.equal(await p.textContent("#sound"), "Sound off");
    await p.click("#courier");
    assert.equal(await p.evaluate(() => window.tones), 2);
    await p.click("#sound");
    await p.click("#camera");
    await p.click("#start");
    await wait("Enter your Presage API key, then choose Allow camera");
    await p.click("#cancel");
    await p.click("#action");
    await wait("Secure the loose pin.");
    await p.screenshot({ path: join(tmpdir(), "fork.png") });
    await p.keyboard.press("ArrowRight");
    await wait("Try a different past.");
    await p.click("#action");
    await wait("Secure the loose pin.");
    await p.click("#pinHit");
    await wait("Replay the crossing.");
    await press();
    await wait("Delivery complete.");
    assert(await p.evaluate(() => window.tones > 25));
    await p.screenshot({ path: join(tmpdir(), "end.png") });
    await p.click("#compare");
    await wait("Drag to explore both paths.");
    await p.keyboard.press("End");
    await p.click("#branch");
    await wait("Show rescue");
    assert.equal(await p.getAttribute("#left", "transform"), "rotate(67)");
    await p.click("#branch");
    await wait("Show collapse");
    assert.equal(await p.getAttribute("#left", "transform"), "rotate(0)");
    await p.keyboard.press("Escape");
    await wait("Delivery complete.");
    await p.click("#action");
    await wait("Rewind the collapse.");
    assert.deepEqual(errors, []);
    console.log(
      "PASS · preload, missing key, rewind, collapse, latch, rescue, restart",
    );
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
