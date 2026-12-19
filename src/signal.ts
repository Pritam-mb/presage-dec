export type Phase = "inhale" | "exhale" | "unknown";
type Point = { t: number; y: number };
export class Signal {
  points: Point[] = [];
  phase: Phase = "unknown";
  marks: number[] = [];
  feedback = "";
  threshold = 0;
  last = 0;
  validAt = 0;
  running = false;
  warmMs = 0;
  edge = 0;
  private lastValid = 0;
  private lastMark = 0;
  private since = 0;
  private candidate: Phase = "unknown";
  private previous: Phase = "unknown";
  private armedAt = 0;
  beginMove(now: number) {
    this.armedAt = now;
    this.phase = this.candidate = this.previous = "unknown";
    this.edge = 0;
  }

  // Keep accepted calibration work separate from evidence for a new command.
  clearDirection() {
    this.points = [];
    this.phase = this.previous = this.candidate = "unknown";
    this.edge = this.since = 0;
  }
  invalidate() {
    this.clearDirection();
    this.validAt = 0;
  }
  recalibrate() {
    this.threshold = 0;
    this.marks = [];
    this.feedback = "";
    this.lastMark = 0;
    this.clearDirection();
  }
  fresh(now: number) {
    return (
      this.running &&
      this.validAt > 0 &&
      now - this.validAt < 1500 &&
      this.points.length > 1 &&
      now - this.last < 1200 &&
      now - this.last >= -80
    );
  }
  ready(now: number) {
    return !!this.threshold && this.fresh(now);
  }
  private change(ms: number) {
    const end = this.points.at(-1);
    if (!end) return 0;
    const start = this.points.find((p) => p.t >= end.t - ms);
    return start && end.t - start.t >= ms * 0.7 ? end.y - start.y : 0;
  }
  mark(now: number) {
    if (this.threshold) return;
    const slope = this.change(700);
    if (
      !this.fresh(now) ||
      now - this.last > 500 ||
      !slope ||
      this.last - this.lastMark < 700
    ) {
      this.feedback = "Wait for the line to move steadily, then tap again.";
      return;
    }
    if (!this.marks.length) {
      this.marks.push(slope);
      this.lastMark = this.last;
      this.feedback = "";
      return;
    }
    const inhale = this.marks[0];
    const ratio = -slope / inhale;
    if (ratio < 0.15 || ratio > 6) {
      this.feedback =
        "Inhale saved. Tap midway through a natural exhale, or retry.";
      return;
    }
    this.threshold = (inhale - slope) * 0.5 * 0.23;
    this.marks.push(-slope);
    this.feedback = "";
    this.clearDirection();
  }
  sample(t: number, y: number, stable: boolean, now: number): Phase {
    if (
      !Number.isFinite(t) ||
      t <= this.last ||
      t > now + 80 ||
      now - t >= 1200
    )
      return "unknown";
    const gap = t - this.last;
    this.last = t;
    if (
      !this.running ||
      !this.validAt ||
      now - this.validAt >= 1500 ||
      !Number.isFinite(y)
    ) {
      this.invalidate();
      return "unknown";
    }
    const elapsed = t - this.lastValid;
    this.lastValid = t;
    if (gap > 500 || elapsed > 500) this.clearDirection();
    // Only credit contiguous accepted samples. Never count a missing interval.
    if (elapsed > 15000 && !this.threshold && this.warmMs < 30000) {
      this.warmMs = 0;
      this.recalibrate();
    }
    if (elapsed <= 500) this.warmMs = Math.min(30000, this.warmMs + elapsed);
    if (!stable || this.warmMs < 30000) {
      this.clearDirection();
      return "unknown";
    }
    const prev = this.points.at(-1);
    this.points.push({
      t,
      y: prev ? prev.y + (y - prev.y) * (1 - Math.exp(-gap / 140)) : y,
    });
    while (this.points[0].t < t - 6000) this.points.shift();
    if (!this.threshold || t - this.armedAt < 400) return "unknown";
    const d = this.change(400) / this.threshold;
    const dir =
      Math.abs(d) < 1 || Math.abs(d) > 9
        ? "unknown"
        : d > 0
          ? "inhale"
          : "exhale";
    if (dir !== this.candidate) {
      this.since = t;
      this.candidate = dir;
      this.phase = "unknown";
    }
    if (dir !== "unknown" && t - this.since >= 160) {
      this.phase = dir;
      if (dir !== this.previous) {
        this.previous = dir;
        this.edge = t;
        return dir;
      }
    }
    return "unknown";
  }
}
