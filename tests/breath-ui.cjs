// A synthetic clock and protobuf packets exercise the real renderer without a webcam.
const { _electron } = require("playwright-core");
const { Metrics } = require("@smartspectra/node-sdk/messages");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
(async () => {
  const app = await _electron.launch({ args: ["tests/window.cjs"] });
  try {
    const p = await app.firstWindow();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(7500);
    await p.addInitScript(() => {
      window.cameraKey = async () => "isolated-ui-test";
      window.__smartspectraBridge = {
        attach() {},
        close() {},
        onMessage(cb) {
          window.deliver = cb;
        },
        postMessage(msg) {
          if (msg.kind === "start")
            queueMicrotask(() =>
              window.deliver({ kind: "ack", replyId: msg.replyId, ok: true }),
            );
        },
      };
      navigator.mediaDevices.getUserMedia = async () =>
        document.createElement("canvas").captureStream(0);
      Date.now = () => window.clock;
      window.clock = 1000000000;
    });
    await p.goto(pathToFileURL(path.resolve("index.html")).href);
    await p.bringToFront();
    const wait = async (s) => p.getByText(s, { exact: true }).first().waitFor();
    const space = () => p.keyboard.press("Space");
    await p.click("#camera");
    await p.selectOption("#camera-source", "default");
    await p.click("#start");
    await p.waitForSelector("#framing");
    await p.evaluate(() =>
      window.deliver({ kind: "processingStatus", status: 3 }),
    );
    let now = 1e9,
      y = 0;
    async function feed(n, dy) {
      const points = Array.from({ length: n }, () => ({
        timestamp: (now += 50) * 1000,
        value: (y += dy),
        stable: true,
      }));
      const packets = points.map((pt) => [
        pt.timestamp,
        [...Metrics.encode({ breathing: { upperTrace: [pt] } }).finish()],
      ]);
      await p.evaluate((rows) => {
        for (const [timestampUs, bytes] of rows) {
          window.clock = timestampUs / 1000;
          window.deliver({ kind: "validationStatus", code: 0, timestampUs });
          window.deliver({
            kind: "metrics",
            timestampUs,
            buffer: new Uint8Array(bytes),
          });
        }
      }, packets);
    }
    const drop = () =>
      p.evaluate(() =>
        window.deliver({
          kind: "validationStatus",
          code: 7,
          hint: "Reframe",
          timestampUs: window.clock * 1000,
        }),
      );
    await feed(605, 0);
    await feed(25, 1);
    await wait("Mark inhale · 1/2");
    await space();
    await wait("Mark exhale · 2/2");
    await drop();
    await feed(25, -1);
    await space();
    await feed(20, 1);
    await wait("Enter & arm rewind");
    await space();
    await wait("Inhale to rewind.");
    await feed(20, 1);
    await wait("Follow the falling weight.");
    await drop();
    await wait("Reframe or use keyboard.");
    await feed(5, 0);
    await wait("Secure the loose pin.");
    await space();
    await wait("Press Space to arm replay.");
    await space();
    await wait("Exhale to replay.");
    await feed(25, -1);
    await wait("Watch the crossing.");
    await drop();
    await wait("Reframe or use keyboard.");
    const frozen = await p.textContent("#clock");
    await p.waitForTimeout(1400);
    await feed(5, 0);
    await wait("Press Space to resume.");
    assert.equal(await p.textContent("#clock"), frozen);
    await space();
    await wait("Delivery complete.");
    await space();
    await wait("Press Space to arm rewind.");
    await p.click("#adjust");
    await feed(26, -1);
    await wait("Mark inhale · 1/2");
    await space();
    await feed(26, 1);
    await wait("Mark exhale · 2/2");
    await space();
    await feed(10, 0);
    await wait("Enter & arm rewind");
    await p.click("#enter");
    await wait("Inhale to rewind.");
    await feed(25, -1);
    await wait("Follow the falling weight.");
    await drop();
    await wait("Reframe or use keyboard.");
    await p.click("#stop");
    await wait("KEYBOARD · CAMERA OFF");
    await wait("Press Space to resume.");
    await space();
    await wait("Secure the loose pin.");
    await p.click("#ad-start");
    await p.waitForSelector('[data-rig="loaded"]');
    await p.click("#ad-camera");
    await p.selectOption("#camera-source", "default");
    await p.click("#start");
    await p.waitForSelector("#framing");
    await p.evaluate(() =>
      window.deliver({ kind: "processingStatus", status: 3 }),
    );
    await feed(610, 0);
    await feed(25, 1);
    await wait("Mark inhale · 1/2");
    await space();
    await feed(25, -1);
    await wait("Mark exhale · 2/2");
    await space();
    await feed(15, 0);
    await wait("Return to adventure");
    await p.click("#enter");
    await p.click("#ad-back");
    await feed(22, 1);
    await p.waitForFunction(() => {
      const txt = document.querySelector("#ad-clock").textContent;
      return txt.includes("Rewinding") && !txt.includes("4.80 s");
    });
    const rewoundText = await p.innerText("#ad-clock");
    const rewoundSec = rewoundText.split(" / ")[0].trim();
    await feed(22, -1);
    await p.waitForFunction(() =>
      document.querySelector("#ad-clock").textContent.includes("Inhale to rewind"),
    );
    await drop();
    await p.waitForFunction(() =>
      document.querySelector("#ad-clock").textContent.includes("Hold steady"),
    );
    const frozenAdv = (await p.innerText("#ad-clock")).split(" / ")[0].trim();
    await p.waitForTimeout(300);
    assert.equal(
      (await p.innerText("#ad-clock")).split(" / ")[0].trim(),
      frozenAdv,
    );
    assert.notEqual(rewoundSec, "4.80 s");
    await p.click("#ad-stop");
    await p.waitForFunction(() =>
      document.querySelector("#ad-clock").textContent.includes("Keyboard time"),
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS · isolated Electron calibration, brief framing loss, inhale, latch, exhale, delivery, stop",
    );
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
