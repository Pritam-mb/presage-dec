"""Render a polished ~3:22 (202s) 1280x720 30fps Paper & Ink animated demo video
for One Breath Back using real Electron screenshots/gameplay bursts, smooth motion
graphics, crossfades, and a synthesized stereo clockwork soundtrack.

IMPORTANT HONESTY RULE:
All automated gameplay shown is clearly labeled keyboard-mode preview. No fake
face footage or fake live SmartSpectra readings are fabricated; Scene 8 provides
a clean editorial slot explaining where to splice in a real uncut webcam take.
"""

from __future__ import annotations

import glob
import math
import os
import subprocess
import tempfile
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "post-shots"
OUT_DIR = ROOT / "docs" / "demo"
OUT_DIR.mkdir(parents=True, exist_ok=True)
OUT_MP4 = OUT_DIR / "one-breath-back-demo.mp4"
FRAME_DIR = Path(tempfile.gettempdir()) / "obb_video_frames"

W, H = 1280, 720
FPS = 30

# Paper & Ink editorial palette
PAPER = (244, 243, 238)
PAPER_CARD = (250, 250, 248)
NIGHT = (19, 26, 32)
INK = (27, 29, 30)
INK_SOFT = (86, 92, 96)
RULE = (202, 200, 192)
CYAN = (22, 168, 196)
AMBER = (201, 136, 33)
HEAT = (188, 72, 46)
TEAL = (28, 168, 133)


def load_font(size: int, kind: str = "serif"):
    candidates = {
        "serif": [
            r"C:\Windows\Fonts\georgia.ttf",
            r"C:\Windows\Fonts\times.ttf",
            r"C:\Windows\Fonts\palatino.ttf",
        ],
        "italic": [
            r"C:\Windows\Fonts\georgiai.ttf",
            r"C:\Windows\Fonts\timesi.ttf",
        ],
        "bold": [
            r"C:\Windows\Fonts\georgiab.ttf",
            r"C:\Windows\Fonts\arialbd.ttf",
        ],
        "mono": [
            r"C:\Windows\Fonts\consola.ttf",
            r"C:\Windows\Fonts\lucon.ttf",
            r"C:\Windows\Fonts\cour.ttf",
        ],
        "monob": [
            r"C:\Windows\Fonts\consolab.ttf",
            r"C:\Windows\Fonts\courbd.ttf",
        ],
    }[kind]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


F_KICK = load_font(15, "monob")
F_MONO = load_font(17, "mono")
F_MONO_SM = load_font(14, "mono")
F_MONO_B = load_font(16, "monob")
F_HERO = load_font(92, "serif")
F_HERO_I = load_font(92, "italic")
F_H2 = load_font(54, "serif")
F_H2_I = load_font(54, "italic")
F_H2_SM = load_font(41, "serif")
F_H3 = load_font(34, "serif")
F_BOX_T = load_font(23, "serif")
F_BODY = load_font(20, "mono")
F_BADGE = load_font(13, "monob")


def ease(u: float) -> float:
    u = max(0.0, min(1.0, u))
    return u * u * (3.0 - 2.0 * u)


def draw_ticks(d: ImageDraw.ImageDraw, color=INK, margin=22, length=20):
    for x, dx in [(margin, 1), (W - margin, -1)]:
        for y, dy in [(margin, 1), (H - margin, -1)]:
            d.line([(x, y), (x + dx * length, y)], fill=color, width=2)
            d.line([(x, y), (x, y + dy * length)], fill=color, width=2)


def draw_header_bar(d: ImageDraw.ImageDraw, kicker: str, right: str, dark=False):
    fg = (232, 238, 242) if dark else INK
    soft = (155, 170, 178) if dark else INK_SOFT
    rule = (60, 74, 84) if dark else RULE
    d.text((54, 34), kicker, font=F_KICK, fill=soft)
    tw = d.textlength(right, font=F_KICK)
    d.text((W - 54 - tw, 34), right, font=F_KICK, fill=soft)
    d.line([(54, 62), (W - 54, 62)], fill=rule, width=1)
    return fg, soft


def draw_caption_pill(img: Image.Image, kicker: str, title: str, note: str, dark=False, alpha=1.0):
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    bg = (16, 22, 28, int(226 * alpha)) if dark else (250, 250, 248, int(236 * alpha))
    border = (235, 242, 246, int(130 * alpha)) if dark else (27, 29, 30, int(190 * alpha))
    fg = (240, 244, 246, int(255 * alpha)) if dark else (27, 29, 30, int(255 * alpha))
    soft = (160, 178, 188, int(255 * alpha)) if dark else (86, 92, 96, int(255 * alpha))

    note_w = od.textlength(note, font=F_MONO_SM)
    title_w = od.textlength(title, font=F_H3)
    bx, by, bh = 44, H - 146, 106
    bw = int(min(W - 88, max(780, title_w + 48, note_w + 48)))
    od.rounded_rectangle([bx, by, bx + bw, by + bh], radius=10, fill=bg, outline=border, width=2)
    od.text((bx + 22, by + 16), kicker, font=F_BADGE, fill=CYAN if dark else HEAT)
    od.text((bx + 22, by + 38), title, font=F_H3, fill=fg)
    od.text((bx + 22, by + 76), note, font=F_MONO_SM, fill=soft)
    img.alpha_composite(ov)


def fit_cover(im: Image.Image, zoom: float = 1.0, pan_x: float = 0.0, pan_y: float = 0.0) -> Image.Image:
    im = im.convert("RGB")
    iw, ih = im.size
    scale = max(W / iw, H / ih) * zoom
    nw, nh = int(iw * scale), int(ih * scale)
    resized = im.resize((nw, nh), Image.Resampling.LANCZOS)
    cx = (nw - W) / 2 + pan_x * (nw - W) * 0.45
    cy = (nh - H) / 2 + pan_y * (nh - H) * 0.45
    x0 = int(max(0, min(nw - W, cx)))
    y0 = int(max(0, min(nh - H, cy)))
    return resized.crop((x0, y0, x0 + W, y0 + H)).convert("RGBA")


def load_img(name: str) -> Image.Image:
    p = SHOTS / name
    if p.exists():
        return Image.open(p).convert("RGB")
    # Fallback to docs/ root if any shot was skipped
    alt = ROOT / "docs" / name
    if alt.exists():
        return Image.open(alt).convert("RGB")
    blank = Image.new("RGB", (W, H), PAPER)
    return blank


def load_burst(prefix: str) -> list[Image.Image]:
    files = sorted(glob.glob(str(FRAME_DIR / f"{prefix}_*.jpg")))
    return [Image.open(f).convert("RGB") for f in files]


def synthesize_audio(wav_path: Path, total_sec: float):
    """Create a warm, gentle clockwork ambient soundtrack with subtle ticks & chimes."""
    sr = 44100
    n = int(total_sec * sr)
    t = np.arange(n, dtype=np.float32) / sr
    left = np.zeros(n, dtype=np.float32)
    right = np.zeros(n, dtype=np.float32)

    # Chord progression: Am - F - C - G (soft warm Rhodes-like pad, 8s per chord)
    chords = [
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 261.63, 329.63],
        [196.0, 246.94, 293.66],
    ]
    bar = 8.0
    for i in range(int(total_sec / bar) + 1):
        s0 = int(i * bar * sr)
        s1 = min(n, int((i + 1) * bar * sr))
        if s0 >= s1:
            break
        lt = np.arange(s1 - s0, dtype=np.float32) / sr
        env = np.minimum(1.0, lt / 0.8) * np.minimum(1.0, (lt[-1] - lt) / 1.0 + 0.01)
        chord = chords[i % len(chords)]
        sig = np.zeros_like(lt)
        for j, freq in enumerate(chord):
            sig += (0.042 / (j * 0.35 + 1.0)) * np.sin(2 * math.pi * freq * lt)
            sig += 0.012 * np.sin(2 * math.pi * freq * 2.0 * lt) * np.exp(-lt * 0.6)
        left[s0:s1] += sig * env * 0.85
        right[s0:s1] += sig * env * 0.92

    # Gentle clockwork marimba pulse every 0.5s
    notes = [440.0, 523.25, 659.25, 587.33, 440.0, 392.0, 523.25, 659.25]
    step = 0.5
    for k in range(int(total_sec / step)):
        t0 = k * step
        # Quiet pause during Scene 17 live-insert slate (176-192s)
        if 176 <= t0 <= 192:
            continue
        s0 = int(t0 * sr)
        dur = 0.28
        s1 = min(n, s0 + int(dur * sr))
        if s0 >= s1:
            break
        lt = np.arange(s1 - s0, dtype=np.float32) / sr
        f = notes[k % len(notes)]
        if 108 <= t0 <= 130:
            # Brighter hopeful lift for Farm & Garage!
            f *= 1.122
        env = np.minimum(1.0, lt * 120.0) * np.exp(-lt * 11.0)
        tone = 0.032 * np.sin(2 * math.pi * f * lt) * env
        pan = 0.3 + 0.4 * ((k % 2) == 0)
        left[s0:s1] += tone * pan
        right[s0:s1] += tone * (1.0 - pan)

    # Subtle soft mechanical tick every 1.0s
    for k in range(int(total_sec)):
        s0 = int(k * sr)
        s1 = min(n, s0 + int(0.025 * sr))
        lt = np.arange(s1 - s0, dtype=np.float32) / sr
        tick = 0.018 * np.sin(2 * math.pi * (1200 if k % 2 == 0 else 950) * lt) * np.exp(-lt * 140.0)
        left[s0:s1] += tick
        right[s0:s1] += tick

    # Fade in / out
    fade_in = np.minimum(1.0, t / 1.8)
    fade_out = np.minimum(1.0, (total_sec - t) / 2.5)
    master = fade_in * fade_out
    stereo = np.stack([left * master, right * master], axis=1)
    stereo = np.clip(stereo, -0.95, 0.95)
    pcm = (stereo * 32767.0).astype(np.int16)

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


# === SCENE RENDERERS (each returns RGBA PIL.Image of size W x H) ===

def scene_title(t: float, dur: float) -> Image.Image:
    img = Image.new("RGBA", (W, H), (*PAPER, 255))
    d = ImageDraw.Draw(img)
    p = ease(t / 1.4)
    draw_ticks(d, INK)
    d.text((88, 175), "PRESAGE SMARTSPECTRA CHALLENGE  ·  ROUND TWO", font=F_KICK, fill=INK_SOFT)
    # Animated drawing hairline rule
    rule_w = int((W - 176) * ease(t / 1.2))
    d.line([(88, 210), (88 + rule_w, 210)], fill=INK, width=1)

    y_off = int((1.0 - p) * 26)
    d.text((84, 240 + y_off), "One Breath ", font=F_HERO, fill=INK)
    w_main = d.textlength("One Breath ", font=F_HERO)
    d.text((84 + w_main, 240 + y_off), "Back", font=F_HERO_I, fill=INK)

    if t > 0.6:
        a = ease((t - 0.6) / 0.8)
        d.text(
            (88, 365 + int((1 - a) * 14)),
            "A 3D time-travel puzzle game where your breathing steers the clock",
            font=F_BODY,
            fill=INK_SOFT,
        )
        d.text(
            (88, 398 + int((1 - a) * 14)),
            "and your Temporal Echo helps you rescue everyone before overload.",
            font=F_BODY,
            fill=INK_SOFT,
        )

    # Animated subtle breathing wave motif along bottom
    pts = []
    for x in range(88, W - 88, 6):
        u = (x - 88) / (W - 176)
        amp = 26 * math.sin(u * math.pi) * ease(t / 1.5)
        y = 540 + math.sin(u * 10.0 - t * 2.2) * amp
        pts.append((x, y))
    if len(pts) > 1:
        d.line(pts, fill=CYAN, width=3)
    d.text((88, 608), "INHALE  <<  REWIND       ·       PAUSE  ||  HOLD       ·       EXHALE  >>  ADVANCE", font=F_MONO_SM, fill=INK_SOFT)
    return img


def scene_signal_diagram(t: float, dur: float) -> Image.Image:
    """Animated SDK signal architecture diagram (explicitly labeled conceptual!)."""
    img = Image.new("RGBA", (W, H), (*PAPER, 255))
    d = ImageDraw.Draw(img)
    draw_ticks(d, INK)
    draw_header_bar(
        d,
        "HOW IT RESPONDS TO HUMAN SIGNALS",
        "ARCHITECTURE DIAGRAM  ·  CONCEPTUAL",
    )

    d.text((54, 86), "From Chest Trace to ", font=F_H2, fill=INK)
    d.text((54 + d.textlength("From Chest Trace to ", font=F_H2), 86), "Reversible Time", font=F_H2_I, fill=INK)

    # 4 crisp editorial pipeline boxes lighting up sequentially
    boxes = [
        ("01 / CAPTURE", "SmartSpectra 3.5.0", "breathing.upperTrace\nOpt-in · no video saved"),
        ("02 / READINESS", "Warm-up & Quality", "~30 s warm-up\nFreshness & valid code"),
        ("03 / CALIBRATE", "2-Point Polarity", "1 inhale + 1 exhale\nAdaptive deadband"),
        ("04 / CONTROL", "3D World Clock", "Inhale  <<  Rewind\nExhale  >>  Advance"),
    ]
    bw, bh, gap = 258, 152, 34
    start_x = (W - (4 * bw + 3 * gap)) // 2
    by = 198
    active_idx = int((t / dur) * 5) % 4
    signal_lost_demo = 17.5 <= t <= 22.5

    for i, (k, title, body) in enumerate(boxes):
        x = start_x + i * (bw + gap)
        is_act = (i == active_idx) and not signal_lost_demo
        fill = (232, 248, 251) if is_act else PAPER_CARD
        border = CYAN if is_act else (HEAT if signal_lost_demo and i == 1 else INK)
        d.rounded_rectangle([x, by, x + bw, by + bh], radius=8, fill=fill, outline=border, width=2 if is_act else 1)
        d.text((x + 16, by + 16), k, font=F_BADGE, fill=CYAN if is_act else INK_SOFT)
        d.text((x + 16, by + 44), title, font=F_BOX_T, fill=INK)
        for li, line in enumerate(body.split("\n")):
            d.text((x + 16, by + 88 + li * 22), line, font=F_MONO_SM, fill=INK_SOFT)
        if i < 3:
            ax0, ax1 = x + bw + 4, x + bw + gap - 4
            ay = by + bh // 2
            d.line([(ax0, ay), (ax1, ay)], fill=INK, width=2)
            d.polygon([(ax1, ay), (ax1 - 9, ay - 6), (ax1 - 9, ay + 6)], fill=INK)

    # Live animated waveform panel at bottom
    px, py, pw, ph = 84, 410, W - 168, 210
    d.rounded_rectangle([px, py, px + pw, py + ph], radius=10, fill=(22, 28, 34), outline=INK, width=2)
    d.text((px + 22, py + 16), "ILLUSTRATIVE WAVEFORM MODEL  (NOT A LIVE RECORDING)", font=F_BADGE, fill=(165, 185, 194))

    mid = py + ph // 2 + 12
    d.line([(px + 22, mid), (px + pw - 22, mid)], fill=(70, 84, 92), width=1)
    pts = []
    slope = math.cos(t * 1.4)
    for ix in range(0, pw - 44, 5):
        u = ix / (pw - 44)
        tt = t - (1.0 - u) * 7.0
        if signal_lost_demo and u > 0.45:
            val = 0.0
        else:
            val = math.sin(tt * 1.4)
        pts.append((px + 22 + ix, mid - val * 58))
    wave_color = (130, 140, 146) if signal_lost_demo else (CYAN if slope > 0.15 else (AMBER if slope < -0.15 else (200, 210, 216)))
    if len(pts) > 1:
        d.line(pts, fill=wave_color, width=4)

    state_txt = (
        "SIGNAL LOST  ·  TIME FROZEN (GRAYSCALE SAFE-HOLD)"
        if signal_lost_demo
        else ("INHALE  <<  REWINDING CLOCK" if slope > 0.15 else ("EXHALE  >>  ADVANCING CLOCK" if slope < -0.15 else "PAUSE BETWEEN BREATHS  ||  HOLD"))
    )
    badge_bg = HEAT if signal_lost_demo else (CYAN if slope > 0.15 else (AMBER if slope < -0.15 else INK_SOFT))
    tw = d.textlength(state_txt, font=F_MONO_B)
    d.rounded_rectangle([px + pw - tw - 44, py + 12, px + pw - 16, py + 40], radius=6, fill=badge_bg)
    d.text((px + pw - tw - 30, py + 18), state_txt, font=F_MONO_B, fill=(255, 255, 255))

    d.text((54, 650), "enableTelemetry: false   ·   enableAccumulatedOutput: false   ·   No video written to disk", font=F_MONO_SM, fill=INK_SOFT)
    return img


def scene_photo_pan(
    im: Image.Image,
    t: float,
    dur: float,
    kicker: str,
    title: str,
    note: str,
    z0=1.0,
    z1=1.08,
    px0=-0.3,
    px1=0.3,
    py0=0.0,
    py1=0.0,
    dark=False,
) -> Image.Image:
    u = ease(t / dur)
    frame = fit_cover(im, z0 + (z1 - z0) * u, px0 + (px1 - px0) * u, py0 + (py1 - py0) * u)
    alpha = min(1.0, t / 0.5, (dur - t) / 0.5 + 0.01)
    draw_caption_pill(frame, kicker, title, note, dark=dark, alpha=max(0.0, alpha))
    return frame


def scene_burst(
    frames: list[Image.Image],
    t: float,
    dur: float,
    kicker: str,
    title: str,
    note: str,
    dark=False,
    pingpong=False,
) -> Image.Image:
    if not frames:
        return Image.new("RGBA", (W, H), (*PAPER, 255))
    u = t / dur
    if pingpong:
        u = 1.0 - abs(2.0 * u - 1.0)
    idx = min(len(frames) - 1, max(0, int(u * (len(frames) - 1))))
    frame = fit_cover(frames[idx], 1.02 + 0.04 * ease(t / dur))
    alpha = min(1.0, t / 0.45, (dur - t) / 0.45 + 0.01)
    draw_caption_pill(frame, kicker, title, note, dark=dark, alpha=max(0.0, alpha))
    return frame


def scene_live_insert(t: float, dur: float) -> Image.Image:
    img = Image.new("RGBA", (W, H), (*PAPER, 255))
    d = ImageDraw.Draw(img)
    draw_ticks(d, HEAT)
    draw_header_bar(
        d,
        "HONESTY & SUBMISSION SLOT",
        "SPLICE REAL WEBCAM TAKE HERE",
    )
    # Dashed placeholder frame
    fx, fy, fw, fh = 84, 118, W - 168, 430
    d.rounded_rectangle([fx, fy, fx + fw, fy + fh], radius=12, fill=PAPER_CARD, outline=HEAT, width=3)
    d.text((fx + 52, fy + 52), "INSERT 60–90 s UNCUT LIVE BREATH CLIP", font=F_H2_SM, fill=INK)
    d.text((fx + 52, fy + 124), "This automated preview ran in keyboard mode. No face or live sensor reading is fabricated.", font=F_BODY, fill=HEAT)

    items = [
        "1.  Show player face + upper chest in frame alongside the running game.",
        "2.  Show camera consent, ~30 s warm-up, and 2-point calibration (inhale + exhale).",
        "3.  Inhale rewinds the clock & reverses gears/crew; Exhale advances forward.",
        "4.  Cover the camera briefly to show SIGNAL LOST · TIME FROZEN grayscale safety hold.",
    ]
    for i, line in enumerate(items):
        if t > 0.3 + i * 0.45:
            d.text((fx + 56, fy + 195 + i * 48), line, font=F_BODY, fill=INK_SOFT)

    d.text((84, 594), "See docs/demo/live-insert-guide.md for the 1-command ffmpeg splice script.", font=F_MONO, fill=INK)
    d.text((84, 628), "Never submit a keyboard-only video claimed as live SmartSpectra verification.", font=F_MONO_SM, fill=INK_SOFT)
    return img


def scene_outro(t: float, dur: float) -> Image.Image:
    img = Image.new("RGBA", (W, H), (*NIGHT, 255))
    d = ImageDraw.Draw(img)
    draw_ticks(d, (200, 218, 224))
    p = ease(t / 1.2)
    d.text((88, 170), "PRESAGE SMARTSPECTRA SDK CHALLENGE  ·  ROUND TWO", font=F_KICK, fill=CYAN)
    d.line([(88, 206), (W - 88, 206)], fill=(65, 84, 96), width=1)
    y_off = int((1 - p) * 20)
    d.text((84, 240 + y_off), "One Breath ", font=F_HERO, fill=(244, 246, 246))
    d.text((84 + d.textlength("One Breath ", font=F_HERO), 240 + y_off), "Back", font=F_HERO_I, fill=CYAN)
    d.text((88, 376), "github.com/Pritam-mb/presage-dec", font=F_H3, fill=(235, 224, 198))
    d.text((88, 444), "3D Clockwork Foundry  ·  Auto Garage  ·  Windmill Farm  ·  2v2 Custom Builder", font=F_BODY, fill=(170, 190, 200))
    d.text((88, 480), "Electron  ·  TypeScript  ·  Three.js  ·  @smartspectra/node-sdk 3.5.0", font=F_BODY, fill=(130, 152, 164))
    d.text((88, 560), "Playable with Keyboard or Live SmartSpectra Camera  ·  38 Automated Tests", font=F_MONO_SM, fill=(170, 190, 200))
    return img


def main():
    print("Loading screenshots and real Electron gameplay bursts...")
    im_land = load_img("01-landing.png")
    im_cam = load_img("02-camera-setup.png")
    im_intro = load_img("03-foundry-intro.png")
    im_follow = load_img("04-foundry-follow.png")
    im_night = load_img("05-foundry-night-echo.png")
    im_bp = load_img("06-foundry-blueprint.png")
    im_orbit = load_img("07-foundry-orbit.png")
    im_garage = load_img("08-garage.png")
    im_farm = load_img("09-farm.png")
    im_builder = load_img("10-builder-2v2.png")
    im_custom = load_img("11-custom-play.png")
    im_frac = load_img("fracture.jpg")
    im_lift = load_img("lift.jpg")
    im_final2 = load_img("final2.jpg")

    b_walk = load_burst("foundry_walk")
    b_night = load_burst("night_echo")
    b_orbit = load_burst("orbit")
    b_farm = load_burst("farm_spin")

    print(f"Bursts loaded: walk={len(b_walk)}, night={len(b_night)}, orbit={len(b_orbit)}, farm={len(b_farm)}")

    # Timeline totaling 202 seconds (3:22) — crisp pacing, smooth 0.65s crossfades!
    scenes = [
        ("title", 9.0, lambda t, d: scene_title(t, d)),
        ("landing", 9.0, lambda t, d: scene_photo_pan(im_land, t, d, "THE PREMISE  ·  PAPER & INK", "A bridge fell. A courier waits.", "Original monochrome foundry opening — playable in keyboard or live breath mode.", 1.0, 1.08, -0.35, 0.35)),
        ("cam_setup", 10.0, lambda t, d: scene_photo_pan(im_cam, t, d, "CONSENT-FIRST SETUP", "Opt-in camera & 2-point calibration.", "No video written to disk. Telemetry disabled. Safe keyboard fallback always available.", 1.0, 1.06, 0.0, 0.0)),
        ("diagram", 25.0, lambda t, d: scene_signal_diagram(t, d)),
        ("intro3d", 8.0, lambda t, d: scene_photo_pan(im_intro, t, d, "PLATE 04  ·  THE FOUNDRY", "One Breath Back in 3D.", "Choose solo rescue worlds or 2v2 Custom Builder pass-and-play.", 1.0, 1.07, -0.2, 0.2)),
        ("walk", 13.0, lambda t, d: scene_burst(b_walk, t, d, "WORLD I  ·  CLOCKWORK FOUNDRY (KEYBOARD PREVIEW)", "Roam the 40×24 m voxel factory.", "Boiler, conveyor belts, twin presses, forklift, yellow ladders & 6 crew workers.", pingpong=True)),
        ("night_echo", 14.0, lambda t, d: scene_burst(b_night, t, d, "NIGHT SHIFT  ·  TEMPORAL ECHO", "Record your past self. Cooperate.", "Press R to leave a cyan Echo holding Valve A — steam vents and energy pulses flow live.", dark=True, pingpong=True)),
        ("orbit", 12.0, lambda t, d: scene_burst(b_orbit, t, d, "360° ORBIT CAMERA  ·  DRAG OR J / L", "Look behind every machine.", "Camera-relative WASD lets you spy the trapped friend and hidden keycards from any angle.", pingpong=True)),
        ("blueprint", 8.0, lambda t, d: scene_photo_pan(im_bp, t, d, "BLUEPRINT OVERVIEW  ·  V KEY", "See every causal line at once.", "Switch freely between Follow, Shoulder, and Blueprint cameras.", 1.0, 1.07, -0.25, 0.25)),
        ("garage", 14.0, lambda t, d: scene_photo_pan(im_garage, t, d, "WORLD II  ·  AUTO GARAGE (2ND FLOOR)", "Three cyan fuses around the lift.", "Raised red sedan, service van, roll-up doors & friend waving on the balcony.", 1.0, 1.09, -0.35, 0.35, dark=True)),
        ("farm", 13.0, lambda t, d: scene_burst(b_farm, t, d, "WORLD III  ·  WINDMILL FARM (BARN LOFT)", "Spinning windmill & twin switch lock.", "Hold Switch A and Switch B together — windmill reverses smoothly during rewind.", pingpong=False)),
        ("builder", 10.0, lambda t, d: scene_photo_pan(im_builder, t, d, "2v2 · CUSTOM BUILDER (PASS & PLAY)", "Team A builds the trap.", "Pick any world, task & timer — paint custom walls, crates & the hidden Keycard.", 1.0, 1.06, -0.2, 0.15)),
        ("custom", 9.0, lambda t, d: scene_photo_pan(im_custom, t, d, "2v2 · TEAM B RESCUE", "Hunt, breathe, and solve together.", "Every custom wall, crate & clue spawns live inside the 3D world.", 1.0, 1.08, -0.25, 0.25)),
        ("adv1", 7.0, lambda t, d: scene_photo_pan(im_frac, t, d, "INCLUDED  ·  3-CHAPTER ADVENTURE", "Chapter I — The Fracture", "3D inspection, timestamped clues & causal repair before 0.58 s.", 1.0, 1.07, -0.2, 0.2, dark=True)),
        ("adv2", 7.0, lambda t, d: scene_photo_pan(im_lift, t, d, "INCLUDED  ·  3-CHAPTER ADVENTURE", "Chapter II — The Echo Lift", "Independent lift & press clocks interlocked with your recorded Echo.", 1.0, 1.07, 0.2, -0.2, dark=True)),
        ("finale", 8.0, lambda t, d: scene_photo_pan(im_final2, t, d, "FINALE  ·  THREE HISTORIES", "Compare all timelines side by side.", "Original disaster · Bridge repaired · Both rescued on one clock.", 1.0, 1.05, 0.0, 0.0, dark=True)),
        ("live_slot", 16.0, lambda t, d: scene_live_insert(t, d)),
        ("outro", 10.0, lambda t, d: scene_outro(t, d)),
    ]

    total_sec = sum(dur for _, dur, _ in scenes)
    print(f"Rendering {len(scenes)} scenes ({total_sec:.1f}s @ {FPS}fps)...")

    wav_path = Path(tempfile.gettempdir()) / "obb_soundtrack.wav"
    synthesize_audio(wav_path, total_sec)
    print("Audio soundtrack synthesized.")

    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [
        ffmpeg, "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
        "-i", "-",
        "-i", str(wav_path),
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k",
        "-shortest",
        str(OUT_MP4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    fade_s = 0.65
    prev_tail: list[Image.Image] = []
    for si, (name, dur, fn) in enumerate(scenes):
        n_frames = int(round(dur * FPS))
        fade_n = int(round(fade_s * FPS))
        print(f"  [{si+1}/{len(scenes)}] {name} ({dur:.1f}s, {n_frames} frames)")
        new_tail = []
        for fi in range(n_frames):
            t = fi / FPS
            cur = fn(t, dur)
            if si > 0 and fi < fade_n and prev_tail:
                u = ease(fi / max(1, fade_n - 1))
                bg = prev_tail[min(fi, len(prev_tail) - 1)]
                out = Image.blend(bg, cur, u)
            else:
                out = cur
            rgb = out.convert("RGB")
            proc.stdin.write(rgb.tobytes())
            if fi >= n_frames - fade_n:
                new_tail.append(cur)
        prev_tail = new_tail

    proc.stdin.close()
    stderr = proc.stderr.read().decode("utf-8", errors="replace")
    ret = proc.wait()
    if ret != 0:
        print("FFMPEG ERROR:\n", stderr[-2000:])
        raise SystemExit(ret)
    mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"DONE! Video written to {OUT_MP4} ({mb:.2f} MB, {total_sec:.1f}s)")


if __name__ == "__main__":
    main()
