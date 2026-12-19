# One Breath Back · The Clockwork Paradox

A clockwork courier gets one impossible job. Hold a bypass valve on one side of the foundry and ride the lift on the other. Record your past self at the valve, then rewind only the press blocking the shaft.

[Install](#quick-start) · [Adventure controls](#adventure-controls) · [Breath setup](#breath-controls) · [Verification](#verification) · [Design notes](docs/research.md) · [DEV draft](docs/dev.md)

![The lift at its mechanical stop, with the recorded courier visible at the bypass valve in the inset](docs/lift.jpg)

> **14 December 2026 · Playable development build**
> All three chapters have a tested keyboard route. The adventure accepts SmartSpectra input. A complete physical breath-controlled rescue, gameplay performance during sustained capture and the competition video remain unverified.

## Quick start

Use **macOS on Apple Silicon** with Node **22.23.4** and npm **10.9.9** for the tested configuration. The first install and Electron launch require internet access for dependencies. Source access is required while the repository is private.

```sh
git clone https://github.com/Pritam-mb/presage-2.git
cd presage-2
npm ci
npm start
```

The app opens in keyboard mode. No account, camera or Presage key is needed for this path. Choose **Investigate the accident** to start The Fracture and continue through The Echo and The Paradox. Extras contains the short rescue and experimental Press Hall. The adventure requires WebGL 2. The Blender model ships in the repo.

## Press and flywheel proof

From the title screen choose **Extras ? Try the 3D Press Hall**. Choose **Use live camera**, consent and calibrate as usual. Keep the face and upper chest in frame. Once back in the room, breathe naturally for several cycles while the game estimates your comfortable endpoints. The position of the press follows chest position. The flywheel follows the exhale. **Practice** uses a labeled simulated curve and offers a manual position slider.

At the valve press E to pin a completed exhale, walk to the lift with D and press Space to arm. The next detected inhale drives the press while the wheel plays the captured curve over 55% of typical inhale duration. Only overlapping wheel and upward press travel inside a catch earns progress. Move the delay marker after a miss. Wide teeth expands the engagement window. R discards the current attempt and preserves the last locked catch. Esc pauses. The room keeps curves in memory and clears them on exit or mode change.

On the demo machine, record the press returning to the same pose at the same chest position, one captured exhale turning the wheel during a later inhale, and a dropout followed by a fresh arm. Record capture-to-display delay separately from sample age. The prototype is a separate launch choice until these physical checks pass.

## Adventure controls

In the Press Hall, exhale to advance the whole room and inhale to rewind. Quiet input freezes time. Keyboard players can hold the left or right arrow or use the clock buttons. A/D walks while time advances. If the press catches you, rewind before the fall and move differently. Air drains while freezing or rewinding, and advancing restores it. At the valve, hold F while time advances to record, release and press G to drop the Echo. Leave the Echo on the valve and advance while standing on the lift. R retries the checkpoint. Save the optional PNG at the lift or continue into the 3D rescue.

| Action | Control |
| --- | --- |
| Move, jump, climb the release ladder | A/D or arrows, J, W |
| Approach and use a machine | Click its label or model, or press E nearby |
| Examine | Drag to orbit, scroll to zoom, open the cover and scrub inspection time |
| Rewind, hold, advance | Q, S, R |
| Record or commit a take | F in Chapter II |
| Select a local clock | 1 for Lift, 2 for Press |
| Pause and adjust difficulty, motion, sound or quality | Escape or Settings |

**Camera mode.** Choose Use breath and calibrate as described below. In the Echo lift, select Rewind and inhale to move the selected clock backward, or select Advance and exhale to move it forward. Hold cancels pending input. If readiness drops, reframe and select the direction again. Stop camera returns to keyboard control. There is no real-time countdown.

**The timeline.** Walking is independent of the world clock. The cyan band marks the first valve interval on the recorded track. Settings, the notebook and inspection pause time. The lens explains dependencies. Story accepts two clues. Standard needs all three and an extra circuit inspection. Expert also requires the transfer in the middle of the recording clock.

<details>
<summary>Walkthrough with spoilers</summary>

1. **The Fracture.** At the pin, gear and cable, remove the cover and rotate to the rear. Scrub to the end and examine each clue. Take the keeper from the cabinet. Rewind to zero, repair the pin and advance to the end.
2. **The Echo.** Begin recording at zero. Use the bypass valve, stay there and advance past halfway. Hold and commit. Rewind to zero. Inspect the distributor. Advance to the middle of the cyan interval and hold. Board at the transfer latch. Advance the lift to its stop. Select Press and rewind. Advance the lift again.
3. **The Paradox.** Meet the Echo at the bypass within the recorded interval. Isolate pressure there. Inspect the distributor again and route to the bus that vents outside. Walk to the release gate, climb, operate it and advance. Scrub the three histories together. A new investigation swaps the wiring.

</details>

| The Fracture | The Paradox |
| --- | --- |
| ![Bridge investigation](docs/fracture.jpg) | ![Clockwork core and distributor](docs/core.jpg) |

## Foundry tutorial

The following controls apply to the original single-room tutorial. Its R key resets the room. In the adventure, R advances time.

| Moment | Keyboard | Live SmartSpectra |
| --- | --- | --- |
| Broken bridge | Space to rewind | Enter & arm rewind, then inhale. Space arms later attempts |
| Before the fall | Space to secure the latch | Same deliberate tap |
| Pin secured | Space to replay | Space to arm, then exhale |
| During motion | Space to pause or resume | Same, with valid input |
| Delivery | Space to restart | Same |
| Any checkpoint | R resets | R resets while retaining the camera session |

Try **→** instead of locking the latch in keyboard mode to see the collapse again. During the rescue, a faint second weight traces the original fall. Use the on-screen buttons for pointer play. Tab and Enter operate focused controls. Sound starts on after the first interaction. The sound toggle mutes the game. Motion respects system preferences and can be reduced in the header.

### Explore the room

- Click the courier for a hint. Click the pulsing latch directly at the decision.
- After delivery in keyboard mode, select **Compare paths**. Drag the timeline or use the arrow keys while the slider has focus. Switch between **Show collapse** and **Show rescue** at any instant. Escape returns to the completed room.
- [Web Audio cues](src/audio.ts) distinguish the falling weight, latch, bridge, footsteps, time direction and arrival. All tones are synthesized locally.

## Breath controls

1. Get your own key from [Presage](https://physiology.presagetech.com/auth/login). Paste the key under **Use breath** for one session. For repeated testing, in the project directory create a local **.env** with one line beginning with `PRESAGE_API_KEY=` followed by your key. Alternatively export the variable in your shell. Restart the app. Never commit or share this file.
2. Select **Use breath**, read the notice, then choose **Allow camera**. Accept the macOS prompt. Keep one face and upper chest visible, the camera still and the light even.
3. Follow the preview arrow and framing hint. A check means framing is accepted. The progress bar tracks warm-up and the trace appears only after stable samples arrive. Breathe normally. Allow at least 30 seconds for stable measurements. Press Space midway through an inhale and again midway through an exhale. A mismatched exhale keeps your first mark. Choose Retry to replace both marks. Avoid holding your breath.
4. For the adventure choose **Return to adventure** and use the controls above. For the tutorial choose **Enter & arm rewind** or press Space once calibrated. Inhale to rewind. Press Space to lock the pin, press Space again to arm replay, then exhale. Only fresh measurements can start a move. The game waits at the latch for as long as needed.
5. **Use keyboard** stops capture and preserves the scene. Signal loss freezes motion immediately. If readiness returns in under 1.2 seconds the current step continues. After longer interruptions, reframe and press Space to resume or re-arm. **Recalibrate** lets you relabel without leaving the puzzle.

For Iriun, connect the phone through the Iriun desktop app and select **Iriun Webcam (phone)** in setup. Previous Windows discovery succeeded. Acquisition and sustained measurements with this source are unverified.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Key or SDK missing | Start from the repository root. Check the variable name, architecture and npm install. |
| Access denied | Check System Settings → Privacy & Security → Camera for Electron and quit other camera apps. |
| Waiting for stable signal | Adjust lighting and framing, sit still and avoid speaking. If it persists, use keyboard play and report device details without raw traces. |
| Signal lost during motion | Playback freezes. Restore input and press Resume or stop capture and resume by keyboard. |

## How the puzzle works

The tutorial scene is a function of timeline position and one saved decision. At 16% the loose weight starts falling. At 44% it strikes the bridge. The pin blocks the fall on the repaired path. The courier can then travel past the hinge. The original and repaired outcomes share the same animation tracks.

| Layer | Responsibility |
| --- | --- |
| [Main](main.cjs) and [preload](preload.cjs) | Sandboxed local Electron page, video-only permission handler, key lookup, official SDK bridge |
| [Camera](src/camera.ts) | Start and destroy sessions, process validation events, decode SDK protobufs |
| [Signal](src/signal.ts) | Six-second rolling trace, freshness, polarity calibration and direction changes |
| [Adventure](src/adventure.ts) | Recorded valve intervals, local clocks, press interlock, branch resolution and state serialization |
| [Three.js](src/three/world3d.ts) | Perspective views, raycasting, Echo inset, instanced architecture and synchronized ending |
| [Courier](src/three/courier.ts) | Skeletal GLB loading, stride animation and reactive gestures |
| [Room](src/game.ts) | Mode isolation, arming, checkpoints, pause and deterministic outcomes |
| [World](src/world.ts) and [controls](src/app.ts) | Procedural SVG illustration, timeline playback, trace and audio cues |

The room runs on one device. There is no game backend or database. A new room can reuse the sensor adapter and replace the pose function and artwork. Native capture cost, service availability and per-account usage limits still apply. Concurrent load and other platforms have not been benchmarked.

## Privacy

Camera access begins only after opt-in. SmartSpectra processes frames locally and uses authenticated Presage services. Video stays off disk. The optional **Test breath timing** panel captures up to five minutes of chest movement, sample and arrival times, phase and quality readings in memory. Two meters show the same calibrated samples. In the trial, choose Rewind, Advance or Hold. One measured inhale followed by an exhale steps the shuttle one eighth of the timeline. Position Scrub maps chest displacement into a small window around impact. The trial export includes both positions per sample. Mark ten natural cycles, then select **Save trial JSON** for a local copy or **Discard trial**. Keyboard mode clears the trial. Delete any exported copy in your file manager. Manual onset marks are approximate. The report includes missed and wrong-direction detections and signed delays relative to those marks.

## Verification

| Command | Coverage |
| --- | --- |
| `npm ci` | Reproduce the dependency lock |
| `npm run build` | Strict TypeScript check and local renderer/preload bundles |
| `npm test` | 27 tests including SDK decoding, simulated media lifecycle, signal gates and both puzzle outcomes |
| `npm run test:adventure` | Electron keyboard walkthrough, 3D rig load, lift interlock, rescue and restart |
| `node tests/diagnose-3d.cjs` | After build, inspect WebGL, frame cadence and screenshots without the camera |
| `npm run test:breath` | Isolated Electron test with synthetic SDK packets, two calibration directions, dropouts, delivery, keyboard recovery and a 3D shuttle step |
| `npm run smoke` | Launch Electron with an empty key, check fallback and play both branches through restart |
| `npm run format` | Format source and tests |

The smoke test writes camera-off stills to the macOS temporary directory. [Verification report and pilot protocol](docs/verification.md) distinguish fixtures from physical results.

### Rebuilding the model (optional)

Use Python 3.11 in a separate environment. Install `bpy==4.5.3` and `numpy<2`, then run `python tools/courier.py`. This regenerates [courier.glb](assets/courier.glb) using Blender. No Blender installation is needed to play.

## Build history

| Milestone | Status |
| --- | --- |
| 01 · Native integration | Native load verified, calibration and validation implemented |
| 02 · The Foundry | Both branches exercised in Electron |
| 03 · Failure handling | Denial, duplicate data and disconnect covered with test inputs |
| 04 · Live qualification | Real capture and chest decoding confirmed. Stable calibration and observer-marked measurements pending |
| 05 · Submission | Draft prepared. Public repository, live video and DEV publication pending |

![Three synchronized histories in Electron](docs/finale.jpg)

## Credits and challenge

Original illustration and game logic for this project. Built with [SmartSpectra](https://github.com/Presage-Security/SmartSpectra/tree/main/nodejs), Electron, TypeScript and esbuild. Instrument Serif and IBM Plex Mono are delivered locally through Fontsource. Dependencies retain their own licenses, including Presage’s SDK terms. Codex assisted with implementation, research and tests.

[Presage SmartSpectra SDK Challenge, Round Two](https://dev.to/challenges/presage-2026-12-09) · Best Overall Human-Sensing App and Best Game or Interactive Experience · [Contest rules](https://dev.to/page/presage-2026-12-09-contest-rules)
