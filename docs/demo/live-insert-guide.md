# Inserting Your Real Live SmartSpectra Clip

The rendered preview video (`docs/demo/one-breath-back-demo.mp4`, `3:22` / `202 s`) contains:

- **0:00 – 2:56 (`0 s – 176 s`)**: Animated Paper & Ink title, landing screen, consent-first camera setup, conceptual breathing-signal architecture diagram, real keyboard-mode 3D gameplay bursts across all three worlds (Clockwork Foundry, Auto Garage, Windmill Farm), 2v2 Custom Builder, 3-chapter Adventure highlights, and the Three Histories finale.
- **2:56 – 3:12 (`176 s – 192 s`)**: Quiet placeholder slate (**Scene 17 — `INSERT 60–90 s UNCUT LIVE BREATH CLIP`**).
- **3:12 – 3:22 (`192 s – 202 s`)**: Dark-mode outro card.

**Never submit a keyboard-only video claimed as live SmartSpectra verification.** Replace the `176 s – 192 s` slate with one continuous, uncut webcam + screen recording showing:

1. Your face and upper chest in frame alongside the running game (keep your API key out of frame!).
2. Opt-in camera consent, ~30 s warm-up, and 2-point calibration (one ordinary inhale + one ordinary exhale).
3. Your natural inhale rewinding the world clock (gears/windmill/crew reversing) and exhale advancing it.
4. Briefly covering the camera so the game freezes cleanly (`SIGNAL LOST`) with no random motion.

## One-Command `ffmpeg` Splice

Assuming your real uncut clip is saved as `live-take.mp4` (any resolution, 60–90 s):

```powershell
$FFMPEG = (python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())")

# 1. Trim before the slate (0:00 - 2:56)
& $FFMPEG -y -i docs/demo/one-breath-back-demo.mp4 -t 176 -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -ar 44100 -ac 2 part1.mp4

# 2. Normalize your real live clip to 1280x720 30fps stereo 44.1kHz
& $FFMPEG -y -i live-take.mp4 -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=30" -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -ar 44100 -ac 2 part2.mp4

# 3. Trim the outro (3:12 - end)
& $FFMPEG -y -ss 192 -i docs/demo/one-breath-back-demo.mp4 -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -ar 44100 -ac 2 part3.mp4

# 4. Concatenate cleanly
@"
file 'part1.mp4'
file 'part2.mp4'
file 'part3.mp4'
"@ | Set-Content -Encoding ascii concat.txt

& $FFMPEG -y -f concat -safe 0 -i concat.txt -c copy docs/demo/one-breath-back-final.mp4
```

If your `live-take.mp4` has **no audio track**, add `-f lavfi -i anullsrc=r=44100:cl=stereo` and `-shortest` to step 2 so concatenation stays in sync.

Delete `part1.mp4`, `part2.mp4`, `part3.mp4`, and `concat.txt` after verifying `docs/demo/one-breath-back-final.mp4` plays cleanly from start to finish (including logged out on YouTube as unlisted).
