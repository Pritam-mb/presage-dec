import test from "node:test";
import assert from "node:assert/strict";
import { AftershiftRun, finishX, skyline } from "../src/aftershift-level.ts";

for (const depot of [false, true]) {
  test("reach West Station via " + (depot ? "the depot" : "the signs"), () => {
    const run = new AftershiftRun();
    for (let frame = 0; frame < 60 * 90 && !run.finished; frame++) {
      if (run.x > 1650 && run.x < 1800 && run.era === "dawn") run.shift();
      if (depot && run.x > 2300 && run.era === "night") run.shift();
      const ledge = skyline.find(s => (!s.era || s.era === run.era) &&
        run.y === s.y && run.x >= s.x - 7 && run.x <= s.x + s.w + 7);
      if (run.grounded && ledge && run.x > ledge.x + ledge.w - 3) run.jump();
      run.step(1 / 60, 1);
    }
    assert.ok(run.finished && run.x >= finishX);
    assert.equal(run.route, depot ? "Tram depot" : "Neon rooftops");
    assert.equal(run.tries, 0);
  });
}

test("missing the first jump returns the runner to the starting beacon", () => {
  const run = new AftershiftRun();
  while (!run.tries && run.x < 600) run.step(1/60,1);
  assert.equal(run.tries,1);
  assert.ok(run.x < 34 && run.grounded);
});
