import test from "node:test";
import assert from "node:assert/strict";
import { Room, pose } from "../src/game.ts";
import { Signal } from "../src/signal.ts";
import { Metrics, decodeMetrics } from "@smartspectra/node-sdk/messages";
test("real SDK protobuf round trip preserves epoch microseconds, stability and sign", () => {
  const timestamp = Date.now() * 1000;
  const buf = Metrics.encode({
    breathing: { upperTrace: [{ timestamp, stable: true, value: -2 }] },
  }).finish();
  const [pt] = decodeMetrics(buf).breathing.upperTrace;
  assert.deepEqual(
    [Number(pt.timestamp), pt.value, pt.stable],
    [timestamp, -2, true],
  );
});
function pilot(sign = 1, consistent = true) {
  const s = new Signal();
  let t = 1e9,
    y = 0;
  s.running = true;
  const send = (v, stable = true) => {
    t += 40;
    s.validAt = t;
    return s.sample(t, (y += v), stable, t);
  };
  const run = (n, v) =>
    Array.from({ length: n }, () => send(v)).filter((x) => x !== "unknown");
  run(760, 0);
  for (const v of [1, consistent ? -1 : 1]) {
    run(35, v * sign);
    s.mark(t);
  }
  return { s, run, send };
}
for (const sign of [-1, 1])
  test("learn polarity " + sign + " and suppress repeated events", () => {
    const { s, run } = pilot(sign);
    assert.equal(Math.sign(s.threshold), sign);
    assert.deepEqual(run(50, sign), ["inhale"]);
    run(30, 0);
    assert.equal(s.phase, "unknown");
    assert.deepEqual(run(50, sign), []);
    assert.deepEqual(run(60, -sign), ["exhale"]);
  });
test("contradictory labels fail closed", () =>
  assert.equal(pilot(1, false).s.threshold, 0));
test("duplicates, future, old, unstable, missing validation and disconnect", () => {
  const { s, run, send } = pilot();
  run(40, 1);
  const t = s.last,
    n = s.points.length;
  for (const [stamp, now] of [
    [t, t],
    [t - 1, t],
    [t + 1000, t],
    [t + 40, t + 1500],
  ]) {
    assert.equal(s.sample(stamp, -200, true, now), "unknown");
    assert.equal(s.points.length, n);
  }
  assert(!s.ready(t + 1300));
  send(1, false);
  assert(!s.ready(s.last));
  run(10, 1);
  s.validAt = 0;
  assert.equal(s.sample(s.last + 40, 1, true, s.last + 40), "unknown");
  assert(!s.ready(s.last));
  s.running = false;
  assert.deepEqual(run(60, 1), []);
});
test("same decision always yields the same physical outcome", () => {
  const r = new Room();
  for (let i = 0; i < 8; i++) {
    r.action(1);
    r.tick(4000, true);
    assert(r.decision);
    assert.equal(pose(r.time, false).angle, 0);
    assert.equal(pose(0.43, false).angle, 0);
    r.move("exhale", "keyboard", 2);
    r.tick(5000, true);
    assert(!r.won);
    assert.equal(pose(r.time, r.locked).angle, 67);
  }
  r.action(3);
  r.tick(4000, true);
  r.action(4);
  assert.equal(r.speed, 0);
  r.action(5);
  r.tick(5000, true);
  assert(r.won);
  assert.equal(pose(r.time, true).drop, 0);
  assert(pose(r.time, true).x > 1050);
  r.reset();
  assert.deepEqual(r, new Room());
});
test("arm, discard stale inputs, pause on loss, explicit recovery and checkpoint", () => {
  const r = new Room();
  r.switch("live");
  r.action(5000);
  r.move("inhale", "keyboard", 5100);
  r.move("inhale", "live", 4900);
  r.move("exhale", "live", 5200);
  r.tick(15000, true);
  assert.equal(r.time, 1);
  r.move("inhale", "live", 5300);
  r.tick(500, true);
  const held = r.time;
  r.tick(2500, false);
  r.tick(2500, true);
  assert.equal(r.time, held);
  r.action(6000);
  r.tick(4000, true);
  r.move("exhale", "live", 7000);
  assert(r.decision);
  r.action(7200);
  r.action(7300);
  r.switch("keyboard");
  r.move("exhale", "live", 7400);
  assert(r.decision);
  r.action(8000);
  r.tick(5000, true);
  assert(r.won);
});
test("a brief valid window followed by bad framing cannot complete warm-up", () => {
  const signal = new Signal();
  signal.running = true;
  const start = Date.now();
  for (let i = 0; i < 8; i++) {
    const t = start + i * 34;
    signal.validAt = t;
    signal.sample(t, i, false, t);
  }
  signal.invalidate();
  assert(signal.warmMs < 300);
  for (let i = 0; i < 20; i++) {
    const t = start + 40000 + i * 34;
    signal.validAt = t;
    signal.sample(t, i, true, t);
    signal.mark(t);
  }
  assert.equal(signal.points.length, 0);
  assert.equal(signal.marks.length, 0);
  assert(!signal.ready(signal.last));
});
test("short dropout keeps calibration marks, repeated direction retries only the second mark", () => {
  const { s, run } = pilot(1, false);
  assert.equal(s.marks.length, 1);
  assert.match(s.feedback, /saved/);
  s.invalidate();
  assert(!s.ready(s.last));
  run(30, -1);
  s.mark(s.last);
  assert(s.threshold > 0);
  run(15, 1);
  assert(s.ready(s.last));
  s.recalibrate();
  assert.equal(s.marks.length, 0);
  assert.equal(s.warmMs, 30000);
  assert(!s.ready(s.last));
});
test("one lost frame freezes motion without disarming or requiring manual resume", () => {
  const r = new Room();
  r.switch("live");
  r.action(1000);
  r.tick(16, false);
  r.tick(16, true);
  assert(r.armed);
  r.move("inhale", "live", 1400);
  r.tick(60, true);
  const t = r.time;
  r.tick(16, false);
  assert.equal(r.time, t);
  r.tick(16, true);
  assert(r.time < t);
  r.action(1500);
  r.tick(16, false);
  r.tick(16, true);
  assert(r.paused);
});
test("arming requires new samples even when a matching phase was measured during setup", () => {
  const { s, run } = pilot();
  assert.deepEqual(run(25, 1), ["inhale"]);
  s.beginMove(s.last);
  assert.deepEqual(run(10, 1), []);
  assert.deepEqual(run(15, 1), ["inhale"]);
});
test("irregular sampling across five synthetic cycle lengths produces one edge per half cycle", () => {
  for (const period of [2700, 3500, 4100, 5100, 6500]) {
    const s = new Signal();
    s.running = true;
    const base = 1e9,
      edges = [];
    let elapsed = -31000;
    for (let i = 0; elapsed < period * 4; i++) {
      const before = elapsed;
      elapsed += [33, 42, 28, 30, 36, 40][i % 6];
      const timestamp = base + elapsed;
      const arrival = timestamp + 65;
      s.validAt = timestamp;
      const value =
        -Math.cos((2 * Math.PI * elapsed) / period) +
        0.008 * Math.sin(0.42 * elapsed);
      const phase = s.sample(timestamp, value, true, arrival);
      const crossed = (fraction) =>
        before < period * fraction && elapsed >= period * fraction;
      if (crossed(0.25) || crossed(0.75)) s.mark(arrival);
      if (crossed(1)) s.beginMove(arrival);
      if (elapsed > period && phase !== "unknown") edges.push(phase);
    }
    assert.deepEqual(
      edges,
      ["inhale", "exhale", "inhale", "exhale", "inhale", "exhale"],
      "period " + period,
    );
  }
});
