---
title: One Breath Back — The Clockwork Paradox
published: false
tags: devchallenge, presagechallenge
---

*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)*

## What I Built

Your breath is the rewind button. A worker is trapped above the Press Hall. As you exhale, the press cycles and your courier can move. Get caught and you can inhale to undo the fall. Change your next move and the room follows a different history. Rewinding spends foundry air. Advancing restores it.

At the valve, record yourself standing on the switch, then drop your Echo and board the lift. Your past self holds the valve open as the lift rises. The room awards a rescue card showing your input trace and the air you spent. The lift also leads to the existing 3D rescue.

## Demo

**Pending physical verification and a continuous live take.** Replace this line with the video before publishing.

## Code

[Source, setup and controls](https://github.com/Pritam-mb/presage-2). Run `npm ci` and `npm start` from the repository root. The documented reference configuration is Apple Silicon with Node 22.23.4. Choose **Play the rescue**. In the press hall choose **Use breath**, enter your Presage key, select your camera and grant access. After warm-up, mark the middle of an inhale and an exhale to calibrate.

## How It Responds to Human Signals

The Electron app uses the SmartSpectra renderer and native bridge. It decodes chest movement from the breathing waveform. A rate in breaths per minute alone cannot tell the game which way time should move.

Calibration marks establish waveform polarity and scale. The Press Hall estimates signed velocity from the recent chest trace, applies a 0.15 deadband and smooths velocity over about 150 ms. Its 60 Hz timeline supports up to 4? reverse and 2? forward playback. Air and elapsed run time continue outside the rewind history. Losing readiness pauses the room. The trace and reversible music expose the direction change during play.

[Verification notes](https://github.com/Pritam-mb/presage-2/blob/main/docs/verification.md) separate automated results from live observations.

## Prize Categories

**Best Game or Interactive Experience.** A player can undo a fall, leave a recorded Echo at the valve, and operate the press while the Echo holds the lift steady.

## Consent and Data Handling

Press Hall keeps run and Echo samples in memory. Saving a rescue card writes a PNG containing the trace and game statistics. Players can delete that image from their downloads. The room does not save a best-run recording.

The camera starts only after the player chooses camera play and grants access. A local preview helps with framing. Stop camera ends the session and returns to keyboard play.

SmartSpectra processes video locally and uses authenticated Presage services. Optional SDK telemetry and accumulated output are disabled. Video stays off disk. Players can explicitly start a five-minute local timing trial and export its chest samples, quality readings and manual marks to JSON. Discard clears the in-memory trial. Players delete exported files through their file manager. The game uses no analytics or AI service. It keeps a rolling movement buffer and calibration in memory and releases them when the session ends. Users control their local key file. Presage manages its own service records under its [privacy policy](https://api.physiology.presagetech.com/privacypolicy).

## Credits

I used Codex for development and testing, Presage's Electron example for integration guidance and Fontsource for Instrument Serif and IBM Plex Mono. The workshop illustration, rigged Blender courier and Three.js world were built for this entry. The [design notes](https://github.com/Pritam-mb/presage-2/blob/main/docs/research.md) credit relevant prior games.
