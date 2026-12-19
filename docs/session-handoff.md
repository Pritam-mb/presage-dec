# One Breath Back · 15 December 2026

**Current device gate ? Press and flywheel.** Use the separate prototype entry for the position-driven 3D scene. The current release route still opens via Play the rescue. The new scene consumes the existing SDK session, pins an exhale curve in memory and uses two persistent catches. Practice and Live are explicitly selected. Verify a repeatable physical rescue, a recoverable miss and dropout recovery before switching the release entry or publishing a new claim.


**Press Hall rework.** Play the rescue opens the shared timeline. Air and real elapsed time survive timeline rewinds. Record a valve hold with F, drop it with G, then ride the lift and save the local PNG. The later 3D chapters have their own controls. A camera-free Edge run verified the new route and PNG download. Physical latency, first-clear timing and the continuous live take remain pending. Record a natural inhale, mistake recovery, valve Echo and lift in one take, then replace the demo placeholder in the DEV draft.


**Final submission choice, 20 December.** One Breath Back opens with **Play the rescue**. The route leads through the press hall, Echo lift and worker release gate. Use the rescue draft in docs/dev.md for Best Game or Interactive Experience. The earlier prototype notes below are development history. The remaining demo task is to capture the live press and Echo sequence with Iriun.


The original Foundry is still the default. Select **Investigate the accident** to open the three-chapter WebGL adventure. See the [README](../README.md) for the controls and spoiler walkthrough, [research](research.md) for clock rules and [verification](verification.md) for test results and remaining physical checks.

## Short handoff for 19 December 2026

**Playable entry update.** Choose **Play the rescue** to start in the press hall. Raise and park the press, walk the courier to the lift, then record an Echo and finish the worker rescue on Story difficulty. **Investigate the accident** still opens the full campaign. At the finale, **Replay the rescue** returns to the press hall. The short route uses one new room and the existing lift and gate puzzles.

**Next physical check.** With Iriun selected, run the ten-breath trial below. Then enter the press hall, confirm that inhaling raises the press, losing readiness pauses it, and parking time lets you walk while breathing normally. Capture one continuous passage into the Echo lift. Record the actual result in the verification log. Afterward, let a first-time player try unaided and record whether they can explain the goal and control within 20 seconds.

One Breath Back is a single-player time-travel mystery. In the three-chapter adventure, you move the robot and use breathing to control the machinery’s timeline. Investigate what made the bridge collapse, repair it to save the courier, then replay one of your own actions as a Temporal Echo so you can operate two mechanisms at once. Reroute power to save the second worker.

The keyboard walkthrough reached the finale. The next playable milestone is the same rescue using the Iriun phone camera. Start with one ten-cycle trial using the steps below, check the saved samples and manual marks, then try the bridge rescue with the current controller. The two extra recordings are for the optional ML comparison.

## Current status

**20 December · Aftershift.** Select **Play Aftershift** on the opening screen. The rooftop level has two eras, a cable crossing, a balcony choice between neon signs and the tram depot, shared checkpoint beacons, and a replay at West Station. The build and 27 automated tests passed. Two tests drove the physics through the distinct routes. Edge at 1280×720 verified opening, keyboard shifting, movement, fall recovery, consent cancellation, exit and restart. The remaining physical check is to stand at the cable crossing with Iriun calibrated, press E, breathe in then out, and confirm the city changes exactly once and stays there on the next unarmed breath.

**20 December · Bring them home.** The opening screen now also offers a one-room ferry rescue. The player records the ferry and optional hoist switches, boards at home, plays back the Echo to pick up passengers, and rewinds the ferry with the passengers aboard. The lower route brings Pip home. The upper stop adds Kit to the same trip. With the camera enabled, measured exhale advances playback and measured inhale rewinds it after the corresponding direction is selected. A 1280×720 Edge walkthrough verified both endings with pointer controls, retry, camera consent cancellation and exit. The build and 24 existing tests passed. Live ferry playback and the appeal of a second run still need a human test. Give a new player the opening screen without a walkthrough and observe whether they choose to return for Kit.

The last build and all 24 existing tests passed. The keyboard walkthrough reached the finale in Edge. SmartSpectra listed Iriun Webcam on Windows. A stable Iriun breathing session and a rescue controlled by real breathing are still unverified.

The optional ML experiment now records waveform features and manual onset marks, trains a personalized logistic regression model across separate sessions, and can score a fresh trial locally. The deterministic controller drives gameplay. There are no recorded comparative results yet.

## Next action - collect the first usable Iriun trial

1. Open Iriun on the phone and PC. Confirm that the PC preview shows the seated player's face and upper chest. Set the phone on a steady support.
2. From the project root, run **npm.cmd start**. In Electron select **Use breath > Iriun Webcam (phone) > Allow camera** with the player's consent. Wait for stable samples. For calibration, mark the **middle** of one inhale and one exhale.
3. Stay in setup. Open **Test breath timing > Start local trial**. Leave the model field empty. For ten comfortable cycles, tap **Mark inhale onset** when inhalation begins and **Mark exhale onset** when exhalation begins. Time the taps by feel, independently of the detector. Expect 20 marks.
4. Choose **Save trial JSON** before choosing **Use keyboard**, which clears the in-memory recording. Check that the exported trial contains samples and marks. Store it locally as `ml/private/run1.json`.
5. Start a fresh camera session and recalibrate for each of two further recordings from the same player. Save them as `run2.json` and `run3.json` in the same private directory. Keep raw exports and API keys out of the public repo.

**If blocked:** If Electron exits before opening a window, capture the exact launch error. The managed Windows run previously reported a runtime-folder access error. If the preview works but calibration stalls, record the validation hint, preview FPS, packet count, stable/total samples and sample age from **Live signal diagnostics**. Record the failed attempt in [verification](verification.md) using aggregate counts. Resolve capture before collecting further trials.

## After collection

1. **Prove gameplay with the current controller.** Select Rewind, breathe naturally and confirm the world clock moves. Check that losing the signal freezes time. Complete a bridge rescue and the Echo lift sequence. Record the outcome and in-game frame cadence. With permission, capture a continuous live demo showing the signal and gameplay together.
2. **Evaluate the optional model.** Use the isolated Python environment and training command in the [ML guide](../ml/README.md). Each evaluation holds out a complete session. Compare wrong-direction events, missed onsets, duplicates and median/p90 delay with the baseline. Load the exported model under **Compare a local model** for a fresh trial. Keep the current gameplay controller until evidence supports a change.
3. **Finish the submission.** Confirm the reviewed version is accessible in the new public repo while signed out. Update its links and the authorized live video link in the [DEV draft](dev.md), confirm contributor credits and eligibility, then review the post before publishing.

## Source map

- src/adventure.ts owns clocks, the recorded track, mechanical interlocks and routing.
- src/adventure-ui.ts connects interaction, labels and the 3D renderer. src/app.ts owns sensor lifecycle and dispatch.
- src/three/world3d.ts renders the shared scene, inset and finale. works.ts builds the machinery. courier.ts loads the Blender model. inspector3d.ts handles inspection.
- tests/adventure-ui.cjs runs the complete keyboard story. tests/breath-ui.cjs exercises the SDK renderer with isolated fixtures. tests/diagnose-3d.cjs and tests/diagnose-model.cjs run desktop rendering checks.
