# Verification log

The environment below describes the 13 December physical camera session. Rows from other sessions carry their own dates. An unrecorded measurement is listed as `not measured`.

## Environment

| Field | Value |
|---|---|
| Date and time (IST) | Session logged 13 December 2026. IST time: not measured |
| Machine and OS | Apple Silicon Mac, macOS 27.0.1 arm64 |
| Node and Electron versions | Node 22.23.4, Electron 43.8.1 |
| `@smartspectra/node-sdk` version | 3.5.0 |
| Camera route | not measured |
| Resolution requested, delivered FPS | not measured |
| Lighting and posture notes | Lighting and posture: not measured. The SDK reported face too low, chest outside frame, and face too high during capture. |
| Commit hash | not measured |

## Account and SDK readiness

| Check | Result |
|---|---|
| Presage dashboard shows active key, plan and credits | not measured |
| Official Node example reached stable breathing? | Windows, 14 December: the official device-readiness example returned `blocked`. Time to first stable sample in the streaming example: not measured. |
| Usage-verification errors seen? | Yes, on Windows on 14 December. The log summary records usage verification status code 0. Exact SDK line: not measured. |

## Ten-breath trial (20 manual onset marks)

| Measure | Value |
|---|---|
| Samples saved | not measured |
| Samples marked stable | not measured |
| Marked onsets detected | not measured |
| Median delay, mark to detection (ms) | not measured |
| Range of delay (ms) | not measured |
| Note | Manual marks include human reaction time. The separate Mac diagnostic observed eight distinct upper-trace timestamps and zero stable samples. |

## Live play

| Run | What was tested | Result | Notes |
|---|---|---|---|
| 1 | Calibration (2 points) | Did not reach calibration | 13 December Mac diagnostic |
| 2 | Foundry rescue by breath | not measured | |
| 3 | Foundry rescue by breath | not measured | |
| 4 | Foundry rescue by breath | not measured | |
| 5 | Chapter I inspect, rewind, repair by breath | not measured | |
| 6 | Chapter II Echo by breath | not measured | |

## Signal-lost behavior

| Test | Result |
|---|---|
| Cover the camera briefly: world freezes, no random movement | not measured |
| Return: control resumes only after readiness | not measured |

## Automated tests

| Command | Result | Note |
|---|---|---|
| `npm test` | 24 tests passed, Windows, 19 December | Synthetic fixtures, not live verification |
| `npm run test:adventure` | Full adventure walkthrough passed, Mac, 14 December | Keyboard route on Standard difficulty |

## Privacy checks

| Check | Result |
|---|---|
| No frames written to disk (searched the code and the output folders) | The 13 December session log records no imagery or raw measurements saved. Full code and output-folder audit: not measured. |
| SDK telemetry setting in code (file and line) | `enableTelemetry: false` in [src/camera.ts, line 130](../src/camera.ts#L130) |
| Metric sets requested from the SDK | not measured. The game reads the breathing upper trace and rate in [src/camera.ts](../src/camera.ts#L178). |
| Network traffic audited? | No audit recorded. |
| `.env` ignored, no key in tree or history | Confirmed `.env` matches `.gitignore` line 3 with `git check-ignore -v .env`. Key scan of tree and history: not measured. |

## Raw clip

| Field | Value |
|---|---|
| File name and length | not measured |
| Shows player, game and breath state together? | not measured |
| Uncut live segment length | not measured |

## Earlier session records

**19 December 2026 · Press hall.** Windows build and 24 automated tests passed. A keyboard walkthrough in headless Edge at 1280×720 checked the blocked crossing, R retry, opening and cancelling camera setup, raising and parking the press, walking to the exit, and loading the Echo lift. A second run at 1366×768 played the short route through the recorded Echo, lift, gate rescue, finale and replay. Both runs used keyboard input. Physical Iriun control, capture latency and first-time player comprehension are pending.

**13 December 2026** · macOS 27.0.1 arm64 · Node 22.23.4 · Electron 43.8.1 · SmartSpectra 3.5.0

| Evidence | Result |
| --- | --- |
| Native SDK require and Electron version probe | Loaded on the target Mac |
| Clean install and build | Passed |
| Unit and adapter tests | 13 passed. The waveform tests include five synthetic cycle lengths with irregular sample intervals. SDK renderer and protobuf codec used with isolated test IPC, synthetic samples, a test clock and simulated tracks. |
| Electron walkthrough | Launch, preload, missing key, keyboard rewind, unlatched collapse, second rewind, lock, delivery and reset passed. |
| Camera and service | Physical camera access granted. Native processing, validation events, decoded chest samples and video track release observed. |
| External review | No independent reviewer signoff yet. |

## Camera check on Apple Silicon

The first session returned live framing hints. In a subsequent 75-second diagnostic run, a snapshot near 70 seconds showed 2,141 validation callbacks, six metrics packets and eight distinct upper-trace timestamps. Zero of those samples were marked stable. The observed packet gap near the brief valid window was 34–36 ms. One displayed sample age was 53 ms. These snapshots cannot establish typical latency or direction accuracy.

The SDK reported face too low (16), a brief valid window (0), chest outside the frame (7) and face too high (15). No calibration or live movement occurred. Stop camera changed the source track to ended. No imagery or raw measurements were saved. The next physical run needs a seated player in consistent framing through warm-up and two calibration marks.

## Calibration and gameplay regression

A rejected frame used to erase warm-up and progress. One missed render frame also cleared an armed command. The new version keeps progress across short interruptions. A gap over five seconds before calibration restarts warm-up when valid samples resume. Unknown or unstable samples cannot trigger a command. Confirmed moves freeze on lost readiness. Recovery within 1.2 seconds continues the step. Longer losses require deliberate resume or re-arming.

The isolated Electron walkthrough in `npm run test:breath` sends synthetic protobuf messages through the SDK renderer. It covers Space during calibration, entry with the initial rewind armed, a brief interruption, locking the pin, exhale replay, prolonged loss and explicit resume, delivery, recalibration with reversed polarity and switching to keyboard mid-move. The test host has no native SDK connection. Real-player reliability and response time remain open.

## Code review findings

- The SDK owns a cloned track as well as the preview source. Teardown now stops the preview, clears the video element and calls destroy immediately to release the clone and close the port before another session attaches. The lifecycle test checks both tracks. The Electron walkthrough also checks oscillator scheduling and mute, direct pin interaction and switching between the two bridge poses at the same replay position.
- Sample timestamps come from each decoded point. Repeated windows cannot advance the high-water mark twice. Mode changes clear the arm and freeze active playback. No test harness is imported by the application.
- Validation freshness, sample age and manual labels are conservative assumptions. Sustained packet cadence, phase quality, service traffic and camera release on quit still need verification. The timing display shows age since the accepted sample, not human response latency.
- Provisional control is one armed step per direction. Do not infer continuous control quality from the tests.

## Physical pilot to run

Obtain consent. Keep only aggregate counts and timing summaries by default. Begin with one seated player, then repeat with 3–5 consenting players if available.

1. Time from camera activation to first stable trace. Check that ordinary framing shows a trace, measured timestamps progress and marks survive two natural cycles. Record callback intervals and delivery age in aggregate. If no phase is detected, check actual validation cadence and units before relaxing gates.
2. After calibration have an observer independently mark at least ten transitions in each direction. Use one shared stopwatch for visible chest reversal and first visible motion on armed trials. Keep labels out of inference. Count opposite directions, misses, duplicates and movement without a matching transition. Report correct / total, false triggers per minute and median and p90 latency. State observer reaction uncertainty and display frame interval. Estimate uncertainty with paired observers if available.
3. Repeat with another seating distance or lighting condition. Speak, shift, cover the camera, deny permission, disconnect, reconnect and stop mid-motion. Confirm freeze, explicit recovery, camera indicator off after stop and quit, and no motion from late callbacks.
4. Working targets are about 90% correct direction and typical response within one second. If timing varies, retain checkpoints. If direction fails, evaluate whole-cycle commitment separately before changing the mechanic.

## Recording plan

With explicit recording consent, start after calibration. Keep the live chip, waveform and room in one continuous shot. Arm rewind, inhale, let the weight rise, tap the latch, arm replay and exhale. Hold on delivery and the shadow of the original drop. Stop capture. Exclude keys and bystanders. The demo recording is pending.

## 14 December 2026 Windows readiness baseline

On Windows x64, the unmodified SmartSpectra 3.5.0 device-readiness example loaded the native runtime with the configured key. It returned `blocked` with reason `Input unavailable. Check camera availability and permission, then retry.` SDK logs also reported incomplete device-key provisioning and usage verification status code 0. This readiness run yielded no breathing measurements. It cannot establish which failure prevented capture or explain the earlier Mac trial.

From the project directory, repeat the same readiness check under the interactive account with camera access and connectivity to Presage:

```powershell
node --env-file-if-exists=.env -e "process.env.PHYSIOLOGY_API_KEY=process.env.PRESAGE_API_KEY;require('./node_modules/@smartspectra/node-sdk/samples/device_readiness/main.cjs')"
```

After readiness succeeds, run the official streaming example and game with the same camera and lighting. In the game's camera setup, expand **Live signal diagnostics** for preview frame throughput, dropped preview frames, game render FPS, and SDK packet and quality counts. Preview throughput includes dropped frames and does not measure the native SDK processing rate. The warm-up implementation credits sample intervals up to 500 ms and resets accumulated warm-up after a gap exceeding five seconds before calibration. No new hardware measurements justify changing those thresholds. The two trial mappings are experimental until compared on a successful physical session.

## Three-chapter adventure and Iriun device discovery

On Windows x64 the Iriun desktop process was running and SmartSpectra native camera discovery returned both the integrated webcam and Iriun Webcam. Discovery did not test acquisition, real chest measurements, calibration, or completion by breath. The native Electron launch from the managed workspace still failed its runtime-directory access check.

The keyboard integration walkthrough in Edge completed three model inspections, collection and repair, recording and committing a valve action, rewinding and coordinating with the Echo, inspecting the circuit, routing power, climbing to the gate, the three-history ending, and restart. Run the standalone walkthrough with `node tests/adventure-ui.cjs` after `npm run build`. Unit tests also exercise incorrect interventions, all three difficulties, and invalid breath input.

## 14 December · Mac 3D adventure

- Fast-forwarded through five upstream commits ending at d9850be. Fixed the build script that invoked a macOS native esbuild executable as JavaScript.
- Apple M5, Electron 43.8.1, Node 22.23.4. Clean npm install, strict build, 24 tests, original room smoke, isolated breath walkthrough and full adventure walkthrough passed. The automated gameplay route uses accelerated time. The opening WebGL and model diagnostics use real time.
- The adventure walkthrough verified rig load, all three clues, cabinet, repair, valve recording, transfer, a 50% lift stop, retracting the press, power isolation, release, synchronized ending and restart. All three difficulty routes were tested in the simulation. The UI walkthrough used Standard.
- The WebGL diagnostic reported ANGLE Metal at 2040 × 1197 pixels. The keyboard opening scene delivered 240 animation callbacks in 4000.8 ms, about 60 FPS. This is one short observation. It does not measure frame times in the inset, finale or while sensing. The inspector used an 825 × 360 WebGL canvas.
- The isolated breath UI test uses synthetic timestamped protobuf messages and a separate test host. After calibration it verified that an inhale alone held the adventure time at 4.80 s, a complete cycle reached 4.03 s and a validation interruption canceled the next move. Unit tests cover target changes and independent lift/press clocks.
- The physical setup window closed before this run observed a video track. Sustained simultaneous capture and rendering, live direction accuracy, full rescue and a continuous demo video remain pending. The keyboard stills in the README contain no camera imagery.

## Submission review, 15 December 2026

The current working tree built on Windows with the installed dependencies. All 24 unit tests passed. The adventure walkthrough ran in Edge using the repository's walkthrough actions with a browser launch adapter. It completed investigation, repair, Echo coordination, power routing, the finale and restart. This covered keyboard gameplay. The normal Electron walkthrough failed before its window opened because Windows denied its sandbox access to the Electron runtime directory.

The native camera acceptance run and demo video are pending. On the graphical demo machine, start the desktop game, choose **Investigate the accident**, open **Use breath**, select Iriun Webcam and allow capture. After calibration, film the readiness indicator, selected direction and world clock together. Show one measured cycle moving the clock, then hold the clock and show the resulting puzzle state. Keep the API key out of the recording. Record the observed result here and add the authorized video link to the DEV draft.

Before publication, confirm the linked repository opens and contains this version when signed out. Confirm individual eligibility and credits for the reported contributor with the entrant. The published DEV post, public repository and video are required by the [Round Two rules](https://dev.to/page/presage-2026-12-09-contest-rules).
