import test from "node:test";
import assert from "node:assert/strict";
import { BreathTrial } from "../src/trial.ts";
import { Room } from "../src/game.ts";

test("both trial mappings use the same samples and re-anchor after a dropout", () => {
  const trial = new BreathTrial(1000);
  const sample = (sampleMs, filteredValue, phase) =>
    trial.sample({
      sampleMs,
      receivedMs: sampleMs,
      filteredValue,
      phase,
      calibrationSlope: 2,
      edge: phase,
    });
  sample(1100, 2, "inhale");
  sample(1200, 3, "inhale");
  assert.equal(trial.shuttleTime, 1);
  assert.ok(trial.scrubTime < 0.44);
  sample(1300, 2, "exhale");
  assert.equal(trial.shuttleTime, 0.875);
  assert.equal(trial.scrubTime, 0.44);
  sample(1400, null, "unknown");
  sample(3500, 20, "inhale");
  assert.equal(trial.shuttleTime, 0.875);
  assert.equal(trial.scrubTime, 0.44);
  assert.equal(trial.report().mappingTrace.length, 5);
  trial.interrupt();
  sample(3600, 19, "exhale");
  assert.equal(trial.shuttleTime, 0.875);
  trial.setMode("hold");
  sample(3700, 20, "inhale");
  sample(3800, 19, "exhale");
  assert.equal(trial.cycleCount, 1);
  trial.setMode("advance");
  sample(3900, 20, "inhale");
  sample(4000, 19, "exhale");
  assert.equal(trial.shuttleTime, 1);
  assert.equal(trial.cycleCount, 2);
});

test("manual onset comparison counts wrong directions and misses and excludes expired samples", () => {
  const trial = new BreathTrial(1000);
  trial.mark("inhale", 2000);
  trial.mark("exhale", 5000);
  trial.mark("inhale", 8000);
  trial.sample({ receivedMs: 2300, edge: "inhale" });
  trial.sample({ receivedMs: 4900, edge: "inhale" });
  trial.sample({ receivedMs: 301000, edge: "inhale" });
  const report = trial.report();
  assert.equal(report.correct, 1);
  assert.deepEqual(
    report.comparisons.map((row) => row.delayMs),
    [300, -100, null],
  );
  assert.equal(report.samples.length, 2);
  assert.equal(trial.finished, true);
});

test("a live shuttle remembers progress on the opposite phase and holds on ambiguous phase or quality loss", () => {
  const room = new Room();
  room.switch("live");
  room.action(1000);
  room.move("inhale", "live", 1100);
  room.tick(300, true, 300, "inhale");
  const rewound = room.time;
  assert.ok(rewound < 1);
  room.tick(100, true, 100, "unknown");
  room.tick(100, false, 100, "exhale");
  assert.equal(room.time, rewound);
  room.tick(100, true, 100, "exhale");
  assert.equal(room.time, rewound);
  room.tick(100, true, 100, "inhale");
  assert.ok(room.time < rewound);
});
