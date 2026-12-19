import type { Phase } from "./signal.ts";

export const machines = [
  "Pin assembly",
  "Gear housing",
  "Cable anchor",
  "Parts cabinet",
  "Bypass valve",
  "Transfer latch",
  "Distributor",
  "Release gate",
] as const;
export type Machine = (typeof machines)[number];
export type Difficulty = "Story" | "Standard" | "Expert";
export const stations = [200, 470, 760, 950, 250, 780, 420, 940];
export const failures = [0.12, 0.5, 0.66];
export const findings = [
  "0.58 s — The keeper slips before the counterweight falls.",
  "2.40 s — The gear teeth buckle after the bridge takes the impact.",
  "3.17 s — Cable strands part after the bridge tilts.",
];
export type EchoPoint = {
  t: number;
  x: number;
  raised: boolean;
  open: boolean;
};
export function echoAt(track: EchoPoint[], t: number) {
  for (let i = track.length - 1; i >= 0; i--)
    if (track[i].t <= t) return track[i];
}
export class Adventure {
  act = 1;
  time = 1;
  x = 85;
  raised = false;
  direction = 0;
  difficulty: Difficulty = "Standard";
  evidence = new Set<number>();
  component = false;
  repair = -1;
  route = "";
  gate = false;
  inspectedRoute = false;
  valve = false;
  recording = false;
  tape: EchoPoint[] = [];
  echo: EchoPoint[] = [];
  synced = false;
  lift = 0;
  press = 1;
  aboard = false;
  isolated = false;
  target: "Lift" | "Press" = "Lift";
  get local() {
    return this.act === 2 && this.aboard;
  }
  get holding() {
    const e = echoAt(this.echo, this.time);
    return (
      this.echoRewound &&
      !!e?.open &&
      Math.abs(e.x - stations[4]) < 75 &&
      this.time <= (this.echo.at(-1)?.t ?? 0)
    );
  }
  get intervals() {
    const windows: { start: number; end: number }[] = [];
    for (const [i, p] of this.echo.entries()) {
      const next = this.echo[i + 1];
      if (!p.open || !next || Math.abs(p.x - stations[4]) >= 75) continue;
      const prev = windows.at(-1);
      if (prev && prev.end === p.t) prev.end = next.t;
      else windows.push({ start: p.t, end: next.t });
    }
    return windows;
  }
  get blocked() {
    return this.press > 0 && this.lift >= 0.5;
  }
  get objective() {
    if (this.act === 1) {
      if (this.repair >= 0) return "Advance to test the repair";
      if (this.evidence.size < (this.difficulty === "Story" ? 2 : 3))
        return "Find the first failure";
      if (!this.component) return "Collect the spare keeper";
      return this.time > 0.12
        ? "Rewind before 0.58 s"
        : "Repair the first failure";
    }
    if (this.act === 2) {
      if (this.local)
        return this.press === 0
          ? "Raise the lift to the core"
          : this.lift < 0.5
            ? "Advance the lift"
            : "Rewind the press only";
      if (this.recording)
        return this.valve ? "Advance, then commit the Echo" : "Open the bypass";
      if (!this.echo.length) return "Record the bypass valve";
      if (!this.echoRewound) return "Rewind the recording";
      if (!this.inspectedRoute && this.difficulty !== "Story")
        return "Trace the distributor";
      if (this.holding) {
        if (this.difficulty === "Expert" && this.time > 0.65)
          return "Rewind into the middle of the valve recording";
        if (this.difficulty === "Expert" && this.time < 0.35)
          return "Advance to the middle of the valve recording";
        return "Board at the transfer latch";
      }
      return this.intervals.some(({ start }) => start > this.time)
        ? "Advance until your Echo opens the bypass"
        : "The valve has closed. Rewind to when your Echo held it open";
    }
    if (!this.isolated) return "Isolate the bypass with your Echo";
    return !this.route
      ? "Route the distributor"
      : !this.gate
        ? "Climb to the release gate"
        : "Advance to test the rescue";
  }
  hold() {
    this.direction = 0;
    this.shuttleTarget = null;
    this.awaitingExhale = false;
  }
  select(d: number) {
    this.hold();
    if (d < 0 && !this.local) this.rewind();
    else this.direction = d;
  }
  chooseTarget(target: "Lift" | "Press") {
    if (!this.local) return;
    this.hold();
    this.target = target;
    this.message =
      target === "Press"
        ? "Rewind the press to clear the shaft. The Echo and lift stay fixed."
        : "Advance lifts the platform. Rewind lowers it without moving the press.";
  }
  private stepLocal(dt: number) {
    const delta = (this.direction * dt) / 2000;
    if (this.target === "Press") {
      if (this.lift < 0.5) {
        this.hold();
        this.message =
          "The press clutch engages halfway up. Advance the lift first.";
        return;
      }
      this.press = Math.min(1, Math.max(0, this.press + delta));
      if (this.press === 0 || this.press === 1) {
        this.hold();
        if (!this.press) {
          this.target = "Lift";
          this.message =
            "Shaft clear. Advance the lift while the Echo holds pressure.";
        }
      }
    } else {
      this.lift = Math.max(
        0,
        Math.min(this.press > 0 ? 0.5 : 1, this.lift + delta),
      );
      if (this.lift === 1) {
        this.synced = true;
        this.next(
          "The lift draws power from the escape gate. Meet your Echo at the bypass and isolate the surge.",
        );
        this.inspectedRoute = false;
        this.aboard = false;
      } else if (this.blocked && delta > 0) {
        this.hold();
        this.message =
          "Press blocking the shaft. Select Press, then Rewind. Lowering the lift will not clear it.";
      } else if (this.lift === 0 && delta < 0) this.hold();
    }
  }
  echoRewound = false;
  causalityOrder: number[] = [];
  jumpY = 0;
  jumpVy = 0;
  shuttleTarget: number | null = null;
  awaitingExhale = false;
  readonly crossedWiring: boolean;
  constructor(crossedWiring = false) {
    this.crossedWiring = crossedWiring;
  }
  get safeRoute() {
    return this.crossedWiring ? "main" : "relief";
  }
  message =
    "Get the courier across and free the gantry worker. First, inspect the pin, gear and cable. Compare when each one failed before choosing a repair.";
  reaction = "curious";
  get available() {
    return this.act === 1
      ? [0, 1, 2, 3]
      : this.act === 2
        ? [4, 5, 6]
        : [4, 6, 7];
  }
  get closest() {
    return this.available.find((i) => Math.abs(stations[i] - this.x) < 75);
  }
  walk(dx: number) {
    if (this.local) return;
    this.x = Math.min(1060, Math.max(30, this.x + dx));
    if (
      this.raised &&
      !this.available.some((i) => Math.abs(stations[i] - this.x) < 82)
    )
      this.raised = false;
    if (this.recording && Math.abs(this.x - stations[4]) >= 75)
      this.valve = false;
    this.recordPoint();
  }
  jump() {
    if (!this.local && this.jumpY === 0 && !this.raised) {
      this.jumpVy = 320;
    }
  }
  stepPhysics(dt: number) {
    if (this.jumpY > 0 || this.jumpVy > 0) {
      const s = dt / 1000;
      this.jumpY += this.jumpVy * s;
      this.jumpVy -= 980 * s;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVy = 0;
      }
    }
  }
  onBreathEdge(edge: Phase) {
    if (this.shuttleTarget !== null) return;
    if (!this.direction || this.act === 4) {
      this.awaitingExhale = false;
      return;
    }
    if (edge === "inhale") this.awaitingExhale = true;
    else if (edge === "exhale" && this.awaitingExhale) {
      this.awaitingExhale = false;
      if (this.local) {
        this.shuttleTarget = this.direction;
        return;
      }
      const base = this.time;
      // Short valve windows must also be reachable on a fixed breath step.
      if (
        this.direction > 0 &&
        this.echoRewound &&
        !this.recording &&
        !this.holding
      ) {
        for (const { start, end } of this.intervals) {
          const from =
            this.act === 2 && this.difficulty === "Expert"
              ? Math.max(0.35, start)
              : start;
          if (base < from && from <= base + 0.16 && from < end) {
            this.shuttleTarget = from;
            return;
          }
        }
      }
      this.shuttleTarget = Math.min(
        1,
        Math.max(0, base + this.direction * 0.16),
      );
    }
  }
  tickShuttle(dt: number, ready: boolean) {
    if (!ready || !this.direction || this.act === 4) return;
    if (this.shuttleTarget === null) return;
    if (this.local) {
      this.stepLocal(dt);
      return;
    }
    const diff = this.shuttleTarget - this.time;
    const step = (dt / 6000) * 1.65;
    if (Math.abs(diff) <= step) {
      this.time = this.shuttleTarget;
      this.shuttleTarget = null;
      if (this.time === 0 && this.echo.length && this.direction < 0)
        this.echoRewound = true;
      if (this.time === 0 || this.time === 1) this.direction = 0;
    } else {
      this.time += Math.sign(diff) * step;
    }
    this.resolveTimelineEnd();
  }
  private resolveTimelineEnd() {
    if (this.time !== 1) return;
    if (this.act === 1 && this.repair >= 0) {
      if (this.repair === 0)
        this.next(
          "The courier crosses. Excess load trips the transfer line. Record the bypass valve, then meet your Echo at the latch.",
        );
      else {
        this.message =
          this.repair === 1
            ? "The gear turns freely. The unsecured weight still falls. Rewind and reconsider."
            : "The cable holds, but the falling weight still overturns the bridge. Rewind and reconsider.";
        this.reaction = "alarm";
        this.repair = -1;
      }
    } else if (this.act === 3 && this.gate) {
      if (this.route === this.safeRoute && this.synced && this.isolated)
        this.next("Both workers are clear. Compare all three histories.");
      else {
        this.gate = false;
        this.message =
          "The bridge holds, but the gantry remains energized. Rewind and trace the relief circuit.";
        this.reaction = "alarm";
      }
    }
  }
  recordPoint() {
    if (!this.recording) return;
    const p = {
      t: this.time,
      x: this.x,
      raised: this.raised,
      open: this.valve,
    };
    const last = this.tape.at(-1);
    if (last?.t === p.t) this.tape.pop();
    else if (
      last &&
      last.x === p.x &&
      last.open === p.open &&
      last.raised === p.raised
    )
      return;
    this.tape.push(p);
  }
  rewind() {
    this.hold();
    this.direction = -1;
    if (this.recording) {
      this.recording = false;
      this.tape = [];
      this.valve = false;
      this.message =
        "Recording discarded. Return to the start and record a new take.";
    }
  }
  tick(dt: number, live: boolean, ready: boolean, phase: Phase) {
    if (!this.direction || this.act === 4) return;
    if (
      live &&
      (!ready || phase !== (this.direction < 0 ? "inhale" : "exhale"))
    )
      return;
    if (this.local) {
      this.stepLocal(dt);
      return;
    }
    this.time = Math.min(
      1,
      Math.max(0, this.time + (this.direction * dt) / 6000),
    );
    if (this.time === 0 && this.echo.length && this.direction < 0)
      this.echoRewound = true;
    if (this.time === 0 || this.time === 1) this.direction = 0;
    this.resolveTimelineEnd();
  }
  next(message: string) {
    this.hold();
    this.jumpY = this.jumpVy = 0;
    this.act++;
    this.time = 0;
    this.direction = 0;
    this.x = 85;
    this.raised = false;
    this.message = message;
    this.reaction = "relief";
    this.valve = false;
  }
  clue(i: number, t: number, open: boolean, angle: number) {
    const visible =
      this.difficulty === "Story" ||
      Math.cos(angle) < (this.difficulty === "Expert" ? -0.55 : 0.2);
    if (!open || !visible || t < (failures[i] ?? 0))
      return "Inspect behind the open cover at a later time.";
    if (i === 6) {
      this.inspectedRoute = true;
      return this.crossedWiring
        ? "Rewired distributor: the main bus vents outside. The relief bus now feeds the gantry door."
        : "The relief bus leads outside. The main bus feeds the gantry door.";
    }
    this.evidence.add(i);
    return findings[i];
  }
  apply(i: number) {
    if (i !== this.closest) return "Walk closer to that mechanism.";
    if (this.local) return "Select Lift or Press to change its local time.";
    if (i === 4 && this.act === 3) {
      if (!this.holding)
        return "Rewind to the cyan interval, then use the bypass with your Echo.";
      this.isolated = true;
      this.hold();
      return "Pressure isolated. Trace the distributor and choose the bus that vents outside.";
    }
    if (i === 3) {
      this.component = true;
      return "Spare keeper collected. It fits the counterweight shaft.";
    }
    if (i < 3) {
      if (this.time > 0.12)
        return "Rewind to before the keeper slips (0.58 s).";
      if (
        this.evidence.size < (this.difficulty === "Story" ? 2 : 3) ||
        !this.evidence.has(i)
      )
        return "Inspect the mechanisms and collect timestamped evidence first.";
      if (i === 0 && !this.component)
        return "Find a spare keeper in the parts cabinet.";
      this.repair = i;
      this.reaction = "curious";
      return "Repair committed. Advance time to test the result.";
    }
    if (i === 4 && this.act === 2) {
      if (!this.recording)
        return "Begin a recording at the start of the timeline.";
      this.valve = !this.valve;
      this.recordPoint();
      return this.valve
        ? "Bypass open. Advance time to record an interval, then commit the Echo."
        : "Bypass closed.";
    }
    if (i === 5) {
      if (!this.echoRewound)
        return "Rewind to the start of the committed Echo, then advance into its valve interval.";
      const e = echoAt(this.echo, this.time);
      if (
        !e?.open ||
        Math.abs(e.x - stations[4]) >= 75 ||
        this.time > (this.echo.at(-1)?.t ?? 0)
      )
        return "The lift has no pressure. Move the clock into the recorded valve interval, then use the transfer latch again.";
      if (this.difficulty !== "Story" && !this.inspectedRoute)
        return "Inspect the distributor before transferring power.";
      if (
        this.difficulty === "Expert" &&
        (this.time < 0.35 || this.time > 0.65)
      )
        return "Transfer is available from 1.68 to 3.12 s.";
      if (this.recording) return "Commit the Echo first.";
      this.hold();
      this.aboard = true;
      this.x = stations[5];
      this.raised = false;
      this.jumpY = this.jumpVy = 0;
      return "Echo locked on the bypass. Advance the lift. Only the selected machine moves.";
    }
    if (i === 7) {
      if (!this.isolated)
        return "Use the bypass while the Echo is holding it first.";
      if (!this.raised) return "Climb to the release platform.";
      if (!this.inspectedRoute || !this.route)
        return "Trace and select a circuit at the distributor.";
      this.gate = true;
      return "Gate release set. Advance to the end to test both rescues.";
    }
    return "Inspect the distributor to trace the circuit.";
  }
  record() {
    if (this.act !== 2 || this.local) return;
    if (!this.recording) {
      if (this.time > 0.02) {
        this.message = "Rewind to the start before recording.";
        return;
      }
      this.hold();
      this.echoRewound = false;
      this.echo = [];
      this.tape = [];
      this.recording = true;
      this.valve = false;
      this.recordPoint();
      this.message =
        "Recording your robot. Open the bypass and advance the clock.";
      return;
    }
    const expert = this.difficulty === "Expert";
    const usable = this.tape.some((p, i) => {
      const end = this.tape[i + 1]?.t ?? this.time;
      return (
        p.open &&
        Math.abs(p.x - stations[4]) < 75 &&
        Math.min(end, expert ? 0.65 : 1) - Math.max(p.t, expert ? 0.35 : 0) >=
          0.05
      );
    });
    if (!usable) {
      this.message =
        "Stay beside the open valve and advance through the midpoint before committing.";
      return;
    }
    this.echoRewound = false;
    this.echo = this.tape.map((p) => ({ ...p }));
    this.echo.push({
      t: this.time,
      x: this.x,
      raised: this.raised,
      open: this.valve,
    });
    this.recording = false;
    this.valve = false;
    this.hold();
    this.message =
      "Echo committed. Rewind, walk to the latch, then advance into the recorded interval.";
    this.reaction = "surprised";
  }
  toSave() {
    return {
      act: this.act,
      time: this.time,
      x: this.x,
      raised: this.raised,
      difficulty: this.difficulty,
      evidence: [...this.evidence],
      causalityOrder: this.causalityOrder,
      component: this.component,
      repair: this.repair,
      route: this.route,
      gate: this.gate,
      inspectedRoute: this.inspectedRoute,
      echo: this.echo,
      synced: this.synced,
      lift: this.lift,
      press: this.press,
      target: this.target,
      aboard: this.aboard,
      isolated: this.isolated,
      echoRewound: this.echoRewound,
      crossedWiring: this.crossedWiring,
      message: this.message,
    };
  }
  static fromSave(raw: unknown): Adventure | null {
    if (!raw || typeof raw !== "object") return null;
    const d = raw as Record<string, unknown>;
    if (typeof d.act !== "number" || d.act < 1 || d.act > 4) return null;
    const a = new Adventure(Boolean(d.crossedWiring));
    a.act = d.act;
    a.time = typeof d.time === "number" ? Math.min(1, Math.max(0, d.time)) : 1;
    a.x = typeof d.x === "number" ? Math.min(1060, Math.max(30, d.x)) : 85;
    a.raised = Boolean(d.raised);
    if (
      d.difficulty === "Story" ||
      d.difficulty === "Standard" ||
      d.difficulty === "Expert"
    )
      a.difficulty = d.difficulty;
    if (Array.isArray(d.evidence))
      a.evidence = new Set(d.evidence.filter((n) => typeof n === "number"));
    if (Array.isArray(d.causalityOrder))
      a.causalityOrder = d.causalityOrder.filter((n) => typeof n === "number");
    a.component = Boolean(d.component);
    a.repair = typeof d.repair === "number" ? d.repair : -1;
    a.route = typeof d.route === "string" ? d.route : "";
    a.gate = Boolean(d.gate);
    a.inspectedRoute = Boolean(d.inspectedRoute);
    if (Array.isArray(d.echo)) a.echo = d.echo as EchoPoint[];
    a.synced = Boolean(d.synced);
    a.isolated = Boolean(d.isolated);
    a.aboard = a.act === 2 && Boolean(d.aboard);
    a.lift = typeof d.lift === "number" ? Math.max(0, Math.min(1, d.lift)) : 0;
    a.press =
      typeof d.press === "number" ? Math.max(0, Math.min(1, d.press)) : 1;
    a.target = d.target === "Press" ? "Press" : "Lift";
    a.echoRewound = Boolean(d.echoRewound);
    if (typeof d.message === "string") a.message = d.message;
    return a;
  }
}
