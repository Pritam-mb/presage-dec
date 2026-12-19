export const clamp = (x: number, l = 0, h = 1) => Math.min(h, Math.max(l, x));
type Point = { t: number; y: number };
const median = (a: number[]) =>
  [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
export function sampleCurve(points: Point[], u: number) {
  if (!points.length) return 0;
  let l = 0,
    h = points.length - 1;
  while (l < h) {
    const m = (l + h) >> 1;
    if (points[m].t < u) l = m + 1;
    else h = m;
  }
  const b = points[l],
    a = points[Math.max(0, l - 1)];
  return a.y + (b.y - a.y) * clamp((u - a.t) / (b.t - a.t || 1));
}
export function sharedStep(
  tooth: number,
  a: number,
  b: number,
  power: number,
  wide = false,
) {
  const lo = (tooth ? 0.5 : 0.2) - (wide ? 0.1 : 0),
    hi = (tooth ? 0.93 : 0.65) + (wide ? 0.07 : 0);
  return Math.min(
    Math.max(0, clamp(b, lo, hi) - clamp(a, lo, hi)),
    Math.max(0, power),
  );
}
export class PressHall {
  z = 0;
  wheel = 0;
  delay = 0.1;
  tooth = 0;
  score = 0;
  wide = false;
  armed = false;
  running = false;
  latest: Point[] = [];
  pinned: Point[] = [];
  status = "Observe three natural cycles.";
  duration = 2000;
  opening: Point[] = [];
  lastOpening: Point[] = [];
  private completeStart = false;
  private peaks: number[] = [];
  private lows: number[] = [];
  private durations: number[] = [];
  private path: Point[] = [];
  private direction = 0;
  private extreme = 0;
  private start = 0;
  private high = 0;
  private power = 0;
  private last = 0;
  private previousZ = 0;
  private tick = 0;
  get calibrated() {
    return this.peaks.length >= 3;
  }
  interrupt() {
    this.completeStart = false;
    this.opening = [];
    this.path = [];
    this.direction = this.last = this.tick = 0;
    this.running = this.armed = false;
    this.score = this.wheel = 0;
    this.latest = [];
  }
  pin() {
    if (this.latest.length) {
      this.pinned = this.latest.map((p) => ({ ...p }));
      this.status = "Echo pinned. Arm the clutch for the next inhale.";
    }
  }
  arm() {
    if (this.pinned.length && this.tooth < 2 && !this.running) {
      this.armed = true;
      this.status = "Armed for the next inhale.";
    }
  }
  push(t: number, y: number, band: number) {
    if (!Number.isFinite(t + y + band) || band <= 0 || t <= this.last) return;
    if (this.last && t - this.last > 500) this.interrupt();
    if (!this.path.length) {
      this.path = [{ t, y }];
      this.last = t;
      this.extreme = 0;
      return;
    }
    this.path.push({ t, y });
    if (this.path.length > 3600) {
      this.interrupt();
      return;
    }
    const p = this.path[this.extreme];
    if (!this.direction) {
      if (Math.abs(y - p.y) > band) {
        this.direction = Math.sign(y - p.y);
        this.extreme = this.path.length - 1;
        this.path = this.path.slice(-1);
        this.extreme = 0;
      }
    } else if ((y - p.y) * this.direction >= 0)
      this.extreme = this.path.length - 1;
    else if (Math.abs(y - p.y) > band && t - p.t >= 100) {
      const first = this.path[0],
        dt = p.t - first.t,
        travel = (p.y - first.y) * this.direction;
      const valid =
        this.completeStart && dt >= 400 && dt <= 12000 && travel > band * 5;
      if (this.direction > 0) {
        if (valid) {
          this.peaks.push(p.y);
          this.lows.push(first.y);
          this.durations.push(dt);
          if (this.peaks.length > 7) {
            this.peaks.shift();
            this.lows.shift();
            this.durations.shift();
          }
          this.duration = median(this.durations);
        }
        if (this.running) {
          this.lastOpening = this.opening.slice();
          let best = 0,
            bestDelay = this.delay;
          for (let mark = 0; mark <= 65; mark++) {
            let hi = 0,
              pow = 0,
              total = 0;
            for (const q of this.opening) {
              const next = Math.max(hi, q.y),
                en = sampleCurve(this.pinned, (q.t - mark / 100) / 0.55);
              total += sharedStep(this.tooth, hi, next, en - pow, this.wide);
              hi = next;
              pow = en;
            }
            if (total > best) {
              best = total;
              bestDelay = mark / 100;
            }
          }
          this.status =
            best >= 0.24
              ? "Missed the teeth. Try the cyan marker at " +
                Math.round(bestDelay * 100) +
                "%."
              : "Missed the teeth. Try Wide teeth or replace the Echo.";
          this.running = false;
          this.score = 0;
        }
      } else {
        if (
          valid &&
          this.calibrated &&
          travel > 0.55 * (median(this.peaks) - median(this.lows))
        ) {
          let drop = 0;
          this.latest = this.path.slice(0, this.extreme + 1).map((q) => {
            drop = Math.max(drop, first.y - q.y);
            return { t: (q.t - first.t) / dt, y: clamp(drop / travel) };
          });
          if (!this.pinned.length)
            this.status = "Exhale captured. Pin it at the valve.";
        }
        if (this.armed) {
          this.armed = false;
          this.running = true;
          this.start = p.t;
          this.high = 0;
          this.opening = [];
          this.power = this.score = 0;
        }
      }
      this.completeStart = true;
      this.direction = -this.direction;
      this.path = this.path.slice(this.extreme);
      this.extreme = this.path.length - 1;
    }
    if (this.calibrated) {
      this.z = clamp(
        (y - median(this.lows)) / (median(this.peaks) - median(this.lows) || 1),
      );
      if (!this.tick) this.tick = this.last;
      while (this.tick + 1000 / 60 <= t) {
        this.tick += 1000 / 60;
        if (!this.running || this.tick < this.start) continue;
        const z =
          this.previousZ +
          (this.z - this.previousZ) *
            clamp((this.tick - this.last) / (t - this.last));
        this.opening.push({
          t: (this.tick - this.start) / this.duration,
          y: z,
        });
        const next = Math.max(z, this.high);
        const power = sampleCurve(
          this.pinned,
          ((this.tick - this.start) / this.duration - this.delay) / 0.55,
        );
        this.score += sharedStep(
          this.tooth,
          this.high,
          next,
          power - this.power,
          this.wide,
        );
        this.high = next;
        this.wheel = this.power = power;
        if (this.score >= 0.24) {
          this.tooth++;
          this.score = 0;
          this.running = false;
          this.status =
            this.tooth === 2
              ? "Worker rescued. Both catches locked."
              : "Lower tooth locked. Move the cyan marker later for the upper catch.";
        }
      }
      if (!this.running) this.wheel = this.direction < 0 ? 1 - this.z : 0;
    }
    this.previousZ = this.z;
    this.last = t;
  }
}
