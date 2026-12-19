# ONE BREATH BACK — Final Game & Engineering Specification

**Version:** 1.0  
**Updated:** 14 December 2026  
**Status:** Working game prototype; real breath-controlled end-to-end rescue **not yet verified**  
**Target:** Presage SmartSpectra SDK Challenge — Round Two  
**Contest deadline:** 27 December 2026, 11:59 PM Pacific Standard Time (**28 December, 1:29 PM IST**). Target release **by 26–27 December IST**, with time for fixes.

> **Creative premise:** *One moment. One mistake. One breath to change everything.*  
> A courier is trapped at a collapsing clockwork bridge. The player's real breathing rewinds the accident, creates a chance to repair one tiny mechanical fault, and lets time advance toward a different future.

---

## 0. Executive decision: what to build

Create **one exceptional 6–8-minute cinematic puzzle game**, not a platform, health dashboard, or collection of minigames. The game must be playable end-to-end through **real, live** SmartSpectra-derived breathing input. A keyboard alternative is provided for accessibility and testing, **not presented as evidence of live SDK use**.

### Four non-negotiable pillars

1. **Live physiology is the controller.** Measured inhale/exhale phases change the flow of time; low-quality input freezes the world rather than inventing movement.
2. **A causal puzzle, not an animation.** The player rewinds, finds the failed counterweight pin, intervenes in a forgiving time window, and advances the altered timeline.
3. **A memorable ending.** Original and rescued timelines play side-by-side on the same simulation clock, revealing how one intervention changed the outcome.
4. **Reliable, honest engineering.** Show real signal processing, report calibration success, phase agreement, delays and failed trials. Synthetic data may be used in automated tests, never misrepresented as live gameplay.

### Design constraints

- Build a new Round Two project. Do **not** republish or resubmit SpoofLab or treat its source as the new entry.
- Keep the existing Electron + TypeScript architecture and deterministic `pose(t, locked)` simulation where practical.
- Keep the game set in **one original industrial clockwork room**. Make it gorgeous rather than adding numerous incomplete levels.
- Use **normal comfortable breathing**. No forced prolonged breath holds, hyperventilation challenges, medical, stress, or mental-state claims.
- SmartSpectra is the source of live physiological samples. The game interprets them; it does **not** claim the SDK itself provides inhale/exhale classification.

---

## 1. Current baseline (reported; verify on the final target computer)

| Subsystem | Current state | Action |
|---|---|---|
| Electron shell, preload, CSP, local API key | Implemented | Test clean install + permissions |
| `src/camera.ts` SmartSpectra lifecycle and `upperTrace` decode | Implemented | Debug sample timing, quality and stability |
| `src/signal.ts` warm-up, smoothing and polarity calibration | Implemented | Validate against **real human breathing** |
| `src/game.ts` reversible timeline and counterweight/pin/courier | Implemented, unit-tested | Preserve deterministic state |
| `src/world.ts`, `src/app.ts`, SVG room | Implemented | Add art depth, storytelling, responsive feedback |
| `src/audio.ts` synthesized effects | Implemented | Adaptive environmental sound |
| Keyboard mode and compare-paths scrubber | Implemented and smoke-tested | Keep; extend cinematic finale |
| Sensor tests / simulated breath walkthrough | Implemented | Continue as automated regression only |
| Real sensor evidence | SDK loaded, 6 metrics packets, 8 chest timestamps; 0 stable samples in a 75s trial | **Blocking issue** |
| Full live rescue with real breath | **Not demonstrated** | **P0; must prove before polish** |
| Windows dependency installation | `dist` absent / CLI shims absent in reported workspace | `npm ci` on target OS, then build/tests |

**Source of truth:** The local repository and new logs. This spec does **not** assert that the reported implementation has been independently audited.

---

## 2. Final player experience (storyboard)

### Scene A — The Fracture (20–35 seconds)

- Start in a dark, quiet clockwork foundry: massive gears, suspended counterweight, steam and distant mechanical ticks.
- Introduce a tiny courier crossing toward a bridge. A pin slowly loosens; the counterweight slips; the bridge rotates and fails.
- Freeze at the instant of danger; sound drops to a low pulse; dust hangs in the air.
- Minimal screen text: **“What if one breath could change this moment?”**
- **Skip intro** is always available on repeat sessions.

### Scene B — Link Your Breath (approximately 45–90+ seconds, depending on SDK)

- Explain camera consent and local processing/data retention before opening the camera.
- Display a small framing preview with **visible upper chest**, live camera validation hints, FPS diagnostics and signal status.
- Warm up until usable SDK breathing data are available. **Do not promise instant control.** Breathing confidence has an approximately **30-second** analysis window.
- Ask the player to breathe naturally. Offer guided **inhale marker → exhale marker** calibration; learn personal amplitude and polarity.
- Show a small test clock: inhale reverses it; exhale advances it. Ask player to confirm they can control it.
- Provide **Retry calibration**, **Use keyboard**, **Camera off**, **Reduce motion**, and **Mute**.

### Scene C — Undo the Accident (60–120 seconds)

- The environment shifts into the player's control.
- **Inhale:** timeline runs backward and all elements reverse consistently: weight rises, dust reforms, broken planks reconnect, courier walks backward, clock hands turn backward.
- **Exhale:** time runs forward: weight drops, bridge tilts, courier advances, particles fall.
- **Uncertain phase:** pause timeline and show subtle hold feedback; never move randomly.
- Add a translucent **Temporal Echo** showing the original, unmodified outcome, so players can predict what will happen without intervention.

### Scene D — Fix the Cause (30–90 seconds)

- At a clearly marked past moment, the loosened retaining pin becomes selectable.
- Player uses a mouse click, `Space`/`Enter`, or an equivalent accessible action to **lock the pin**. Breath navigates time; the discrete input performs the repair.
- Highlight the causal relationship: pin locked → counterweight stabilized → bridge supports courier.
- Use a **forgiving multi-second intervention window** rather than millisecond reflex timing; allow retry/rewind.

### Scene E — The Rescued Future (30–60 seconds)

- Player moves forward with normal exhalation. The bridge does not fail; courier crosses; industrial tension resolves into warm light and a gentle original musical motif.
- The world must remain deterministic. It is the same time sequence with a changed `locked` state, not a disconnected cutscene.
- Final line: **“You didn't stop time. You changed what came next.”**

### Scene F — Butterfly Effect (30–60 seconds)

- Show **Original timeline** and **Altered timeline** together at one shared time `t` (0–4.8 seconds in current simulation, or updated documented duration).
- In the left timeline the pin loosens and bridge collapses; on the right the pin stays locked and courier crosses.
- A **single causal marker** highlights the intervention moment. Allow a shared scrubber and play/pause.
- End with **Play again**, **Compare paths**, and **How breathing controlled time** (short, optional explainer).

**The side-by-side reveal is the signature screenshot and last scene of the competition demo.**

---

## 3. Visual and audio art direction

**Theme:** *Industrial storybook × cinematic clockwork tragedy × time-reversal magic.* Distinctive original scene rather than imitating a particular commercial game.

| Element | Art direction |
|---|---|
| World | Layered 2.5D foundry: distant scaffolds, foreground trusses, gear silhouettes, mechanical bridge, hanging cables and light shafts |
| Color | Charcoal and desaturated blue-green in disaster; worn bronze and brass machinery; warm amber on rescue |
| Rewind | Delicate cyan-white time trails, reversed dust, ghost afterimages, counter-rotating gears |
| Advance | Warm amber motion trails, forward sparks, natural settling particles |
| Echo | Translucent desaturated original timeline, visibly differentiated from physical world |
| Character | Tiny courier with readable silhouette, idle/balance/walk/surprise/cross animations |
| UI | Minimal HUD over a dominant full-size game scene; no always-open webcam/dashboard |
| Camera UI | Appears during consent, readiness and calibration; collapses to a small indicator during gameplay |
| Sound | Original synthesized clock ticks, metal groans, reverse swells, impact, footsteps and rescue motif |
| Accessibility | Legible status text, keyboard equivalent, no color-only cues, captions, sound mute, reduced motion |

### Mandatory high-impact polish

- A memorable **bridge-collapse freeze-frame** that transitions into player control.
- Reverse particles and gear animation tied to timeline direction.
- Temporal Echo in the scene; avoid confusing it with actual physical objects.
- Camera work: subtle parallax and focal pans **only in scenes that are not distracting during signal capture**.
- A clear, readable pin hit target and hint when first discovered.
- Smooth sound direction changes; avoid abrupt pops on signal loss.
- Beautiful original-vs-rescue comparison as the ending.

**Do not switch to Three.js solely for prestige.** SVG/CSS/WebGL effects can coexist, but preserve deterministic core geometry and reliable 60 FPS game presentation on target hardware.

---

## 4. Sensor engineering: mandatory P0

### Official SDK facts to design around

- Node/Electron SmartSpectra supports a breathing metrics bundle and exposes chest/abdominal traces. The Node example reads `metrics.breathing?.upperTrace?.at(-1)?.value` and related fields.
- The chest trace is a raw movement measurement in arbitrary units. It is **not** already labeled “inhale” or “exhale.”
- Trace data should be aligned with the relevant breathing-rate confidence/stability and validation state; confirm the exact schema in the SDK version installed. Do not assume `upperTrace` has its own `stable` field.
- Breath confidence typically needs a **30-second** measurement window and stable seated framing. Use fresh timestamps and truthful quality messages.
- A single `metrics` event can carry a repeated series of measurements. Inspect full arrays/timestamps and **deduplicate** before extracting or plotting; taking only `.at(-1)` may lose data needed for phase estimates.

### Instrumentation in `src/camera.ts`

Log locally for each diagnostic session:

```text
trial_id, platform, sdk_version, elapsed_ms,
video_fps_delivered, metrics_packet_count,
upper_trace_new_sample_count, upper_trace_last_sample_age_ms,
rate_confidence, rate_stable, validation_code, validation_hint,
processing_delay_ms, dropped_or_repeated_sample_count
```

Do not export identifying video by default. Trace logs are optional, locally stored only with explicit consent.

### Debug zero-stable-sample problem in order

1. Reinstall dependencies on the chosen machine (`npm ci`) and run the build/tests. Fix OS/architecture SDK issues first.
2. Confirm selected camera is actually delivering consistent frames (prefer 25–30 FPS), and that another application is not holding the camera.
3. Improve lighting and frame the visible face + upper chest; mount the camera and keep the participant still and not talking.
4. Observe SDK validation codes and breathing-rate confidence; differentiate **SDK reports unstable** from **application rejects data**.
5. Inspect `metrics.breathing.upperTrace` as a repeated measurement series; determine whether 8 “timestamps” represented 8 events or more samples.
6. Check timestamp units and clock conversions (`timestampUs`, media timestamp, local monotonic clock). Never compare microseconds and milliseconds directly.
7. Test the 30-second contiguous accepted-sample rule. A brief validation warning may be blocking the whole warm-up. **Only relax it if justified by live data; retain quality gating.**
8. After capturing stable data, perform 2-point calibration and one full live rescue; repeat at least twice.

### Gameplay signal state machine

```text
OFF -> CONSENTED -> CAMERA_CHECK -> WARMING_UP -> READY
READY -> CALIBRATING -> CONTROL_ACTIVE
CONTROL_ACTIVE -> QUALITY_HOLD (stale or invalid)
QUALITY_HOLD -> CONTROL_ACTIVE (verified recovery)
QUALITY_HOLD -> RECALIBRATING (prolonged failure)
Any state -> KEYBOARD_MODE (explicit user choice)
```

**Time must freeze immediately when input is invalid.** Separate a short internal grace period for calibration bookkeeping from visible time movement, which must not continue on invalid data. Resume with smoothed velocities, no state teleporting.

### Phase estimator: baseline (before ML)

- Extract deduplicated chest/abdomen trace measurements and timestamps.
- Remove invalid/non-finite values. Apply measured-time-aware filtering, smoothing and slow drift removal using **past samples only**.
- Normalize per participant; learn polarity from explicit inhale/exhale calibration.
- Estimate trend sign/slope and require sustained evidence/hysteresis before switching `INHALE` / `EXHALE`.
- Emit `UNCERTAIN` for ambiguous peaks, stale samples, missing validation, artifacts, or low coverage.
- Estimate end-to-end delay independently: annotated transition -> SDK output -> classified phase -> game response.
- Keep the model's estimated phase, confidence, and source freshness separately inspectable in a diagnostic overlay.

**No reverse/forward animation may advance as though the player inhaled/exhaled when the sensor is in `UNCERTAIN` or `QUALITY_HOLD`.**

---

## 5. ML integration: yes, but only ONE narrowly useful feature

### Final recommendation

**Optional ML feature: Personalized Breath Phase Predictor (PBPP).**  
Use a small model to predict `INHALE`, `EXHALE`, or `TRANSITION/UNCERTAIN` from recent real breathing-trace features. It is not a diagnosis model, emotion detector, stress detector or generative AI feature.

**Decision rule:** Do not implement PBPP until the baseline phase estimator completes live gameplay. Keep PBPP **only if a genuinely held-out evaluation shows a measurable usability improvement** over the deterministic baseline.

### Why this ML is worthwhile

- The challenge's core mechanic depends on phase **responsiveness**, not measuring a clinical vital rate.
- Different participants can have different signal polarity, amplitude, irregular rhythms and noise.
- A small temporal model might reduce wrong direction flips or make transitions less laggy; this is a *hypothesis to test*, not a guaranteed improvement.
- Its engineering contribution can be demonstrated as **baseline vs ML-assisted control**, using real latency and error metrics.

### Data collection protocol

**Do not use SpoofLab's old 13 security trials as a game-training dataset.** Collect new, consenting Round Two breathing-game sessions.

Suggested feasibility dataset (not a statistical guarantee):

- At least **3–5 consenting participants**, if feasible, with **2–3 separate sessions** each and several minutes of natural breathing per session after warm-up.
- Include slow, ordinary and somewhat varying comfortable natural rhythms; no forced hyperventilation or breath holds.
- Save trace timestamps, rate confidence/stability, validation codes, optional camera FPS, calibration events and **independently annotated respiratory-phase transitions**.
- Label phases via observer-timed marks or a carefully reviewed synchronized reference. Keyboard annotations themselves may introduce motion; record that limitation.
- Record each participant/session/device as group metadata. Do not use participant identity, source path, or timestamps that reveal labels as predictor features.
- Keep raw camera video disabled and don't export physiology without separate consent.

### Feature extraction (use only information available up to the prediction timestamp)

At 5–10 model evaluations per second, compute recent causal-window features:

```text
slope_0_5s
slope_1_0s
slope_1_5s
normalized_amplitude_2s
local_peak_trough_distance
short_term_variance
zero_crossing_or_turning_point_count
recent_signal_period_estimate
sample_age_ms
valid_sample_fraction
validation_warning_fraction
breathing_rate_confidence  # available only after warm-up
```

Do **not** treat raw trace amplitude as comparable across people before normalization. Do not use future samples for real-time inference or allow the model to see class/condition labels directly.

### Model comparison

| Candidate | Role | Recommendation |
|---|---|---|
| Deterministic slope + hysteresis | Required baseline | Always keep |
| Logistic Regression | Small interpretable benchmark | Train first |
| Gradient-boosted trees (XGBoost/HistGradientBoosting) | Optional nonlinear comparison | Try if enough independent data |
| 1D CNN/LSTM/Transformer | Heavy sequence model | **Skip for Round Two** unless substantial independent data justify it |

For final deployment, use local inference only. Export a compact validated model (e.g., ONNX if the runtime dependency is acceptable, or a simple coefficient/tree representation consumable by TypeScript). Ensure it cannot bypass the SDK quality gate.

### Proper evaluation (critical)

- **No random window-level split.** Adjacent windows from one breath cycle are highly correlated.
- Hold out whole recording sessions; where data permit, hold out participants entirely. Report both splits distinctly.
- Compare **the exact same held-out sequences** for baseline and ML, with the same signal-quality gate.
- Report: phase accuracy or macro-F1 on labeled valid windows, transition detection error (seconds), **median/p90 latency**, false direction changes per minute, calibration time, full-game completion rate and abstention/quality-hold coverage.
- Report `n` participants, `n` sessions and `n` independently marked transitions. Confidence intervals, if used, must respect recording-group dependence.
- Never present training fit as verified live performance. Explain differences between training, held-out recording and new-person results.

### ML shipping gate (provisional product targets, not scientific claims)

Ship PBPP in the default gameplay path **only if**:

1. Its **false direction flips** drop at least ~20% versus the baseline on independent held-out sessions **without** appreciable worsening of `UNCERTAIN` coverage; and
2. Median phase response latency is **not worse** than the baseline by more than 150–200 ms; and
3. It completes real live rescues at least as reliably as the baseline across tested players; and
4. All SDK quality stops/consent rules still override ML predictions; and
5. The comparison is supported by enough independent labeled events to be meaningful.

If these are not met, **do not ship the trained model as the controller**. Keep it as an optional clearly labeled research experiment or leave it out. A good phase-calibration algorithm is a stronger entry than an inaccurate ML model.

### What NOT to add

- No stress/fear/focus classifier based on these waveforms.
- No LLM narrator, chatbot, generative story branches or agent just to say the game uses AI.
- No biometric identity, authentication, health guidance or medical output.
- No fabricated neural-network accuracy percentage.
- No external AI service without explicit consent, disclosure and an actual gameplay need.

---

## 6. Code architecture & ownership

Preserve working modules where possible; propose these **boundaries**, not a wholesale rewrite:

```text
presage-2/
├── main.cjs                     # Secure Electron shell + SDK main process
├── preload.cjs                  # Minimal validated IPC surface
├── src/
│   ├── camera.ts                # SDK input / metrics / validation / cleanup
│   ├── signal.ts                # Deterministic phase estimator + quality gate
│   ├── ml-phase.ts              # OPTIONAL predictor behind experiment flag
│   ├── game.ts                  # Pure deterministic timeline and puzzle state
│   ├── world.ts                 # Scene rendering, time-based poses, effects
│   ├── audio.ts                 # Original time-direction-aware sound
│   ├── app.ts                   # Scenes, onboarding, calibration, UI state
│   └── evidence.ts              # Lightweight opt-in game test metrics
├── tests/
│   ├── core.test.mjs
│   ├── camera.test.mjs
│   ├── breath-ui.cjs
│   ├── smoke.cjs
│   └── phase-evaluation.*       # Baseline vs ML (if ML attempted)
├── research/
│   ├── protocol.md
│   ├── metrics-template.csv
│   └── findings.md              # Actual results only, n and limits shown
├── docs/
│   ├── verification.md
│   ├── privacy.md
│   ├── demo-script.md
│   └── dev-post.md
└── README.md
```

### Architectural invariants

- `camera.ts` knows how to read SDK measurements; it does not decide puzzle outcomes.
- `signal.ts` interprets signal under a testable policy; it does not render UI.
- `game.ts` is deterministic, pure where possible, and independent of the SDK.
- `world.ts` uses authoritative game time `t` rather than relying on free-running animation for causal events.
- Keyboard and live input map to the same safe game commands; source is indicated visibly.
- If ML is used, `ml-phase.ts` only suggests phase while the validated quality gate retains final authority.
- Sensitive session measurements and camera frames are never included in the public repo by default.

---

## 7. Definition of done by feature

### P0 — Cannot submit without

- [ ] `npm ci`, build, typecheck, unit and Electron smoke tests pass on final demo machine.
- [ ] Real camera framing, FPS, quality diagnostics and consent run correctly.
- [ ] Verified fresh SDK breathing samples after warm-up; correct timestamp and stability handling.
- [ ] Real user calibrates inhale/exhale, with understandable retry guidance.
- [ ] Player completes **rewind → lock pin → replay → courier rescue** using genuine live breath input, without keyboard assistance.
- [ ] Invalid or stale signal never causes uncontrolled time movement.
- [ ] Deterministic original-vs-rescue outcome is reproducible.
- [ ] At least one full live rescue captured on video with observable SDK-driven control.
- [ ] README setup, requirements, privacy and consent, public code, demo video and DEV post are complete.
- [ ] New Round Two project is compliant; no November entry resubmission and no leaked credentials/private recordings.

### P1 — Most valuable quality additions

- [ ] Cinematic opening with visible counterweight fault and bridge collapse.
- [ ] Diegetic feedback for inhale/exhale/uncertain state; camera view minimizes during play.
- [ ] Temporal Echo guiding the player toward the causal intervention.
- [ ] Premium particles, gear motion, bridge debris and rescue lighting, all synchronized to simulation time.
- [ ] Side-by-side Butterfly Effect finale and shared scrubber.
- [ ] Adaptive original sound and readable captions.
- [ ] Gamepad/keyboard accessibility equivalent, mute, reduced motion, replay.
- [ ] Small real-player pilot with latency, phase and completion metrics; results documented honestly.

### P2 — Only if P0/P1 done

- [ ] ML phase predictor trained on newly consented, properly grouped datasets and shown to outperform baseline.
- [ ] Optional post-game “How your breathing changed time” technical breakdown.
- [ ] Additional environmental storytelling polish or one optional hidden mechanical clue.

### OUT OF SCOPE for this round

Full game engine rewrite, multiple chapters, cloud accounts, leaderboards, production health analytics, generic LLM, identity model, unrelated games, and reused SpoofLab product modules.

---

## 8. Testing protocols

### Real breathing feasibility session

1. Camera fixed; diffuse front light; player seated with face/chest visible.
2. Verify 25–30 FPS or report the actual source rate; fix persistent validation errors.
3. Allow warm-up and confirm breathing-rate confidence/stability and trace timestamps.
4. Mark at least 10 inhale/exhale transitions with a documented annotation method.
5. Compare estimated phase changes to annotations and log median/p90 delay, false direction flips and abstentions.
6. Complete three live rescue attempts; include failed attempts and their causes.
7. Test camera loss, subject leaving frame, lighting changes, mute/reduced motion and keyboard fallback.

### Sample results table (fill with real data only)

| Test ID | Device | FPS | Warm-up time | Marked transitions | Correct phases | Median delay | Successful rescue | Notes |
|---|---|---:|---:|---:|---:|---:|---|---|
| `pilot-01` | _pending_ | — | — | — | — | — | — | _pending_ |

A single successful player session demonstrates feasibility, not population-wide accuracy. **Never replace missing results with simulated values in screenshots or the submission.**

### Automated test coverage

- Timestamp units, duplicates, out-of-order packets, non-finite samples.
- Wrong face/chest framing and validation warnings.
- Intermittent stale data and disconnect/reconnect.
- Polarity inversion and re-calibration after loss.
- No accidental double phase transitions near extrema.
- Game state deterministic given the same timeline + `locked` flag.
- Correct original and repaired ending at the same timeline position.
- Keyboard fallback explicitly visible and equivalent in gameplay intent.
- ML, if implemented: group splits, no future-window leakage, same held-out events, quality override.

---

## 9. Suggested remaining calendar

| Dates | Milestone | Exit check |
|---|---|---|
| **Dec 14–16** | Fix SDK readiness, stable trace, calibration and real live rescue | **One complete live breathing-controlled game** |
| **Dec 17–18** | Diegetic feedback + signal-loss polish; preserve deterministic world | Game visibly responds to measured inhale/exhale |
| **Dec 19–21** | Cinematic world, Temporal Echo, intro/rescue and Butterfly Effect finale | Full polished six-scene experience |
| **Dec 22–23** | Real-user pilot, input-latency evaluation, accessibility and bug fixes | Real metrics and stable game |
| **Dec 24** | **Optional ML go/no-go** only if enough labeled real data exist | Measured baseline-vs-ML report or skip decision |
| **Dec 25** | Privacy audit, source cleanup and full demo recording | Live SDK gameplay video captured |
| **Dec 26** | README, submission article, final build and links | Ready-to-publish package |
| **Dec 27** | Verify links and publish **early IST** | Entry public before deadline |

Do not sacrifice live sensor reliability to meet a cinematic-art milestone. If time is tight, remove ML first, then extra visual flourishes, then optional scene details. Preserve the complete live causal puzzle and dual-timeline ending.

---

## 10. Demo video — 3 to 4.5 minutes

- **0:00–0:20:** Bridge disaster and hook: *“What if your breath could change what happens next?”*
- **0:20–0:55:** Camera consent, warm-up/readiness and two-point calibration; identify genuinely live SDK values. Use concise editing, but do not misrepresent prerecorded segments as live.
- **0:55–2:10:** Real measured breathing rewinds, pin locks and timeline advances; show small wave/phase overlay for verification.
- **2:10–2:45:** Courier crosses. Cinematic resolution.
- **2:45–3:20:** Original-versus-altered Butterfly Effect comparison at synchronized time.
- **3:20–4:10:** Engineering: deterministic simulator, signal quality holds, input-latency test and truthful limitations; optional baseline-vs-ML only if verified.

Show a clear and accurate demo of the same project that judges can run. Use only original and properly licensed assets/audio, and share no participant recordings without explicit publication permission.

---

## 11. Privacy, user safety and contest requirements

- Obtain camera permission **before** capture; explain the SDK's processing, authentication and telemetry accurately.
- The project reportedly uses `enableTelemetry: false`; verify this in the final binary. SDK authentication/network requirements may still apply.
- No raw video/audio saved by default; locally stored derived trial metrics only with separately explained consent; provide explicit delete control if stored.
- Any optional ML training data must be opt-in, have bounded retention, and never be committed accidentally to Git.
- No medical claims, diagnosis or treatment recommendations; describe the game as creative HCI.
- Avoid breath-hold requirements, rapid/forced breathing and pressure to continue if uncomfortable.
- Accessibility: full keyboard alternative, reduced motion, sound mute, clear text, distinct status states and skip intro.
- Round Two requires a **new project**, a **functional live SDK signal**, public code, setup instructions, demo video and a consent/data handling explanation. Only one individual entry is allowed.

---

## 12. Sources checked (14 December 2026)

- [Round Two challenge page and submission requirements](https://dev.to/challenges/presage-2026-12-09)
- [Round Two official contest rules](https://dev.to/page/presage-2026-12-09-contest-rules)
- [SmartSpectra Node/Electron SDK](https://smartspectra.presagetech.com/docs/nodejs)
- [Node.js metric request / reading guide](https://smartspectra.presagetech.com/docs/nodejs/metrics)
- [SmartSpectra metric data types](https://smartspectra.presagetech.com/docs/data-types/)
- [Good measurement requirements and warm-up](https://smartspectra.presagetech.com/docs/measurement-quality/)
- [Telemetry and privacy documentation](https://smartspectra.presagetech.com/docs/telemetry-and-privacy/)

---

## 13. Developer handoff: exact next task

> **Implement and verify live breath-controlled rescue before any visual feature work.** On the selected target machine, run a clean installation, inspect SDK trace arrays and timestamp units, debug `0 stable samples`, compare SDK validity against application quality gating, and obtain a complete `inhale -> rewind -> pin lock -> exhale -> courier rescue` sequence from real camera physiology. Save anonymized diagnostics and record an actual test result. Do not fabricate or replace live data with synthetic input. Once this is verified, build the cinematic Temporal Echo and Butterfly Effect finale described above. Consider the optional ML phase predictor only after a labeled independent baseline dataset exists and controlled tests demonstrate a real improvement.

**Success condition:** A real player can experience, understand and complete one beautiful causal time-rewind puzzle powered by their own breathing—and the team can demonstrate exactly what the camera measured, what the controller inferred, and when it chose to pause.
