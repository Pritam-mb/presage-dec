import {
  BreathWindow,
  features,
  predict,
  type Model,
} from "./ml/breath-inference.ts";
import type { Phase } from "./signal.ts";
import type { TrialSample } from "./camera.ts";

type Mark = { phase: Exclude<Phase, "unknown">; atMs: number };

export class BreathTrial {
  readonly startMs: number;
  samples: TrialSample[] = [];
  marks: Mark[] = [];
  finished = false;
  shuttleTime = 1;
  cycleCount = 0;
  mode: "rewind" | "advance" | "hold" = "rewind";
  awaitingExhale = false;
  setMode(mode: BreathTrial["mode"]) {
    this.mode = mode;
    this.awaitingExhale = false;
  }
  scrubTime = 0.44;
  private previous: TrialSample | undefined;
  private scrubAnchor = 0;
  private chestAnchor = 0;
  mappingTrace: {
    atMs: number;
    shuttle: number;
    mode: BreathTrial["mode"];
    cycles: number;
    scrub: number;
  }[] = [];

  private window = new BreathWindow();
  private model?: Model;
  private segment = 0;
  private rows: {
    t: number;
    received: number;
    segment: number;
    baseline: Phase;
    x: number[] | null;
    prediction: ReturnType<typeof predict>;
  }[] = [];
  constructor(startMs: number, model?: Model) {
    this.model = model;
    this.startMs = startMs;
  }

  checkTime(now: number) {
    if (now - this.startMs >= 300000) this.finished = true;
  }

  sample(point: TrialSample) {
    this.checkTime(point.receivedMs);
    if (this.finished) return;
    this.samples.push(point);
    const x = this.window.push(point);
    this.rows.push({
      t: point.sampleMs - this.startMs,
      received: point.receivedMs - this.startMs,
      segment: this.segment,
      baseline: point.phase,
      x,
      prediction: this.model ? predict(this.model, x) : null,
    });
    const previous = this.previous;
    if (
      point.filteredValue != null &&
      Number.isFinite(point.calibrationSlope) &&
      point.calibrationSlope !== 0
    ) {
      const dt = previous ? point.sampleMs - previous.sampleMs : 0;
      if (!previous || dt <= 0 || dt > 500) {
        this.chestAnchor = point.filteredValue;
        this.scrubAnchor = this.scrubTime;
      } else {
        // One calibrated excursion inspects a tenth of the timeline around impact.
        this.scrubTime = Math.max(
          0.34,
          Math.min(
            0.54,
            this.scrubAnchor -
              (0.1 * (point.filteredValue - this.chestAnchor)) /
                point.calibrationSlope,
          ),
        );
      }
      if (!previous || dt <= 0 || dt > 500) this.awaitingExhale = false;
      if (this.mode !== "hold" && point.edge === "inhale")
        this.awaitingExhale = true;
      if (
        this.mode !== "hold" &&
        point.edge === "exhale" &&
        this.awaitingExhale
      ) {
        this.shuttleTime = Math.max(
          0,
          Math.min(
            1,
            this.shuttleTime + (this.mode === "rewind" ? -0.125 : 0.125),
          ),
        );
        this.cycleCount++;
        this.awaitingExhale = false;
      }
      this.previous = point;
    } else {
      this.previous = undefined;
      this.awaitingExhale = false;
    }
    this.mappingTrace.push({
      atMs: point.sampleMs,
      shuttle: this.shuttleTime,
      mode: this.mode,
      cycles: this.cycleCount,
      scrub: this.scrubTime,
    });
  }

  interrupt() {
    this.segment++;
    this.window.clear();
    this.previous = undefined;
    this.awaitingExhale = false;
  }

  mark(phase: Mark["phase"], atMs: number) {
    this.checkTime(atMs);
    if (!this.finished) this.marks.push({ phase, atMs });
  }

  report() {
    const edges = this.samples.filter((point) => point.edge !== "unknown");
    let next = 0;
    const matchWindowMs = 1500;
    const comparisons = this.marks.map((mark) => {
      let best = -1;
      let distance = Infinity;
      for (let i = next; i < edges.length; i++) {
        const delay = edges[i].receivedMs - mark.atMs;
        if (delay > matchWindowMs) break;
        if (Math.abs(delay) <= matchWindowMs && Math.abs(delay) < distance) {
          best = i;
          distance = Math.abs(delay);
        }
      }
      if (best < 0) return { ...mark, detected: null, delayMs: null };
      next = best + 1;
      return {
        ...mark,
        detected: edges[best].edge,
        delayMs: edges[best].receivedMs - mark.atMs,
      };
    });
    const delays = comparisons
      .flatMap((row) =>
        row.detected === row.phase && row.delayMs !== null ? [row.delayMs] : [],
      )
      .sort((a, b) => a - b);
    const percentile = (fraction: number) =>
      delays.length ? delays[Math.ceil(fraction * delays.length) - 1] : null;
    return {
      experiment: {
        version: 1,
        features,
        rows: this.rows,
        marks: this.marks.map((m) => ({
          t: m.atMs - this.startMs,
          phase: m.phase,
        })),
      },
      stableSamples: this.samples.filter((sample) => sample.stable).length,
      totalSamples: this.samples.length,
      acceptedCycles: this.cycleCount,
      matchedCorrectOnsetDelayMs: {
        count: delays.length,
        median: percentile(0.5),
        p90: percentile(0.9),
      },
      sdkVersion: "3.5.0",
      startMs: this.startMs,
      matchWindowMs,
      reference:
        "Player-marked onset. Each mark uses the nearest unused ordered detection by receipt time, regardless of direction.",
      mappingTrace: this.mappingTrace,
      comparisons,
      correct: comparisons.filter((row) => row.phase === row.detected).length,
      unmatchedDetections:
        edges.length -
        comparisons.filter((row) => row.detected !== null).length,
      samples: this.samples,
    };
  }
}
