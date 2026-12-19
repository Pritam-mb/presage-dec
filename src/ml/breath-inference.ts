import type { TrialSample } from "../camera.ts";
import type { Phase } from "../signal.ts";

export const features = [
  "shortTrend",
  "longTrend",
  "relativePosition",
  "variation",
  "range",
  "ageSeconds",
] as const;
export interface Model {
  version: number;
  features: string[];
  classes: Phase[];
  mean: number[];
  scale: number[];
  weights: number[][];
  intercept: number[];
}
export function readModel(json: string): Model {
  const m = JSON.parse(json);
  const vector = (v: unknown, n: number) =>
    Array.isArray(v) && v.length === n && v.every(Number.isFinite);
  if (
    m?.version !== 1 ||
    JSON.stringify(m.features) !== JSON.stringify(features) ||
    JSON.stringify(m.classes) !== '["exhale","inhale","unknown"]' ||
    !vector(m.mean, features.length) ||
    !vector(m.scale, features.length) ||
    m.scale.some((v: number) => v <= 0) ||
    !Array.isArray(m.weights) ||
    m.weights.length !== 3 ||
    !m.weights.every((r: unknown) => vector(r, features.length)) ||
    !vector(m.intercept, 3)
  )
    throw new Error("Incompatible breath model");
  return m;
}

export class BreathWindow {
  private points: TrialSample[] = [];
  clear() {
    this.points = [];
  }
  push(p: TrialSample): number[] | null {
    const age = p.receivedMs - p.sampleMs;
    if (
      !p.running ||
      !p.stable ||
      p.validationCode !== 0 ||
      !p.validAtMs ||
      p.receivedMs - p.validAtMs >= 1500 ||
      p.validAtMs - p.receivedMs > 80 ||
      !Number.isFinite(age) ||
      age < -80 ||
      age >= 1200 ||
      !Number.isFinite(p.value) ||
      p.filteredValue == null ||
      !Number.isFinite(p.calibrationSlope) ||
      !p.calibrationSlope
    ) {
      this.clear();
      return null;
    }
    const last = this.points.at(-1);
    if (
      last &&
      (p.sampleMs <= last.sampleMs || p.sampleMs - last.sampleMs > 500)
    )
      this.clear();
    this.points.push(p);
    while (this.points[0].sampleMs < p.sampleMs - 3000) this.points.shift();
    if (p.sampleMs - this.points[0].sampleMs < 2000) return null;
    const values = this.points.map(
      (q) => (q.value - this.points[0].value) / p.calibrationSlope,
    );
    const end = values.at(-1)!,
      lo = Math.min(...values),
      hi = Math.max(...values);
    const trend = (ms: number) => {
      const i = this.points.findIndex((q) => q.sampleMs >= p.sampleMs - ms);
      return (
        (end - values[i]) /
        Math.max(0.001, (p.sampleMs - this.points[i].sampleMs) / 1000)
      );
    };
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    return [
      trend(500),
      trend(1500),
      (end - lo) / (hi - lo || 1),
      Math.sqrt(
        values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length,
      ),
      hi - lo,
      age / 1000,
    ];
  }
}

export function predict(model: Model, row: number[] | null) {
  if (!row || !row.every(Number.isFinite)) return null;
  const logits = model.weights.map((w, i) =>
    w.reduce(
      (s, v, j) => s + (v * (row[j] - model.mean[j])) / model.scale[j],
      model.intercept[i],
    ),
  );
  const exp = logits.map((x) => Math.exp(x - Math.max(...logits))),
    sum = exp.reduce((a, b) => a + b);
  if (!Number.isFinite(sum)) return null;
  const probabilities = exp.map((x) => x / sum),
    best = probabilities.indexOf(Math.max(...probabilities));
  return {
    phase: probabilities[best] >= 0.65 ? model.classes[best] : "unknown",
    probabilities,
  };
}
