# One Breath Back — Project Summary

Updated 15 December 2026

## At a glance

**One Breath Back** is a single-player time-travel puzzle game set in a clockwork foundry. A courier is trapped on a broken bridge and a worker is caught near the power machinery. The player investigates the accident, repairs the mechanism that started it, records an action as a temporal Echo, and manages the consequences of the repair.

The player explores and chooses interactions with keyboard or pointer. In the planned live path, measured breathing from the Presage SmartSpectra SDK controls movement through the world clock. An Echo is a recording of the robot’s earlier in-game actions. It is not another player and does not record video or breathing.

## The player’s goal

Get the courier across the bridge, then rescue the worker affected by redirected power. The puzzle asks the player to understand this chain of cause and effect:

1. A keeper slips out of the counterweight assembly.
2. The unsupported weight falls and hits the bridge.
3. The impact damages the gear and cable.
4. Repairing the keeper saves the courier but changes where the load goes.
5. A recorded Echo operates one control while the player reaches another.
6. The final power route determines whether both people can escape.

A failed attempt should explain which dependency remains unresolved and let the player rewind or replan.

## Chapters

### Foundry tutorial

The original Foundry screen is the opening and short introduction to time control. The player rewinds the collapse, secures the pin, and replays the crossing. The scene shows the outcome and offers a comparison between collapse and rescue.

### Chapter I — The Fracture

The player walks between the pin assembly, gear housing, cable anchor, and parts cabinet. Opening a machine brings up an inspection view. The player can rotate the model, zoom, remove its cover, and scrub the event time. Clues tell when each part failed.

The intended deduction is that the keeper slips before the weight falls, while the damaged gear and cable fail after impact. The player collects a spare keeper, rewinds to the repair window, and tests a fix. Incorrect repairs lead to an explained collapse. The correct repair saves the courier and introduces a power problem.

### Chapter II — The Echo

The player records the robot holding a bypass valve, commits that action as an Echo, rewinds, and replays the event. The Echo keeps the valve open while the player boards a distant lift.

Partway up, a press blocks the shaft. The player selects the press and rewinds that mechanism while the lift and valve Echo remain fixed. The player chooses which machine’s clock to move, because rewinding all machines would undo the lift’s progress.

### Chapter III — The Paradox

The bridge repair sends power into the foundry’s upper machinery. The player inspects the distributor, traces the circuit, isolates the bypass using the Echo, chooses a power route, climbs to the release gate, and tests both rescues.

The ending presents three synchronized histories: the original disaster, an incomplete repair, and the final rescue. Starting a new investigation changes the distributor wiring and its clue.

## Controls

The adventure currently supports keyboard and pointer play:

- A/D or arrow keys move the robot.
- J jumps and W climbs at a ladder.
- E interacts with a nearby machine.
- Clicking a station moves the robot to it.
- Dragging an inspection model orbits it. Scrolling zooms. The inspection time slider changes the displayed state.
- Q selects rewind, S holds time, and R selects advance.
- F starts or commits an Echo recording in Chapter II.
- 1 and 2 choose the Lift and Press local clocks.
- Escape opens settings for difficulty, motion, sound, and quality.

In live mode, the player selects rewind, hold, or advance. A measured inhale followed by an exhale moves the selected world clock by a bounded step. Invalid signal pauses the clock until readiness returns and the player selects a direction again.

## Difficulty, replay, and presentation

Story, Standard, and Expert adjust clue and timing guidance. They do not ask the player to breathe faster or hold their breath. A new investigation changes distributor wiring and a causal clue.

The visual direction keeps the monochrome Foundry, industrial silhouettes, an expressive courier, and controlled brass and teal accents. The adventure uses a Three.js world, procedural mechanical models, and a Blender courier asset. The original Foundry screen remains the default landing view. **Investigate the accident** opens the adventure.

The presentation includes mechanical animation, a cyan Echo interval, a Causality Lens, robot reactions, synthesized sound, and a three-history finale. Sound, reduced motion, and keyboard play are available.

## SmartSpectra and the camera

The desktop app integrates `@smartspectra/node-sdk` 3.5.0 through the Electron main process, preload, and renderer. The player opts into camera use, receives a preview, completes warm-up, and labels one ordinary inhale and one exhale. The application interprets timestamped upper-chest movement and quality information. The SDK supplies measurements. The game infers respiratory direction.

The signal processor handles timestamp order, repeated samples, smoothing, calibration, freshness, and signal quality. Invalid input does not invent breath events. The timing experiment compares Breath-Cycle Shuttle and Position Scrub on the same measurements. Its local report is optional. Video is not saved to disk. Optional SDK telemetry and accumulated output are disabled. The game does not use an LLM service.

A masked one-session key field and ignored local `.env` file are supported. Iriun Webcam can be selected so a phone can provide video to the desktop app when linked through Iriun.

## Project structure

- `main.cjs` creates the Electron window, scopes camera permission to the local page, binds SDK IPC, and reads the local key.
- `preload.cjs` exposes the isolated SDK and key bridge.
- `src/camera.ts` manages SDK session, camera source, packet decoding, quality, diagnostics, and teardown.
- `src/signal.ts` warms, calibrates, and estimates breath direction.
- `src/game.ts` contains the original deterministic bridge tutorial.
- `src/adventure.ts` holds chapter clocks, clues, Echo recordings, interlocks, failures, and routing.
- `src/adventure-ui.ts` connects player input, the 3D scene, inspection, chapters, and presentation.
- `src/three/` contains the Three.js world, machinery, courier, and object inspector.
- `src/audio.ts` synthesizes game sound locally.
- `tests/` contains unit, SDK adapter fixture, and keyboard walkthrough tests.
- `docs/dev.md` is an unpublished DEV submission draft.
- `docs/verification.md` records test and hardware results.
- `docs/update.md` is the expanded product and acceptance specification.
- `docs/session-handoff.md` lists current direction and next physical test.

## Verified

- The Windows TypeScript build succeeds.
- The latest unit test run passed 24 tests.
- The Edge keyboard walkthrough completed the chapters, including inspection, repair, Echo coordination, power routing, ending, and restart.
- SmartSpectra camera discovery listed the built-in webcam and Iriun Webcam.

## Still unverified

- Electron window launch in this managed Windows workspace fails because the sandboxed process is denied access to the runtime folder. Browser tests do not verify Electron camera permissions or the native bridge.
- Camera discovery did not verify Iriun capture, chest measurements, stable breathing, calibration, or control of the game.
- Earlier physical tests did not complete calibration. A Mac diagnostic captured eight chest timestamps, none marked stable. The Windows SDK readiness example returned input unavailable and logged a usage-verification failure.
- No complete real-breath rescue has been demonstrated or recorded.
- The public repository has not been confirmed to contain the current working tree. The current local changes have not been committed or pushed.
- The DEV submission remains unpublished and the demo video is pending.

The challenge requires a functional app using a live signal, a demo video that clearly shows the integration and signal, a public source repository, a DEV post tagged `#presagechallenge`, and a Consent and Data Handling section. [Official Round Two rules](https://dev.to/page/presage-2026-12-09-contest-rules)

## Submission sequence

1. Launch Electron on the intended demo machine and confirm the Foundry screen is the default.
2. Connect the phone through Iriun and confirm capture in the app.
3. Observe stable chest samples in diagnostics and complete calibration.
4. Complete a rescue with measured breathing, including the Echo puzzle if the session is stable.
5. Record an honest continuous segment showing camera consent, readiness, the selected direction, and the game reacting to live breathing. Keep the API key out of frame.
6. Push the reviewed source, setup instructions, privacy details, and verified results to the new public repository.
7. Add the authorized video link and correct repository links to `docs/dev.md`, verify credits and individual eligibility, then publish before the deadline.

## Local commands

Run from the repository root:

```powershell
npm ci
npm run build
npm test
npm run test:adventure
npm start
```

Automated tests use synthetic fixtures for repeatable checks. They do not count as live sensor verification.
