import test from "node:test";
import assert from "node:assert/strict";
import { FactorySim, LOOP_SECONDS, SPOTS } from "../src/factory-sim.ts";

test("factory sim: player moves in 3D X/Z and collides cleanly with walls", () => {
  const sim = new FactorySim();
  const startX = sim.x;
  const startZ = sim.z;
  for (let i = 0; i < 10; i++) sim.step(0.05, 1, 0, 1);
  assert(sim.x > startX + 1.5, "should move east");
  for (let i = 0; i < 10; i++) sim.step(0.05, 0, -1, 1);
  assert(sim.z < startZ - 1.5, "should move north");
  // Cannot walk out of bounds
  for (let i = 0; i < 120; i++) sim.step(0.05, -1, 0, 1);
  assert(sim.x >= -18.85, "clamped inside west wall");
});

test("factory sim: pushing crate onto Plate B opens Blast Door", () => {
  const sim = new FactorySim();
  // Place player just west of Crate 0
  sim.x = sim.crates[0].x - 1.05;
  sim.z = sim.crates[0].z;
  // Push crate east until it reaches Plate B
  for (let i = 0; i < 90; i++) {
    sim.step(0.05, 1, 0, 1);
    if (sim.crates[0].x >= SPOTS.plateB.x) break;
  }
  assert(
    Math.hypot(sim.crates[0].x - SPOTS.plateB.x, sim.crates[0].z - SPOTS.plateB.z) <
      1.6,
    "crate moved close to plate",
  );
  // Nudge crate onto exact plate center to verify door coupling
  sim.crates[0].x = SPOTS.plateB.x;
  sim.crates[0].z = SPOTS.plateB.z;
  for (let i = 0; i < 20; i++) sim.step(0.05, 0, 0, 1);
  assert(sim.plateActive, "plate activates under crate");
  assert(sim.doorOpen > 0.72, "blast door opens");
});

test("factory sim: Echo holds Valve A while player rescues Worker", () => {
  const sim = new FactorySim();
  // Record Echo standing on Valve A
  sim.x = SPOTS.valveA.x;
  sim.z = SPOTS.valveA.z;
  assert(sim.toggleRecording(), "recording started");
  for (let i = 0; i < 40; i++) sim.step(0.05, 0, 0, 1);
  assert.equal(sim.valveOpen, true);
  sim.toggleRecording(); // commits Echo & rewinds to t=0
  assert.equal(sim.echoes.length, 1);
  assert.equal(sim.time, 0);

  // Move time forward; Echo alone holds Valve A open!
  sim.x = SPOTS.breaker.x;
  sim.z = SPOTS.breaker.z;
  for (let i = 0; i < 15; i++) sim.step(0.05, 0, 0, 1);
  assert.equal(sim.valveOpen, true, "Echo keeps Valve A vented");
  assert.equal(sim.interact(), true, "flip breaker");
  assert.equal(sim.breakerOn, true);

  // Rescue worker after opening door via crate
  sim.crates[0].x = SPOTS.plateB.x;
  sim.crates[0].z = SPOTS.plateB.z;
  for (let i = 0; i < 12; i++) sim.step(0.05, 0, 0, 1);
  sim.x = SPOTS.gateSwitch.x;
  sim.z = SPOTS.gateSwitch.z;
  assert.equal(sim.interact(), true, "open gantry gate");
  assert.equal(sim.rescued, true);
});

test("factory sim: 20s timeout triggers explosion and rewind recovers", () => {
  const sim = new FactorySim();
  sim.time = LOOP_SECONDS - 0.04;
  sim.step(0.05, 0, 0, 1);
  assert.equal(sim.exploded, true);
  // Hold rewind recovers cleanly
  for (let i = 0; i < 20; i++) sim.step(0.05, 0, 0, -1);
  assert.equal(sim.exploded, false);
  assert(sim.time < LOOP_SECONDS - 1.5);
});

test("factory sim: climb Ladder W onto Mezzanine and cool the Boiler", () => {
  const sim = new FactorySim();
  sim.x = SPOTS.ladderW.x;
  sim.z = SPOTS.ladderW.z;
  assert.equal(sim.interact(), true, "climb up ladder");
  assert.equal(sim.onMezzanine, true);
  // Walk to Coolant Wheel on Mezzanine
  sim.x = SPOTS.coolant.x;
  sim.z = SPOTS.coolant.z;
  assert.equal(sim.interact(), true, "open coolant relief");
  assert.equal(sim.cooled, true);
  // Cooling slows clock progression by 40%
  const t0 = sim.time;
  sim.step(0.05, 0, 0, 1);
  assert(Math.abs(sim.time - t0 - 0.03) < 0.005, "clock slowed to 60% speed");
  // Climb down East Ladder
  sim.x = SPOTS.ladderE.x;
  sim.z = SPOTS.ladderE.z;
  assert.equal(sim.interact(), true, "climb down east ladder");
  assert.equal(sim.onMezzanine, false);
});
