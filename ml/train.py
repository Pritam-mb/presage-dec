"""Fit one player's optional breath model from separately recorded, marked trials."""
import argparse
import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ["shortTrend", "longTrend", "relativePosition", "variation", "range", "ageSeconds"]
CLASSES = ["exhale", "inhale", "unknown"]


def load(path):
    report = json.loads(path.read_text(encoding="utf-8-sig"))
    exp = report.get("experiment", {})
    if exp.get("version") != 1 or exp.get("features") != FEATURES:
        raise ValueError(f"{path.name}: requires a new timing trial export")
    marks = exp["marks"]
    if len(marks) < 4 or any(m["phase"] not in CLASSES[:2] for m in marks):
        raise ValueError(f"{path.name}: mark at least two inhale/exhale cycles")
    if any(a["t"] >= b["t"] or a["phase"] == b["phase"] for a, b in zip(marks, marks[1:])):
        raise ValueError(f"{path.name}: marks must alternate in chronological order")
    return report["startMs"], exp


def labelled(exp):
    marks = exp["marks"]
    for row in exp["rows"]:
        t = row["t"]
        if not marks[0]["t"] <= t <= marks[-1]["t"]:
            continue
        latest = next(m for m in reversed(marks) if m["t"] <= t)
        # Approximate the ambiguous turning region around independently marked onsets.
        near = any(abs(t - m["t"]) <= 200 for m in marks)
        yield row, "unknown" if near else latest["phase"]


def fit(sessions):
    data = [(r["x"], y) for s in sessions for r, y in labelled(s) if r["x"] is not None]
    if {y for _, y in data} != set(CLASSES):
        raise ValueError("Training fold needs usable windows for all three labels")
    x, y = zip(*data)
    return make_pipeline(StandardScaler(), LogisticRegression(class_weight="balanced", max_iter=1000)).fit(x, y)


def evaluate(exp, model):
    records = list(labelled(exp))
    if not records:
        raise ValueError("No samples within marked intervals")
    predictions = []
    for row, _ in records:
        phase = "unknown"
        if row["x"] is not None:
            probs = model.predict_proba([row["x"]])[0]
            if max(probs) >= 0.65:
                phase = str(model.classes_[np.argmax(probs)])
        predictions.append(phase)
    def metrics(phases):
        edges = []
        last = None
        segment = None
        correct = 0
        for (row, label), phase in zip(records, phases):
            correct += phase == label
            if row["segment"] != segment or row["x"] is None:
                last = None
            segment = row["segment"]
            if phase != "unknown" and phase != last:
                edges.append((row["received"], phase))
                last = phase
        # Each event belongs to one manually marked phase, before the next onset.
        delays, wrong, extras, missed = [], 0, 0, 0
        marks = exp["marks"]
        for a, b in zip(marks, marks[1:]):
            events = [(t, p) for t, p in edges if a["t"] <= t < b["t"]]
            hits = [t-a["t"] for t, p in events if p == a["phase"]]
            wrong += sum(p != a["phase"] for _, p in events)
            extras += max(0, len(hits)-1)
            if hits:
                delays.append(hits[0])
            else:
                missed += 1
        return dict(agreement=correct/len(records), samples=len(records), wrong_direction_events=wrong,
                    duplicate_events=extras, missed_onsets=missed, matched_onsets=len(delays),
                    median_delay_ms=float(np.median(delays)) if delays else None,
                    p90_delay_ms=float(np.percentile(delays, 90)) if delays else None)
    return {"baseline": metrics([r["baseline"] for r, _ in records]), "model": metrics(predictions)}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("sessions", nargs="+", type=Path)
    cli.add_argument("--out", type=Path, required=True)
    args = cli.parse_args()
    sessions = dict(load(p) for p in args.sessions)
    if len(sessions) != len(args.sessions) or len(sessions) < 3:
        cli.error("Supply at least three distinct recording sessions from the same consenting player")
    for i, (key, session) in enumerate(sessions.items(), 1):
        estimator = fit(s for k, s in sessions.items() if k != key)
        print(json.dumps({"held_out_session": i, **evaluate(session, estimator)}))
    final = fit(sessions.values())
    scale, lr = final.steps[0][1], final.steps[1][1]
    artifact = dict(version=1, features=FEATURES, classes=lr.classes_.tolist(), mean=scale.mean_.tolist(),
                    scale=scale.scale_.tolist(), weights=lr.coef_.tolist(), intercept=lr.intercept_.tolist())
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(artifact, allow_nan=False), encoding="utf-8")


if __name__ == "__main__":
    main()
