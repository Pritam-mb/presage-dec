ONE BREATH BACK: THE PARADOX ENGINE
Final MVP / Game Design / Engineering Handoff
Version: 2.0 — 14 December 2026
Status: Final target specification; features marked existing are based on the reported prototype, not independently audited.
Project: A new, original, single-player Electron + TypeScript game using live Presage SmartSpectra breathing measurements.
Competition: Presage SmartSpectra SDK Challenge — Round Two
Target submission: By 27 December 2026 (IST), ahead of the published 27 December 11:59 PM PT cutoff (28 December 1:29 PM IST). Verify the live submission page before publishing.
Logline: You don't just rewind a disaster. You investigate its cause, collaborate with echoes of your past actions, and build a future that could not happen the first time. Your real breathing bends the timeline.

Design objective: A polished, replayable 12–18 minute cinematic causal-puzzle adventure, with three mechanically different acts, interactive 3D close-up inspection, temporal echoes, branching consequences, a dramatic three-history finale, and a genuine, reliable SmartSpectra-controlled playthrough.

0. READ THIS FIRST — PRODUCT DECISIONS
Build the following game, not a generic breath-controlled bridge animation.
1. Breathing makes the physical world obey the player's time-control decisions. SmartSpectra data drives an input controller, never cosmetic charts alone.
2. Investigations are interactive. Click a suspicious mechanism, zoom into a true manipulable 3D examination view, orbit/zoom it, inspect its reverse-time condition, discover clues, and make an evidence-based deduction.
3. The three acts play differently: forensic investigation, self-cooperation with recorded echoes, then a branching multi-system rescue.
4. Difficulty comes from deduction, causal planning, and echo coordination—NOT forcing unnatural breathing, fast reflexes, or strict biometric thresholds.
5. Repeated play changes a meaningful subset of clue placement and correct causal links. It does not merely replay the exact same click sequence.
6. Bad sensor input freezes the timeline safely. Never fake live readings or continue to simulate breath control during a dropout.
7. One deeply polished environment is acceptable, but it must reveal new spaces, machinery, mechanics, and consequences throughout the story.
8. No required ML model. A causal, latency-aware phase tracker is the default. Add ML only after independent testing proves improvement.
Definition of the deliverable
A player can open the game, watch a dramatic accident, grant camera access, complete calibration, examine 3D components, deduce the actual cause, manipulate time with their breathing, record and replay a Temporal Echo, solve a coordinated rescue, and compare original / mistaken / rescued histories. All three acts must have genuine interaction and distinct win conditions. The same game must remain fully playable with keyboard alternative controls.
Non-negotiable go/no-go
By the evening of 16 December: prove one complete rescue using real live SDK breathing on the final demo machine. If the official SDK example cannot produce usable breathing either, change the capture setup. If the SDK example works but the game doesn't, debug adapter and quality gating. If still blocked, choose a supported, demonstrably live alternate control mapping and simplify the mechanics immediately. Do not hide behind synthetic tests.
1. BASELINE — WHAT ALREADY EXISTS
Reported implementation in D:\presage\presage-2:
Existing module	Reported state	How the final MVP uses it
main.cjs, preload.cjs	Electron security, SDK IPC, API-key lookup	Preserve; audit OS compatibility and permissions
src/camera.ts	SmartSpectra adapter, upperTrace decoding, lifecycle	Fix real sample delivery and stability checks; expose diagnostics
src/signal.ts	Filtering, warm-up and two-point calibration	Compare control mappings; add latency-aware tracker
src/game.ts	Deterministic original bridge/counterweight/pin simulation	Refactor to multi-branch event-sourced simulation
src/world.ts	Procedural SVG foundry	Become the base layer of cinematic 2.5D world
src/app.ts	UI, camera onboarding, game loop and compare paths	Add phase-based scene router, Investigation Mode and Echo UI
src/audio.ts	Original synthesized sound effects	Expand into contextual layered audio
tests/core.test.mjs, camera.test.mjs	13 tests reported passing	Preserve and extend for replay determinism and camera recovery
tests/breath-ui.cjs, smoke.cjs	Synthetic control walkthrough and keyboard smoke test	Keep as regressions; separate from real hardware evidence


Known blocker: the prior 75-second real-hardware trial reported SDK callbacks and some chest-trace values but zero samples marked stable, so full breath-controlled gameplay remains unverified.

This specification does not claim any new feature is already implemented. Confirm each against source, tests, and a real device.
2. PLAYER-FACING IDENTITY & ART DIRECTION
Name and promise
ONE BREATH BACK — THE PARADOX ENGINE
One mistake started the disaster. Your past might be the only thing that can stop it.

Genre: Narrative causal puzzle / investigation / time manipulation.
Perspective: Cinematic 2.5D foundry scene + true 3D object-inspection modal + limited guided camera movement to alternative viewpoints.
Session: Approximately 12–18 minutes for first clear; shorter when replaying and skipping story.
Controls: Live breathing for time manipulation, mouse or accessible keyboard for selecting objects/interventions; complete keyboard mode for accessibility and SDK-independent testing.
Platforms: Electron desktop; ship a known-good build for the successfully tested OS.
Visual world
- Charcoal, desaturated teal, worn brass, faint warm amber, subtle cyan time-echo light.
- Towering industrial gears, suspended bridge, cable gantry, power distributor, workshop, trapped workers, courier.
- Original, readable silhouettes; cinematic scale; no generic neon HUD everywhere.
- Distinct visual languages: original future = cold/desaturated; unintended branch = amber warning; rescued future = warmer dawn.
- Stable 60 FPS rendering target where feasible; don't sacrifice webcam FPS/SDK quality for particles.
- UI: sparse, legible objective and breath indicator; diagnostic panels hidden behind optional inspector.
Camera architecture
Three views with clear responsibilities:
1. Story / Puzzle View: large side-view foundry, parallax layers and interactive hotspots.
2. Investigation View: camera pans to one of several authored viewpoints (bridge deck, underside support, upper gantry, power room). Mouse drag or arrow keys pan within bounds; scene hotspots remain selectable.
3. 3D Object Inspector: selecting a mechanism opens a detailed rotating model with orbit, limited zoom, context hotspots, state-at-timeline controls and clue notebook entry.
Use Three.js for a small set of genuine 3D inspectable objects (e.g., pin assembly, gear housing, cable anchor, distributor switch). Keep the high-performance existing SVG scene for the wide environment unless evidence justifies a larger rewrite. The 3D objects must be original assets or procedurally modeled. Don't claim a flat 2D zoom is true 3D.
Essential micro-interactions
- Hover: delicate edge highlight + mechanism name, not a giant marker revealing the answer.
- Click: camera glides to the object; surrounding ambience muffles; inspector opens.
- Rotate: physically view underside/backside wear, missing safety clip, cable fraying, grease trail or gear scratch.
- Time scrub in inspector: show the same object before, during, and after failure. Sync to authoritative timeline state; don't morph unrelated images.
- Discovery: user clicks an actual clue hotspot; notebook records a concise observation and timestamp.
- Return to world: close without losing exact branch, time position, or camera state.
- Zoom/pan/accessibility: wheel or pinch zoom, pointer drag orbit, arrow-key rotation, Esc to exit, reset-camera control, reduced-motion alternative.
3. FINAL STORY — THREE ACTS, THREE DIFFERENT GAME LOOPS
Opening: The Accident (about 35 seconds)
The courier tries to cross a mechanical bridge as a suspended weight suddenly drops. One worker is visible near the gantry; another is in the power room. The bridge fails. Freeze the instant. Three brief cinematic shots indicate that the pin, gear, and cable are all involved—but in which order?

Before the SDK starts: show a clear consent screen. After consent: initialize SmartSpectra while the intro runs to overlap the approximate breathing warm-up. Don't start camera capture without consent. Show an unobtrusive readiness status; let players skip intro, but not skip genuine sensor readiness.
ACT I — THE FRACTURE (Forensic Investigation)
Player goal: Work out what failed first and prevent the bridge collapse.

Fresh mechanic: Guided 3D forensic examination + causal order deduction.

Locations / hotspots:
- Retaining pin assembly: 3D orbit reveals the missing safety keeper on the backside.
- Gear housing: 3D close-up reveals post-failure deformation, not necessarily initiating cause.
- Cable anchor: 3D inspection reveals damage that only appears after the weight drops.
Play sequence:
1. Rewind to the minute around the failure using the live breath-controller (see §5).
2. Click the damaged bridge assembly; camera pans/zooms to hotspot.
3. Open each 3D inspection, rotate the mechanism and view condition at several points in time.
4. Collect at least two causal clues (not merely three clicks). Clues include timestamped observations: "keeper absent before weight movement" vs "cable strands fail after weight movement".
5. Assemble the Evidence Chain in a small node interface: cause -> intermediate effect -> collapse.
6. Select a repair. It must be applied during a broad eligible timeline window (several seconds; no reflex requirements).
7. Advance the future and observe consequence. A wrong intervention produces a specific logically consistent failure.
Possible wrong branches:
- Repairing cable alone leaves missing keeper and therefore the weight still drops.
- Unjamming the gear alone makes machinery run smoothly, but doesn't secure the weight.
- Correctly securing the retaining assembly stabilizes the weight and saves the courier but changes the load sent to the power network.
Win condition: A causal explanation is assembled, a repair is performed before the relevant event, and the courier crosses. Then the power-room alarm sounds and a new problem appears.

Do not give away the correct part using an always-on golden glow. Use subtle optional hints after failed attempts.
ACT II — THE ECHO (Temporal Cooperation)
Player goal: Divert overload while operating two separated mechanisms that must overlap in time.

Fresh mechanic: Record your own action history and replay it as a Temporal Echo.

New space: Unlocked upper gantry and adjacent power-transfer workshop; distinct camera angles and moving machinery (not simply a reskinned bridge).

Play sequence:
1. Explore the workshop and inspect a 3D power distributor; rotate it to find the bypass channel hidden behind a hinged casing.
2. Discover that Valve A must be held open while Latch B is engaged elsewhere.
3. Start recording an Echo attempt. While your breath advances the authored timeline, pull Valve A and hold it across a broad time window.
4. Rewind, commit that recorded action sequence as a translucent Echo. Echo replays timestamped world interactions only—no camera/video recording.
5. In the new branch, advance time through breathing; the ghost performs Valve A at the saved time while the player works at Latch B.
6. Both overlap -> overload safely diverts. Incorrect timing -> the valves slip and the player is given a clear reason and non-punitive retry.
Puzzle depth: Player can inspect an Echo's timeline strip, trim/cancel and replay; no need for frame-perfect timing. Echo event times are bound to the deterministic world clock, not the uncertain SDK event-arrival clock.

Win condition: One real echo and one current action jointly satisfy the coordination constraint; the power route changes persistently into Act III.

Replay surprise: A ghost of the previous failed branch is briefly visible alongside the successful Echo. It must be visually clear which is a recorded action vs active physical state.
ACT III — THE PARADOX (Branching Causal Finale)
Player goal: Rescue the courier and prevent the upper-gantry worker from being trapped while keeping the foundry stable.

Fresh mechanic: Multi-system causality, limited echoes, and three simultaneous outcome timelines.

Set-up: The repaired bridge and redirected power were both locally correct, but their combination sends an unexpected load to the gantry. The player must investigate the power route and choose a sequence of interventions that resolves both hazards.

Play sequence:
1. The world splits into an inspectable Causality Map showing discovered dependencies—unknown relationships remain hidden until investigated.
2. Open a 3D switchgear enclosure and trace the power connection through two possible channels.
3. Use at most two Echo slots (Story mode allows an extra temporary practice Echo) to coordinate bridge lock, bypass valve, and release gate.
4. Commit and simulate a new branch. Show consequences without forcing player to restart from Act I.
5. If one life is saved but the other trapped, freeze on a meaningful branch reveal and allow rewind/replanning.
6. When all constraints are satisfied, both people cross/escape and the foundry reaches a stable state.
Finale: cinematic three-way comparison of Original Disaster, First Incomplete Repair, and Final Rescue, all driven by one synchronized timeline scrubber. Highlight the exact causal interventions and the human consequences. Ending line: "The future didn't change on its own. You did."

Win condition: Both rescue flags true, machine stability constraint true, verified causal order, and valid branch/event history. A successful ending must be reproducible from its committed event log.
No-repetition rule
Every act must introduce a different dominant question:
Act	Question	Core interaction	Failure feedback
I: The Fracture	What happened first?	3D investigation + order of evidence	Cause still triggers collapse
II: The Echo	How can I be in two places?	Record/replay past action	Non-overlapping actions fail visibly
III: The Paradox	Can all outcomes coexist?	Constraint planning + multiple branches	One rescue creates another consequence


No second or third level may simply repeat "find a loose pin and click it." New acts must make the player reason differently.
4. DIFFICULTY, HINTS & REPLAYABILITY
Difficulty is selected at game start and changeable between acts. It affects information and puzzle complexity, not required breathing quality or physical ability.
Setting	Story	Standard (default)	Expert
Causal clue presentation	Visual sequence prompts and optional highlights	Clues collected manually	No automatic chronology; limited contextual hints
Wrong attempts	Unlimited, instant explanation	Unlimited, gradual explanation	Unlimited, delayed causal hint; never punishment by lost sensor time
3D inspectables	Fewer interactive points per object	Full clue set	Extra relevant and misleading-but-fair evidence
Echo puzzles	Visible target overlap windows	Less explicit timing guide	Extra condition or second synchronization dependency
Final intervention planning	Some route dependencies shown	Most must be discovered	Player constructs all causal links using collected evidence
Controls / sensor	Identical safe thresholds	Identical safe thresholds	Identical safe thresholds
Accessibility	All supported	All supported	All supported


Difficulty levels must be authored or procedurally generated from valid constraints, not achieved by randomizing the correct answer without changing clues and consequences.
Replay variation: compact but real
- Use 2–3 validated scenario seeds with different locations of clues and, where authored correctly, a different primary initiating fault or final energy route.
- Every seed has an internally consistent chain of events, 3D evidence states, alternate failure consequences and at least one provably solvable route.
- Seed stays fixed across retries within a playthrough; player's choices must not silently reshuffle evidence.
- A short Challenge Remix after beating the game can introduce an alternate valid sequence. Do not rely on untested random puzzle generation.
- Store best completion per seed + difficulty + control mode, not a single global time leaderboard that confounds sensor reliability with skill.
Player-friendly hint system
1. Nudge: Gently direct player toward unexplored area.
2. Evidence hint: Name an overlooked relation, not the answer.
3. Solution help: Explain the causal step when explicitly requested.
Hints never depend on a stress or fitness score. Failure is cheap and informative.
5. BREATH CONTROL — THE GAME'S FOUNDATION
Preserve reality
- The SDK provides breathing measurements/waveform data. The game computes control states; do not claim SmartSpectra outputs perfect INHALE and EXHALE labels.
- Camera is consented and started before intro warm-up; require a stable, appropriately framed view.
- Log event timestamps, packet delivery, fresh trace samples, validation, breathing confidence/stability (where supported), delivered FPS and processing delay.
- Use timestamp-aware filtering with deduplication. Never confuse SDK time units, media timestamps and wall clocks.
- Freeze gameplay immediately when measurements are stale/invalid. Display a concise recovery prompt; resume without teleporting.
- No breath holds, enforced shallow breathing, hyperventilation or health claims.
Fix the current zero-stable-samples blocker
1. Run the unmodified official Node/Electron SDK sample using the same camera, OS and lighting. Confirm usable breathing confidence/trace data.
2. If official sample fails, diagnose camera framing, lighting, actual 25–30 FPS frame delivery, SDK access/runtime and device selection; ask Presage support if needed.
3. If official sample works, inspect src/camera.ts decoding, upperTrace repeated measurement handling, timestamp units and the inheritance of confidence from the breathing-rate assessment.
4. Audit the strict 30-second contiguous accepted-sample requirement. Preserve quality gating but do not restart readiness unnecessarily on brief benign gaps; justify thresholds from real measurements.
5. Complete a real sensor-only readiness + calibration study, then one complete live Act I rescue and one Act II Echo sequence.
Hard gate: one complete live rescue by 16 December evening. Do not start optional cinematic or AI work until this is solved.
Compare two mappings before selecting one
A. Breath-Cycle Shuttle (default candidate)
- Player deliberately selects REWIND / ADVANCE / HOLD as the time mode via an accessible control.
- Each valid natural breathing cycle (or half-cycle, only if reliable) moves the selected world timeline by a calibrated fixed amount.
- Rewind and advance are persistent modes, so equal inhale/exhale durations cannot cancel all progress.
- Emit a clear acknowledgement for each accepted cycle and show progress toward the next step.
- Never force faster breathing to move faster; a comfortable cadence is assumed.
B. Local Position Scrub (alternate candidate)
- Within a short, explicitly anchored time window, normalized chest-motion displacement controls a local time cursor.
- Works for fine inspection and alignment, but cannot by itself navigate the whole story; the player chooses which segment to inspect.
- Freeze on invalid data; do not extend the cursor based on an assumed ongoing breath.
Decision: Test both with real SDK traces. Ship the mapping with the best balance of user comprehension, latency, direction correctness, and low-frustration completion. A hybrid is acceptable if it is easier to understand than either alone.
Latency-compensated deterministic controller
Pipeline:

SmartSpectra trace -> quality/freshness gate -> causal filter -> calibrated breath tracker -> bounded lag estimate -> discrete game command -> deterministic world
- Compute actual sampling intervals; use past samples only, not future information.
- Implement baseline slope + hysteresis and an alternate causal oscillator/alpha-beta/Kalman-style tracker if it improves real measurements.
- Estimate response delay using a paced breathing test or human-marked transitions, but acknowledge human lag relative to audio pacing.
- A predictor must not manufacture breath events or progress through poor quality. Prediction is bounded, with reset on sustained data loss.
- Collect small consented test traces only if needed for tuning; never save raw camera video without a separate opt-in.
Optional ML (after validation, not required for submission)
- Only experiment if real independent recordings show the deterministic tracker remains unusably slow or frequently wrong.
- Compare small logistic regression or temporal boosted trees on held-out participant/session groups, with the same exact input-quality gate.
- Never train on synthetic packets and report that as real-world performance.
- Promote ML only if it improves live game play in independent validation; otherwise retain the deterministic controller.
Minimum sensor QA report
Record: session_count, participant_count, stable_coverage, calibration_success, phase/cycle agreement against independent annotations, median/p90 time-to-command, false_cycle_count, signal_pause_count, successful_live_act_completions.

Show honest denominators and errors. Separate synthetic test success from human-session evidence.
6. GAME ARCHITECTURE & DATA CONTRACTS
Proposed additions (adapt existing files; avoid a full rewrite)
src/
  camera.ts            # existing SmartSpectra adapter; diagnostics + quality
  signal.ts            # existing filter/calibration; chosen breath controller
  game.ts              # existing deterministic simulation / integration API
  world.ts             # existing world renderer / SVG and hit targets
  app.ts               # existing UI shell and scene orchestration
  audio.ts             # existing audio synthesizer
  story/
    acts.ts            # chapter transitions, objectives and reveals
    dialogue.ts        # concise narrative strings, captions and skip states
  simulation/
    events.ts          # immutable world commands and event types
    branches.ts        # branch DAG, snapshots and deterministic replay
    causality.ts       # prerequisites, failure rules and rescue constraints
    seed-data.ts       # authored, tested variants per difficulty
  investigation/
    hotspots.ts        # selectable scene anchors and evidence conditions
    cluebook.ts        # discovered clues and causal ordering
    inspector3d.ts     # Three.js orbit/zoom/state-at-time object inspector
    object-models.ts   # procedurally built original 3D mechanisms
  echo/
    recorder.ts        # world-time interaction records (not video)
    playback.ts        # reproducible ghost actions on authored timeline
    overlays.ts        # active/ghost branch visualization
  ui/
    hud.ts             # in-game objective, quality, mode and progress
    camera-setup.ts    # consent / readiness / accessible keyboard fallback
    difficulty.ts      # Story / Standard / Expert
    finale.ts          # three-way synchronized branch reveal
  qa/
    diagnostics.ts     # sensor and simulation metrics
    benchmark.ts       # gameplay latency and pilot protocol
World event schema
type WorldEvent = {
  id: string;
  branchId: string;
  atWorldTimeMs: number;       // authoritative simulated time
  actor: 'player' | 'echo' | 'system';
  action: 'lock_pin' | 'repair_cable' | 'unjam_gear'
        | 'hold_valve' | 'release_valve' | 'set_bypass' | 'open_gate';
  targetId: string;
  payload?: Record<string, unknown>;
};

type Branch = {
  id: string;
  parentId: string | null;
  forkWorldTimeMs: number;
  seed: string;
  events: WorldEvent[];         // immutable once committed
};

type ControlSample = {
  sdkTimestampMs: number;
  receivedAtMonotonicMs: number;
  quality: 'ready' | 'warming' | 'invalid';
  phase: 'inhale' | 'exhale' | 'transition' | 'uncertain';
  command: 'rewind_step' | 'advance_step' | 'hold' | 'none';
  inferredBy: 'baseline' | 'tracker' | 'keyboard';
};
Core invariants
- Identical seed + branch events + simulation clock -> identical world state and visual outcomes.
- Events use simulation time, never camera packet arrival time, for causal prerequisites.
- A branch fork creates a new immutable history; never mutate original history in place.
- Echoes replay only recorded in-world actions, not guessed breath, biometrics or face imagery.
- An Echo cannot interact with a mechanism unless that action is valid at that world time and scene state.
- Wrong intervention affects consequence, not merely an error toast.
- State may be replayed, scrubbed, compared and exported without exposing physiological data.
- Renderer effects are derived from authoritative state and may be cosmetic; they cannot alter causal outcomes.
- Signal invalid -> no new simulated breath commands. Existing committed events remain intact.
- All authored puzzle seeds must pass a deterministic solver or explicit verified solution path test.
Distinguish authoring from runtime
- Build a simple internal puzzle definition object (prerequisites, timed windows, interactions, outcome branches).
- Do not build a user-facing level editor before release.
- Debug panel can expose current branch, world time, active Echo actions, objective prerequisites and signal state.
7. SCREEN / UX SPECIFICATION
Main menu
- Strong hero art with broken bridge, ghost versions of mechanisms, courier.
- Begin Story, Continue, Difficulty, Input Mode, Settings, How It Works.
- Include clearly separate Live Camera and Keyboard accessibility modes. Do not call keyboard-only play a live SDK demonstration.
Consent + warm-up
- Before camera: plain-language consent, what data are processed, whether any are saved, API/authentication and optional network activity.
- Live camera small preview + valid framing guide; show warm-up + calibration states without meaningless countdown promises.
- SDK telemetry and any optional LLM service off unless explicitly needed and disclosed. Verify actual data behavior against installed SDK documentation.
- Warm-up can continue under opening cinematic after consent; camera indicator remains visible.
- Diagnostic drawer for FPS, sample count, validation state, confidence, sample age.
Puzzle HUD
- Top-left: act and current objective.
- Top-right: optional mute, reduce motion, controls and diagnostics.
- Bottom center: small time-mode label, breath-cycle acknowledgement, timeline progress.
- Clickable/keyboard-accessible hotspots have perceptible hitboxes and focus outlines.
- When poor signal: freeze time, show "Breathing signal unavailable—adjust framing/light or choose keyboard"; no alarmist health wording.
Investigation panel
- Selected 3D object takes ~65–75% of panel; Cluebook on side (responsive layout).
- Controls: Orbit, Zoom, Restore view, Compare before/after, Pin clue, Exit.
- Context hotspots appear only when line-of-sight and time-state conditions are met.
- Notebook entries timestamped and labeled "observed" vs "hypothesis" vs "confirmed consequence".
- Player can drag evidence nodes into a causal order and test their explanation.
- No biometric inference in the clue-solving itself.
Echo Composer
- Compact timeline of saved action clips showing which lever and time window they affect.
- Record -> review -> commit -> rewind -> replay -> compare.
- Ghost action translucent, sound quieter, and explicitly labeled Echo.
- Commit/retry/cancel with immediate predictable result.
Finale
- Three synchronized branch panels with shared scrub/play controls.
- Clearly indicate original, first intervention, final rescue.
- Highlight causal intervention at relevant world time and show verified win flags.
- View evidence, Try Expert, New variant, Replay ending.
8. SOUND, PERFORMANCE AND ACCESSIBILITY
Audio
- Record/build original clock tick, weight creak, bridge fracture, reversible gear sweep, investigative chime, echo entry, overlap success, warning and rescue motif.
- Different acoustic texture for past Echo vs active present; no intense jumpscares.
- Mute, per-category volume sliders if feasible; visible captions for informative sounds.
- No licensed music unless properly permitted.
Performance
- Avoid costly 3D effects during SDK warm-up and calibration.
- Render 3D inspector only while open; dispose geometry/textures and clean up event listeners on exit.
- Camera preview FPS and render FPS are distinct. Log both separately; adaptive graphics quality must never reduce SDK frame delivery below usable conditions.
- Low preset: disable bloom/expensive particles, keep the whole puzzle intact.
- Run CPU profiling while live SDK capture + 3D inspector coexist.
Accessibility and comfort
- Complete keyboard-only play, with instructions and rebinding where practical.
- Reduced motion, captions, high-contrast status, no color-only clues, generous target sizes.
- Difficulty changes reasoning complexity, not respiratory performance requirements.
- Never demand breath holds, accelerated breathing, or any medical behavior.
- Pause/reset/restart available without penalty; no physiological or mental-state scoring.
- If the player cannot use camera breathing, offer equal narrative access via keyboard and clearly distinguish input modes.
9. TESTING AND HARD ACCEPTANCE CRITERIA
P0 — Mandatory live integration
- [ ] Unmodified official SDK sample produces usable breathing values on demo setup, or root cause documented and fixed.
- [ ] Player grants explicit camera consent before initialization.
- [ ] Real breathing signal reaches game controller after correct warm-up.
- [ ] Full Act I rescue succeeds without keyboard time-control input in a recorded real-world session.
- [ ] A real Act II Echo sequence succeeds using breath-controlled world navigation.
- [ ] Input dropout freezes timeline; recovery never jumps or invents data.
- [ ] SDK and camera resources terminate cleanly on exit, reset and mode change.
- [ ] Demo clearly shows a live human, trace/readiness and gameplay response; synthetic tests shown separately.
P0 — Interaction and game completeness
- [ ] Three acts playable from menu to ending, with saved progress/retry between acts.
- [ ] Three or more selectable real 3D inspection objects with orbit, zoom, timeline-state inspection and clue discovery.
- [ ] Two or more authored camera viewpoints and keyboard-accessible investigation.
- [ ] Correct and incorrect repairs lead to consistent, different world consequences.
- [ ] At least one committed Temporal Echo coordinates two mechanisms.
- [ ] Act III requires more than simply repeating Act II; three causal constraints and multi-outcome rescue.
- [ ] Three-history finale uses synchronized deterministic simulation, not separate fake videos.
- [ ] Story / Standard / Expert are functional and visibly different in information and constraints.
- [ ] All levels/seeds can be completed from fresh start with documented valid solutions.
- [ ] Player is never trapped in an unrecoverable causal branch; retry/replan available.
P0 — Software robustness
- [ ] npm ci, npm run build, npm test, smoke and breath UI tests succeed on delivery OS.
- [ ] Tests cover immutable branching, event ordering, multi-Echo replay, win/lose state, retries, seed determinism.
- [ ] UI remains responsive and SDK capture remains healthy with 3D inspector opening/closing repeatedly.
- [ ] Audio, reduced motion, keyboard and mute work across scenes.
- [ ] Clear privacy policy and data deletion behavior accurately match runtime.
- [ ] API keys, consented recordings, physiological data, .env, and test evidence are absent from public Git history unless explicitly authorized and sanitized.
P1 — Validation study
- [ ] At least 3 real seated sessions attempted on actual SDK hardware, preserving failures.
- [ ] Report time-to-ready, calibration pass rate, phase/cycle agreement, delay (median/p90), signal pauses and live level-completion count.
- [ ] Pilot with 2–5 consenting players when feasible; collect qualitative comprehension feedback and fix the worst confusion.
- [ ] Any comparative control algorithm claims use the same held-out real traces, and clearly identify participants/sessions.
P1 — Production polish
- [ ] Intro and ending are skippable/replayable; no long dead-time after consent.
- [ ] 3D props have correct authored clues in all temporal states.
- [ ] Camera pans, focus transitions, light and sound reinforce causal interpretation.
- [ ] Documentation includes controls, quality needs, setup, permissions, troubleshooting and source-credit information.
Release stop condition: if real SDK control still fails, the submission is not represented as a functioning breath-controlled game. Escalate or redesign around a verified supported live signal before submission.
10. IMPLEMENTATION ROADMAP (14–27 DEC 2026)
Dates	Outcome / exit gate
14–16 Dec	Sensor gate: official example test, repair camera.ts/`signal.ts`, compare shuttle vs scrub, one real Act I rescue; document evidence.
17–18 Dec	Immutable branch/event core, Act I clue states, three orbitable inspection objects; complete keyboard walkthrough.
19–20 Dec	Act II Echo recorder/replay, valve coordination, ghost overlay, different fail/success consequences.
21–22 Dec	Act III power routing and three-history finale; difficulty modes and at least one replay seed.
23–24 Dec	Art/lighting/audio polish; pilot sessions; improve live control usability and CPU/FPS.
25 Dec	Regression suite, clean release installation, consent/privacy audit, freeze features.
26 Dec	Film continuous real SDK demonstration and edited explanatory walkthrough; publish clean public repository and documentation.
27 Dec	DEV post, final links, independent install check, submit before personal IST safety cutoff.


What to cut first if time is threatened
Cut in this order: optional seed variations beyond the first validated remix, second Echo slot, dynamic lighting extras, optional ML, extra audio layers, nonessential viewpoints. Do not cut live SDK verification, real 3D inspection, distinct Echo puzzle, final branching consequence, consent, or complete runnable demo.
Development gates
- Gate G1: Real SDK trace works + complete live Act I rescue.
- Gate G2: Keyboard playthrough of all three acts with real clues and deterministic outcomes.
- Gate G3: Three physically inspectable objects + working Echo + three-history finale.
- Gate G4: Live breath path completes at least one Echo puzzle; failure modes tested.
- Gate G5: Production build + tests + source-only privacy audit + documentary live demo.
11. FINAL DEMO SCRIPT (4–5 MINUTES)
1. 0:00–0:25 — Immediate bridge collapse, a mystery, the promise "My breath can change time."
2. 0:25–1:15 — Consent + genuine SDK warm-up/capture preview; show actual breathing trace responding to player.
3. 1:15–2:00 — Real breath controls rewind/advance; click the mechanism; orbit a 3D object to find a hidden clue; repair and trigger a new consequence.
4. 2:00–2:50 — Record an action, create an Echo, and synchronize it with a live intervention.
5. 2:50–3:35 — Resolve the final power-route paradox, save both characters and show the three-history cinematic comparison.
6. 3:35–4:10 — Quality handling: briefly disrupt signal and show safe freeze/recovery; accessibility fallback.
7. 4:10–4:40 — Real latency/phase diagnostics with sample counts, responsible data handling, repository/reproducibility, close on the one-sentence concept.
Recording honesty: capture at least one continuous, uncut live segment with face/upper chest, sensor visualization, and responsive game. Later sections may use clearly labeled cuts for storytelling. A 4-minute edited demonstration cannot show every 30–90 second warm-up and every long trial in real time; never call saved demonstrations "live".
Post hook
I built a puzzle game where your real breathing rewinds an industrial disaster—and your past actions can come back to save the future.

Describe the innovation as physiological time interaction + causal puzzle design + recorded action echoes, not as a newly invented time-rewind algorithm. Do not make medical or mental-state claims.
12. CODING AGENT START HERE — EXACT NEXT TASK
First task only: Make the real physiological time input demonstrably functional. Do not begin with 3D artwork.
1. Execute official SDK example and record signal results.
2. Investigate why the current run had zero stable samples; inspect repeated trace values, timestamps, quality inheritance and camera delivery FPS.
3. Add a truthful live diagnostic drawer; compare Breath-Cycle Shuttle vs local Position Scrub using the same real live trace.
4. Keep whichever mapping players can understand and complete without drift.
5. Complete and document one Act I live rescue with no keyboard time-navigation.
6. Preserve unit tests and no-telemetry/no-video-storage safeguards.
Only after this passes: implement branch event model -> 3D investigation -> Echo -> Act III -> cinematic finale -> polish and submission.
Coding-agent reporting format after each milestone
MILESTONE:
FILES CHANGED:
REAL HARDWARE TESTED? (yes/no, device/OS):
TESTS RUN / RESULTS:
NEWLY VERIFIED BEHAVIOR:
KNOWN LIMITATIONS:
NEXT BLOCKING TASK:
Do not mark an untested feature "working." A render passing automated tests is not proof of usable sensor gameplay.
13. DEFINITION OF DONE
The game is done when a first-time player can notice a disaster, consent to live measurement, learn breath control, investigate genuine 3D evidence, reason through a causal repair, collaborate with one recorded Echo, solve a different multi-system final challenge, and see three deterministic histories side by side—with the game reliably freezing on poor signal and supporting full keyboard alternatives.

Signature moment: The player rotates a broken mechanism to uncover the hidden initiating fault, rewinds the foundry using a real breath, records a past intervention, cooperates with that echo to repair the consequences, and watches the original disaster, the flawed attempt and the rescued future play together.

No endless feature accumulation. If a proposed addition doesn't improve discovery, causal reasoning, physiological interaction, or emotional payoff, defer it.