import { Metrics } from "@smartspectra/node-sdk/messages";
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { createRequire } from "node:module";
// Exercise the installed renderer with isolated media and IPC endpoints.
// No native session, network or real camera is opened.
const code = buildSync({
  entryPoints: ["src/camera.ts"],
  platform: "node",
  format: "cjs",
  bundle: true,
  write: false,
}).outputFiles[0].text;
const mod = { exports: {} };
new Function("module", "exports", "require", code)(
  mod,
  mod.exports,
  createRequire(import.meta.url),
);
const { Camera } = mod.exports;
test("permission denial and retry, release original and cloned track, ignore late messages", async () => {
  let receive,
    closed = 0,
    telemetry = true;
  const messages = [];
  globalThis.window = {
    cameraKey: async () => "fixture",
    __smartspectraBridge: {
      onMessage(fn) {
        receive = fn;
      },
      attach() {},
      close() {
        closed++;
      },
      postMessage(m) {
        messages.push(m.kind);
        if (m.kind === "configure") telemetry = m.options.enableTelemetry;
        if (m.kind === "start")
          queueMicrotask(() =>
            receive({ kind: "ack", replyId: m.replyId, ok: true }),
          );
      },
    },
  };
  globalThis.OffscreenCanvas = class {
    getContext() {
      return {};
    }
  };
  globalThis.MediaStreamTrackProcessor = class {
    readable = {
      getReader: () => ({
        read: () => new Promise(() => {}),
        cancel: async () => {},
      }),
    };
  };
  const cam = new Camera(),
    video = {},
    events = [];
  navigator.mediaDevices = {
    getUserMedia: async () => {
      throw new Error("denied");
    },
  };
  await cam.start(video, (p) => events.push(p));
  assert.match(cam.status, /unavailable/);
  assert.equal(telemetry, false);
  assert.equal(closed, 1);
  const clone = {
    stop() {
      this.ended = true;
    },
  };
  const track = {
    clone: () => clone,
    stop() {
      this.ended = true;
    },
  };
  navigator.mediaDevices.getUserMedia = async () => ({
    getTracks: () => [track],
    getVideoTracks: () => [track],
  });
  await cam.start(video, (p) => events.push(p));
  assert(cam.active);
  assert(video.srcObject);
  const realNow = Date.now;
  let now = realNow(),
    y = 0;
  try {
    Date.now = () => now;
    receive({ kind: "processingStatus", status: 3 });
    function send(n, dy) {
      for (let i = 0; i < n; i++) {
        now += 50;
        const timestamp = now * 1000;
        receive({ kind: "validationStatus", code: 0, timestampUs: timestamp });
        const packet = {
          kind: "metrics",
          timestampUs: timestamp,
          buffer: Metrics.encode({
            breathing: {
              upperTrace: [{ timestamp, value: (y += dy), stable: true }],
            },
          }).finish(),
        };
        receive(packet);
        receive(packet);
      }
    }
    send(610, 0);
    for (const v of [1, -1]) {
      send(25, v);
      cam.signal.mark(now);
    }
    assert.equal(events.length, 0);
    send(30, 1);
    send(30, -1);
    assert.deepEqual(events, ["inhale", "exhale"]);
    receive({ kind: "validationStatus", code: 1, timestampUs: now * 1000 });
    assert(!cam.signal.ready(now));
    events.length = 0;
  } finally {
    Date.now = realNow;
  }
  track.onended();
  assert(!cam.active);
  assert(track.ended && clone.ended);
  assert.equal(video.srcObject, null);
  assert.equal(closed, 2);
  receive({ kind: "processingStatus", status: 3 });
  assert(!cam.signal.running);
  assert.deepEqual(events, []);
  assert.equal(messages.at(-1), "destroy");

  globalThis.MediaStream = class {
    getTracks() {
      return [track];
    }
    getVideoTracks() {
      return [track];
    }
  };
  let selected;
  navigator.mediaDevices.enumerateDevices = async () => [
    { kind: "videoinput", label: "Built-in camera", deviceId: "builtin" },
    { kind: "videoinput", label: "Iriun Webcam", deviceId: "phone" },
  ];
  navigator.mediaDevices.getUserMedia = async (options) => {
    selected = options.video.deviceId.exact;
    return new MediaStream();
  };
  await cam.start(video, () => {}, "", "iriun");
  assert.equal(selected, "phone");
  assert(cam.active);
  cam.stop();
  navigator.mediaDevices.enumerateDevices = async () => [];
  await cam.start(video, () => {}, "", "iriun");
  assert.equal(cam.active, false);
  assert.match(cam.status, /Iriun Webcam is unavailable/);
});
