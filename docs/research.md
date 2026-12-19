# Engineering notes • 13 December 2026

## Evidence and decisions

- [Challenge](https://dev.to/challenges/presage-2026-12-09) and [rules](https://dev.to/page/presage-2026-12-09-contest-rules) — individual, 18+, one new entry. Public source, setup, live demo video, tagged DEV template and consent disclosure required. Best Overall Human-Sensing App and Best Game or Interactive Experience. Deadline Dec 27, 2026 23:59 Pacific (Dec 28 13:29 IST). Check personal eligibility before entering.
- [Through the Storm](https://dev.to/vadim_albarov/through-the-storm-three-minutes-from-tense-breathing-to-calm-guided-by-the-sea-51ha) already maps breath direction to steering. Our design holds time at a mechanical decision and shows a counterfactual replay. No claim of worldwide uniqueness.
- [Electron sample](https://github.com/Presage-Security/SmartSpectra/tree/90f0cbb4018362ddf5e1a6c3ae2875e92e41861e/nodejs/samples/electron-quickstart) and [metrics](https://github.com/Presage-Security/SmartSpectra/blob/main/nodejs/docs/metrics.md). Inspected installed 3.5.0 js/renderer/timestamp.js, messages/generated.d.ts, renderer/index.js and main/index.js. WebCodecs frame times are anchored to Unix microseconds. Compare individual upperTrace timestamps with Date.now after dividing by 1000. Window payloads may overlap. Test actual callback cadence with hardware. No phase event found. Stable inherits the breathing rate verdict, threshold 45. No separate chest confidence.
- [Measurement quality](https://smartspectra.presagetech.com/docs/measurement-quality) — stable camera, upper chest visible, even lighting, no talking, 30 s minimum before using the waveform. [Privacy](https://github.com/Presage-Security/SmartSpectra/blob/main/docs/telemetry-and-privacy.md) — disable telemetry explicitly, retain required service authentication.
- Sensor hypothesis for a pilot. Reject old samples at 1.2 s and old validation at 1.5 s. Smooth using 140 ms exponential decay. One inhale and one exhale train the signed mean of opposing 700 ms displacements. Require opposite signs and an exhale magnitude between 0.15 and 6 times the inhale. A 400 ms change over 23% of that mean sustained for 160 ms yields a direction edge, with extreme jumps rejected. These are tuning parameters awaiting live data.

## Design references

[Soundings](https://dev.to/mohammad_sahid_d12e05d345/soundings-close-your-eyes-and-hear-your-breathing-as-the-tide-1nlf) explores breathing as sound. The room instead uses a discrete, armed checkpoint to make a causal change visible. Neither prior project supplied source code or art. The [official template](https://dev.to/challenges/presage-2026-12-09) informed the DEV draft. The optional agent transcript is omitted.

## Runtime checks

The [SDK renderer](https://github.com/Presage-Security/SmartSpectra/tree/main/nodejs) implementation in the installed npm package acquires video, clones a track for frame processing and exposes a preview. The adapter test uses its real event handlers with isolated stand-ins for browser media and Electron transport. The Electron walkthrough uses Playwright Core 1.66.0 and the installed Electron executable. Run the walkthrough with a graphical desktop available. Source launch is supported here. A signed installer and packaged native resources have not been tested.

## 14 December · Clockwork Paradox design review

The previous branch contained Three.js scene and inspector classes. The story screen still built SVG for exploration. The new renderer consumes the existing Adventure state. The landing room remains a lightweight tutorial and keyboard regression path.

| Evidence | Design decision |
| --- | --- |
| [The Last Clockwinder](https://store.steampowered.com/app/1755100/The_Last_Clockwinder/) uses recorded actions to automate tasks | Make a recording hold an actual valve at a specific world time. A second perspective camera renders the remote station during the lift ride. |
| [The Entropy Centre](https://store.steampowered.com/app/1730590/The_Entropy_Centre/) uses object rewind | Require a choice of clocks. Lowering the lift cannot remove the obstruction. The player must preserve its height and retract the press. |
| [Presage measurement quality](https://smartspectra.presagetech.com/docs/measurement-quality) | Keep an indefinite hold at the obstruction. An invalid sample cannot count as a move. The target and direction come from player controls. A fresh, ordered inhale and exhale are required in camera mode. |
| [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) and [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) | Load a locally generated Blender armature once, clone its bones for each character and drive the Echo from simulation time. Stride uses runtime tracks. Other poses are procedural. |
| [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) and [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) | Batch repeated beams, lamps and gear teeth. Render the bypass inset with a scissored viewport. During camera play cap pixel ratio at one and turn off the glow sprites and color filter. |

### Clock rules

- World time is normalized to [0, 1]. The 4.8 s incident scale retains the previous clues. There is no wall-time deadline.
- A recording stores positions and valve transitions at world timestamps. Movement while time is stopped replaces the last point at that instant. Walking away closes the bypass. An expired recording cannot authorize transfer.
- Boarding freezes the world timestamp. The lift and press have independent bounded positions. An extended press limits travel to half height. Its clutch engages at that stop. Switching targets cancels any incomplete breath and pending motion.
- Global steps move up to 0.16 of the timeline. The controller can stop at a recorded opening to keep a short interval reachable. Each local command moves to a mechanical stop. After transfer the same Echo is needed at the bypass before the final release.
- This is a constrained puzzle simulation. It has no general rigid-body collision solver. One Echo, one shaft and one release circuit are implemented. Multiple concurrent recordings and a continuous 60-second disaster are outside this build.
