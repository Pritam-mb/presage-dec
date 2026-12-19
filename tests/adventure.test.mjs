import test from "node:test";
import assert from "node:assert/strict";
import { Adventure, echoAt, stations } from "../src/adventure.ts";
for (const difficulty of ["Story", "Standard", "Expert"]) {
  test("complete causal route on " + difficulty, () => {
    const a = new Adventure();
    a.difficulty = difficulty;
    for (const i of [0, 1, 2]) {
      assert.match(a.clue(i, 0, true, 3), /Inspect/);
      assert.ok(a.clue(i, 1, true, 3).includes("s"));
    }
    const use = (i) => {
      a.x = stations[i];
      return a.apply(i);
    };
    const end = () => {
      a.direction = 1;
      a.tick(6100, false, true, "unknown");
    };
    use(3);
    a.rewind();
    a.tick(6100, false, true, "unknown");
    use(2);
    end();
    assert.equal(a.act, 1);
    a.rewind();
    a.tick(6100, false, true, "unknown");
    use(0);
    end();
    assert.equal(a.act, 2);
    a.x = stations[4];
    a.record();
    use(4);
    a.direction = 1;
    a.tick(4000, false, true, "unknown");
    a.record();
    assert.equal(a.echo.length > 1, true);
    a.rewind();
    a.tick(6100, false, true, "unknown");
    a.clue(6, 0, true, 3);
    a.direction = 1;
    a.tick(2600, false, true, "unknown");
    assert.equal(echoAt(a.echo, a.time).open, true);
    use(5);
    assert(a.local);
    const parked = a.time;
    end();
    assert.equal(a.lift, 0.5);
    assert(a.blocked);
    a.chooseTarget("Press");
    a.select(-1);
    a.tick(2100, false, true, "unknown");
    assert.equal(a.press, 0);
    assert.equal(a.lift, 0.5);
    assert.equal(a.time, parked);
    end();
    assert.equal(a.act, 3);
    a.direction = 1;
    a.tick(2600, false, true, "unknown");
    a.hold();
    use(4);
    assert(a.isolated);
    a.clue(6, 0.1, true, 3);
    a.route = "main";
    a.raised = true;
    use(7);
    end();
    assert.equal(a.act, 3);
    a.rewind();
    a.tick(6100, false, true, "unknown");
    a.route = "relief";
    use(7);
    end();
    assert.equal(a.act, 4);
  });
}
test("adventure live clock holds across opposite phases and dropouts", () => {
  const a = new Adventure();
  a.rewind();
  a.tick(400, true, false, "inhale");
  a.tick(400, true, true, "exhale");
  assert.equal(a.time, 1);
  a.tick(400, true, true, "inhale");
  assert.ok(a.time < 1);
  const t = a.time;
  a.tick(400, true, true, "unknown");
  assert.equal(a.time, t);
});
test("breath-cycle shuttle steps smoothly across completed breath cycles and saves state", () => {
  const a = new Adventure();
  a.rewind();
  a.onBreathEdge("inhale");
  a.onBreathEdge("exhale");
  a.tickShuttle(1500, true);
  assert.ok(a.time < 1 && a.time >= 0.84);
  const paused = a.time;
  a.tickShuttle(500, false);
  assert.equal(a.time, paused);
  a.clue(0, 1, true, 3);
  const restored = Adventure.fromSave(a.toSave());
  assert.ok(restored);
  assert.equal(restored.time, a.time);
  assert.equal(restored.evidence.has(0), true);
});

test("local breath steps cannot borrow an inhale from another target or move the global clock", () => {
  const g = new Adventure();
  g.act = 2;
  g.time = 0.41;
  g.x = stations[5];
  g.echoRewound = true;
  g.echo = [
    { t: 0, x: stations[4], raised: false, open: true },
    { t: 0.62, x: stations[4], raised: false, open: true },
  ];
  g.inspectedRoute = true;
  g.apply(5);
  const cycle = () => {
    g.onBreathEdge("inhale");
    g.onBreathEdge("exhale");
    g.tickShuttle(2400, true);
  };
  g.select(1);
  g.tickShuttle(2400, true);
  assert.equal(g.lift, 0);
  cycle();
  assert.equal(g.lift, 0.5);
  g.select(-1);
  g.onBreathEdge("inhale");
  g.chooseTarget("Press");
  g.select(-1);
  g.onBreathEdge("exhale");
  g.tickShuttle(2400, true);
  assert.equal(g.press, 1);
  cycle();
  assert.equal(g.press, 0);
  assert.equal(g.time, 0.41);
  assert.equal(g.lift, 0.5);
  const restored = Adventure.fromSave(g.toSave());
  assert(restored.local && restored.holding);
  assert.equal(restored.press, 0);
  g.select(1);
  cycle();
  assert.equal(g.act, 3);
  assert.equal(g.isolated, false);
});

test("no transfer from an abandoned valve or an expired Echo", () => {
  const g = new Adventure();
  g.act = 2;
  g.time = 0;
  g.x = stations[4];
  g.record();
  g.apply(4);
  g.time = 0.3;
  g.walk(100);
  assert(!g.valve);
  g.time = 0.6;
  g.record();
  g.rewind();
  g.tick(6000, false, true, "unknown");
  g.x = stations[5];
  g.inspectedRoute = true;
  g.time = 0.4;
  g.apply(5);
  assert(!g.local);
  g.time = 0.1;
  g.apply(5);
  assert(g.local);
});

test("a narrow recorded valve interval is reachable with a measured cycle", () => {
  const g = new Adventure();
  g.act = 2;
  g.echoRewound = true;
  g.time = 0.16;
  g.echo = [
    { x: stations[4], raised: false, open: true, t: 0.19 },
    { x: stations[4], raised: false, open: false, t: 0.25 },
  ];
  g.select(1);
  g.onBreathEdge("inhale");
  g.onBreathEdge("exhale");
  g.tickShuttle(1000, true);
  assert(g.holding);
  assert.equal(g.time, 0.19);
});
