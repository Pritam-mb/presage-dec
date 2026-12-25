---
title: "One Breath Back: a 3D clockwork time-puzzle you steer with your breath"
published: false
tags: devchallenge, presagechallenge, gamedev, electron
cover_image: https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/05-foundry-night-echo.png
---

<!-- Final pre-publish check (invisible when rendered on DEV.to):
  1. Push docs/post-shots/, docs/demo/, docs/dev.md, and LICENSE to https://github.com/Pritam-mb/presage-dec (main), then set the repo to Public.
  2. Replace every [[...]] placeholder with your real live-camera session facts and unlisted YouTube link.
  3. Search for [[ before publishing — zero placeholders should remain.
-->

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)*

## What I Built

A bridge fell. A boiler climbs toward overload. A courier waits.

**One Breath Back** (*The Paradox Engine*) is a real-time **3D time-travel puzzle adventure** built in Electron, TypeScript, and Three.js where **your natural breathing steers the flow of time** — measured through the Presage SmartSpectra SDK.

- **Inhale** rewinds the world clock (gears, windmill, conveyors, and crew reverse smoothly).
- **Pause between breaths** holds time still (no breath holds required).
- **Exhale** advances time forward along the altered timeline.

Rewinding alone cannot solve the puzzle. You roam a physical 3D world, investigate failures, and press **`R`** to record a **Temporal Echo** — a translucent cyan copy of your past self that faithfully replays your timestamped actions (holding a valve, standing on a pressure plate, riding a lift) while you act in the present.

![Original Paper & Ink landing screen](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/01-landing.png)
*Opening landing screen — Paper & Ink monochrome foundry with direct entry to Investigate, Short rescue, and Deck 04 (3D).*

![Classic Foundry opening](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/foundry.jpg)
*The original Paper & Ink Foundry premise — a collapsed bridge, a waiting courier, and a reversible clock.*

![Consent-first SmartSpectra camera setup](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/02-camera-setup.png)
*Consent-first camera setup — opt-in framing, local `.env` or one-session API key, telemetry disabled, and instant keyboard fallback.*

### Three Distinct 3D Voxel Worlds + Customizable 2v2 Mode (**Deck 04**)

All three playable worlds share the **Paper & Ink** editorial identity (with a toggleable **Night shift** dark mode), `16×16` pixel voxel textures, a **360° orbit camera** (mouse drag or `J`/`L`, camera-relative `WASD`, `V` to switch between `Follow` / `Shoulder` / `Blueprint`), and zero pop-up checklists:

![Deck 04 intro title card](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/03-foundry-intro.png)
*Deck 04 title card — switch directly between Clockwork Foundry, Auto Garage, Windmill Farm, and 2v2 Custom Builder.*

#### I · Clockwork Foundry
A `40×24 m` industrial deck featuring a live-pressure boiler, twin presses, animated conveyors, forklift, yellow ladders, upper mezzanine coolant wheel (slows the overload countdown by 40%), flywheel, copper coils, and 6 animated crew workers who walk backward during rewind. Record an Echo to hold `Valve A` while you trigger `Plate B` and free the caged worker.

![Clockwork Foundry Follow view](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/04-foundry-follow.png)
*World I: Clockwork Foundry (Paper theme, Follow camera) — boiler pressure gauge, ladders, mezzanine coolant wheel, animated crew, and timeline rail.*

![Clockwork Foundry Night shift with Temporal Echo](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/05-foundry-night-echo.png)
*World I: Night shift mode with an active translucent cyan Temporal Echo standing on Plate B while causal conduits light up live to the press.*

![Clockwork Foundry Blueprint overview](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/06-foundry-blueprint.png)
*Blueprint camera (`V` key) showing the entire `40×24 m` deck, conveyors, twin presses, forklift, and floor wiring at once.*

![360-degree Orbit camera view](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/07-foundry-orbit.png)
*360° Orbit camera (mouse drag or `J`/`L`) with camera-relative `WASD` so you can look behind every machine and wall.*

#### II · Auto Garage (2nd Floor)
An asphalt service bay with yellow floor markings, a red 2-post hydraulic car lift holding a raised red sedan, parked teal hatchback and ivory van, roll-up shutter doors, tire stacks, rolling tool chest, and **3 cyan Power Fuses** to hunt before freeing your friend waving from the 2nd-floor observation balcony.

![World II Auto Garage](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/08-garage.png)
*World II: Auto Garage (2nd Floor) — hydraulic car lift with raised sedan, parked vehicles, shutter doors, 3 cyan Power Fuses, and friend on the balcony.*

#### III · Windmill Farm (Barn Loft)
A sunlit meadow with a spinning wooden windmill (reverses on rewind), red timber barn with a 2nd-floor hayloft balcony, green tractor, wheat rows, hay bales, apple trees, cyan pond, and a **Twin Switch Lock (`A` & `B`)** solved with your Echo or a pushed crate.

![World III Windmill Farm](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/09-farm.png)
*World III: Windmill Farm (Barn Loft) — daylight meadow, spinning windmill, red barn hayloft, tractor, wheat rows, and Twin Switch Lock.*

#### 2v2 · Custom Builder (Pass & Play)
Team A (**Saboteurs**) picks any world, mission task, and timer (`45 / 60 / 90 / 120 s`), paints custom walls, crates, and a hidden Keycard on an interactive blueprint canvas, adds an optional 1-line clue, and locks the room. Team B (**Rescuers**) hunts and solves inside the live 3D room, tracking wins on a scoreboard.

![2v2 Custom Builder](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/10-builder-2v2.png)
*2v2 Custom Builder — Saboteurs paint custom walls, crates, and Keycard placement on the interactive blueprint and pass to Rescuers.*

![2v2 Custom room in 3D](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/11-custom-play.png)
*2v2 Rescue phase — custom walls, crates, clue line, and hidden Keycard spawned directly inside the live 3D Windmill Farm.*

### Included: Full 3-Chapter 3D Adventure & Three Histories Finale

The repository also includes the original three-chapter narrative campaign (**The Fracture**, **The Echo**, and **The Paradox**) culminating in a synchronized side-by-side comparison of three timelines on one shared deterministic clock.

![Chapter I The Fracture](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/fracture.jpg)
*Chapter I: The Fracture — 3D inspection of the pin, gear housing, and cable anchor before 0.58 s.*

![Chapter II The Echo Lift](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/lift.jpg)
*Chapter II: The Echo Lift — independent lift and press clocks interlocked with your recorded Temporal Echo.*

![Chapter III The Paradox](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/core.jpg)
*Chapter III: The Paradox — power-distribution routing, Echo coordination, and rescue release gate.*

![Three Histories finale](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/final2.jpg)
*Finale: Three Histories — Original disaster, Bridge repaired, and Both rescued rendered side by side on one clock.*

## Demo

- **Video (unlisted YouTube, ~3:22 + uncut live breath segment):** [[INSERT UNLISTED YOUTUBE URL AFTER SPLICING LIVE CLIP]]
- **Repo demo preview & splice guide:** [`docs/demo/one-breath-back-demo.mp4`](https://github.com/Pritam-mb/presage-dec/blob/main/docs/demo/one-breath-back-demo.mp4) and [`docs/demo/live-insert-guide.md`](https://github.com/Pritam-mb/presage-dec/blob/main/docs/demo/live-insert-guide.md). The preview uses real Electron screenshots and keyboard-mode gameplay bursts plus an explicitly labeled **conceptual** breathing-signal diagram, with a quiet placeholder slate (`2:56–3:12`) reserved for splicing one continuous uncut webcam + game take.

### Live Verification Snapshot

- **Camera route:** [[built-in webcam / Iriun phone camera]]
- **Resolution / delivered FPS:** [[e.g. 640×480 @ X FPS]]
- **Ten-breath trial (20 manual onset marks; includes human reaction time):** [[N / 20]] detected, median delay [[X ms]], range [[min–max ms]], stable samples [[n / N]]
- **Signal-lost test:** [[pass/fail — briefly covered camera froze the clock with no random motion]]

> **Honesty note:** Automated unit and Electron UI walkthrough tests (`npm test`, `tests/factory-ui.cjs`) use synthetic fixtures and keyboard input. They do **not** verify live physical sensor performance. Full dated logs live in [`docs/verification.md`](https://github.com/Pritam-mb/presage-dec/blob/main/docs/verification.md).

## Code

- **Repository:** [https://github.com/Pritam-mb/presage-dec](https://github.com/Pritam-mb/presage-dec)
- **Previous 3D Adventure checkpoint tag:** `checkpoint-3d`
- **Stack:** Electron `43.8.1` · TypeScript `7.0.2` · Three.js `^0.187.0` · esbuild `0.28.2` · `@smartspectra/node-sdk` `3.5.0`

### Setup Instructions

```bash
git clone https://github.com/Pritam-mb/presage-dec.git
cd presage-dec
npm ci
npm run build
npm test
npm start
```

- **Keyboard mode** works out of the box with no camera, no account, and no API key.
  - Deck 04 controls: `WASD` / Arrows move (camera-relative), `J` / `L` or mouse drag orbit 360°, `0` reset camera, `E` interact, `R` record/spawn Echo, `Q` rewind, `V` cycle camera (`Follow` / `Shoulder` / `Blueprint`), `T` toggle `Paper` / `Night shift`, `M` blueprint map, `?` help.
- **Live breath mode:** Add `PRESAGE_API_KEY=your_key` to a local git-ignored `.env`, **or** paste it into the masked single-session field after clicking **Use breath** / **Allow camera**.
- **Automated checks:**
  - `npm test` — `38` deterministic simulation, breathing-pipeline, Echo, and adventure tests (synthetic fixtures).
  - `node tests/factory-ui.cjs` — headless Electron walkthrough verifying all 3 worlds, tasks, 2v2 custom builder, and custom 3D wall spawning.

## How It Responds to Human Signals

The app integrates **`@smartspectra/node-sdk` `3.5.0`** inside the Electron runtime and keeps sensor processing cleanly separated from deterministic simulation and Three.js rendering.

![Conceptual SmartSpectra signal architecture diagram](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/12-signal-architecture.png)
*Conceptual pipeline diagram (illustrative waveform model — **not** a live recording): Capture → Readiness → 2-Point Calibration → Reversible 3D World Clock.*

1. **Signal decoded:** `breathing.upperTrace` (timestamped chest movement waveform) and `breathing.rate` (confidence & timestamp), decoded from protobuf metrics in [`src/camera.ts`, lines 178–186](https://github.com/Pritam-mb/presage-dec/blob/main/src/camera.ts#L178-L186). Breaths-per-minute alone cannot indicate *direction*, so signed chest movement is used.
2. **Readiness & freshness gating:** The SDK runs its warm-up (~30 seconds). Every callback verifies `ProcessingStatus.kRunning`, `ValidationCode.kOk`, monotonic non-future timestamps (`stamp <= now + 80 ms`), and sample stability. Invalid or stale data immediately calls `s.invalidate()` and pauses time — it never invents a breath.
3. **2-point calibration:** After warm-up, the player labels one ordinary **inhale** and one ordinary **exhale** to set waveform polarity and adaptive deadband (no breath holds or speed challenges).
4. **Real-time temporal mapping:** Inhale rewinds the deterministic world clock (reversing gears, windmill, conveyors, and crew); pausing between breaths holds time still; exhale advances forward.
5. **Signal-lost safe hold:** If readiness drops (player leaves frame or covers the camera), the game freezes safely with zero random motion and resumes only after readiness returns.

![Conceptual signal-lost safe-hold diagram](https://raw.githubusercontent.com/Pritam-mb/presage-dec/main/docs/post-shots/13-signal-lost-diagram.png)
*Conceptual safe-hold state (illustrative waveform model — **not** a live recording): losing readiness freezes the clock immediately rather than drifting.*

### What Was Hard

- **Framing and lighting sensitivity:** In early diagnostics (`docs/verification.md`, 13 Dec Mac session), shifting posture produced face-too-low/high and chest-outside-frame codes, yielding 8 distinct upper-trace timestamps with 0 marked stable. Windows readiness checks on 14 Dec also logged a usage-verification status code 0. Consistent front lighting, keeping upper chest and shoulders in frame, and waiting through the full ~30 s warm-up proved essential.
- **Designing fun puzzles around respiratory latency:** Continuous real-time breath steering can feel sluggish if one missed breath ruins a jump. Pairing **Temporal Echo recording** with reversible time clocks turns natural breathing into a deliberate, atmospheric puzzle verb.
- **[[Add 1–2 sentences from your own live webcam session — what worked best and what surprised you.]]**

## Prize Categories

**Best Game or Interactive Experience.**

One Breath Back turns ordinary breathing into the core puzzle mechanic: rewind a mechanical accident with your inhale, leave a recorded cyan **Temporal Echo** of your past self holding a valve or plate, and cooperate across time across three distinct 3D voxel worlds — plus a customizable pass-and-play **2v2 Saboteurs vs. Rescuers** builder.

## Consent and Data Handling

- **Opt-in camera with visible indicator:** Camera access starts only after the user explicitly clicks **Use breath** / **Allow camera** and grants permission. A visible indicator stays on while the camera is active, and **Stop camera** immediately ends both the preview and cloned SDK video tracks.
- **No video, image, or audio saved to disk:** Frames stay in memory for live SmartSpectra processing and are never recorded or persisted by the game.
- **SDK telemetry & accumulated output disabled:** Set explicitly in [`src/camera.ts`, lines 129–133](https://github.com/Pritam-mb/presage-dec/blob/main/src/camera.ts#L129-L133):
  ```ts
  new SmartSpectraSDK({
    apiKey,
    enableTelemetry: false,
    enableAccumulatedOutput: false,
  })
  ```
- **Metric sets read:** Only `breathing.upperTrace` and `breathing.rate` are decoded in [`src/camera.ts`](https://github.com/Pritam-mb/presage-dec/blob/main/src/camera.ts#L178-L186).
- **Network audit disclosure:** *I did not independently audit outbound network traffic.* Presage manages its authenticated API services under its [privacy policy](https://api.physiology.presagetech.com/privacypolicy).
- **AI services inside the game:** None.
- **API key handling & deletion:** Read from a git-ignored local `.env` file (confirmed via `git check-ignore -v .env`) or entered into a masked single-session field (never committed to the repository).
- **Local files & retention:** Rolling breathing buffers and calibration remain in memory and clear when the camera stops or the app exits. If a player explicitly exports a rescue card PNG or timing-trial JSON (`timefold-trial-*.json`), they can delete those files via their file manager.
- **No health claims:** One Breath Back is an entertainment puzzle game only. It does **not** diagnose, treat, monitor, interpret, or make claims about any player's health or medical condition.

## Agent Session

[[Optional: upload a sanitized coding-agent transcript at https://dev.to/agent_sessions/new (check carefully for API keys and personal data first), set it to Public, and embed/link it here — or delete this section before publishing.]]

---

*Built with Electron, TypeScript, Three.js, `@smartspectra/node-sdk` 3.5.0, Fontsource (Instrument Serif & IBM Plex Mono), and custom voxel/clockwork geometry.*
