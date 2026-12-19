import type { Phase } from "./signal.ts";
export type Mode = "keyboard" | "live";
export class Room {
  time = 1;
  speed = 0;
  locked = false;
  started = false;
  armed = false;
  paused = false;
  since = 0;
  private lostMs = 0;
  mode: Mode = "keyboard";
  get won() {
    return this.time === 1 && this.locked;
  }
  get decision() {
    return !this.speed && this.time === 0;
  }
  reset() {
    Object.assign(this, new Room(), { mode: this.mode });
  }
  switch(mode: Mode) {
    this.mode = mode;
    this.lostMs = 0;
    this.armed = false;
    this.paused = !!this.speed;
  }
  action(now: number) {
    if (this.won) {
      this.reset();
      return;
    }
    if (this.speed) {
      this.paused = !this.paused;
      return;
    }
    if (this.decision && !this.locked) {
      this.locked = true;
      return;
    }
    if (this.mode === "live") {
      this.armed = !this.armed;
      this.since = now;
    } else this.move(this.time ? "inhale" : "exhale", "keyboard", now);
  }
  move(phase: Phase, source: Mode, t: number) {
    if (this.mode !== source || this.speed || this.won) return;
    if (source === "live" && (!this.armed || t <= this.since)) return;
    if (phase !== (this.time ? "inhale" : "exhale")) return;
    this.armed = false;
    this.started = true;
    this.speed = this.time ? -1 : 1;
  }
  acceptsPhase(phase: Phase) {
    return this.speed < 0
      ? phase === "inhale"
      : this.speed > 0 && phase === "exhale";
  }
  tick(dt: number, ready: boolean, wallMs = dt, phase?: Phase) {
    if (this.mode === "live" && !ready) {
      this.lostMs += wallMs;
      if (this.lostMs >= 1200) {
        this.armed = false;
        if (this.speed) this.paused = true;
      }
      return;
    }
    this.lostMs = 0;
    if (this.paused || !this.speed) return;
    if (this.mode === "live" && phase !== undefined) {
      if (!this.acceptsPhase(phase)) return;
    }
    this.time = Math.max(
      0,
      Math.min(
        1,
        this.time + (this.speed * dt) / (this.speed < 0 ? 3100 : 4800),
      ),
    );
    if (this.time === 0 || this.time === 1) this.speed = 0;
  }
}
export function pose(t: number, locked: boolean) {
  const u = (a: number, b: number) =>
    Math.max(0, Math.min(1, (t - a) / (b - a)));
  return {
    drop: locked
      ? 0
      : Math.min(202, 202 * u(0.16, 0.44) ** 2) + 370 * u(0.44, 0.76) ** 2,
    angle: locked ? 0 : 67 * u(0.44, 0.72) ** 1.6,
    x: 330 + 64 * u(0.02, 0.42) + (locked ? 662 * u(0.42, 0.96) : 0),
    pin: locked ? 0 : -45 * u(0.04, 0.16),
  };
}
