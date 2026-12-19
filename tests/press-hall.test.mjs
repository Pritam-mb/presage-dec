import test from "node:test";
import assert from "node:assert/strict";
import { PressHall, sharedStep, clamp } from "../src/press-hall.ts";
const rise = (x) => (1 - Math.cos(Math.PI * clamp(x))) / 2;
test("authored overlap fixtures depend on timing and exhale shape", () => {
  const rows = [
    [0, 0.1, rise, "0.4373"],
    [1, 0.1, rise, "0.1576"],
    [1, 0.38, rise, "0.4300"],
    [1, 0.15, (x) => 1 - (1 - rise(x)) ** 2, "0.0854"],
    [1, 0.15, (x) => rise(x) ** 2, "0.2666"],
  ];
  for (const [tooth, delay, curve, want] of rows) {
    let score = 0;
    for (let i = 1; i <= 120; i++)
      score += sharedStep(
        tooth,
        rise((i - 1) / 120),
        rise(i / 120),
        curve((i / 120 - delay) / 0.55) - curve(((i - 1) / 120 - delay) / 0.55),
      );
    assert.equal(score.toFixed(4), want);
  }
});
test("pin once, lower catch, upper miss, dropout, later upper lock", () => {
  const h = new PressHall();
  let t = 33;
  function until(predicate) {
    for (let i = 0; i < 800; i++) {
      t += 33;
      h.push(
        t,
        rise((t % 4000 < 2000 ? t % 4000 : 4000 - (t % 4000)) / 2000),
        0.022,
      );
      if (predicate()) return;
    }
    assert.fail(h.status);
  }
  until(() => h.latest.length);
  h.pin();
  const copy = JSON.stringify(h.pinned);
  h.arm();
  until(() => h.tooth === 1);
  h.arm();
  until(() => h.status.includes("Missed"));
  h.interrupt();
  assert.equal(h.tooth, 1);
  assert.equal(h.armed, false);
  assert.equal(JSON.stringify(h.pinned), copy);
  h.delay = 0.38;
  h.arm();
  until(() => h.tooth === 2);
});
