import { installPressProof } from "./press-proof.ts";
import { installFactoryFloor } from "./factory-ui.ts";
import { readModel, type Model } from "./ml/breath-inference.ts";
import { installAdventure } from "./adventure-ui.ts";
import { installCrusher } from "./crusher.ts";
import { installFerry } from "./ferry.ts";
import { installAftershift } from "./aftershift.ts";
import { Sound } from "./audio.ts";
import { ValidationCode } from "@smartspectra/node-sdk/renderer";
import { BreathTrial } from "./trial.ts";
import { Camera } from "./camera.ts";
import { Room, pose } from "./game.ts";
import { scene, draw } from "./world.ts";

const $ = (id: string) => document.getElementById(id)!;
const dialog = (id: string) => $(id) as HTMLDialogElement;

const room = new Room(),
  cam = new Camera(),
  video = document.querySelector("video")!;

$("scene").innerHTML = scene;
let motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const audio = new Sound();

window.addEventListener("keydown", () => audio.unlock(), true);
window.addEventListener(
  "click",
  (event) => {
    audio.unlock();
    const button = (event.target as Element).closest("button");
    if (
      button &&
      !["sound", "reset", "action", "skip", "pinHit", "courier"].includes(
        button.id,
      )
    )
      audio.play("click");
  },
  true,
);

$("sound").onclick = () => {
  audio.toggle();
  $("sound").textContent = audio.enabled ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", String(audio.enabled));
};

const scrub = $("scrub") as HTMLInputElement;
let comparing = false,
  repaired = true,
  bubbleUntil = 0;

const inspect = (on: boolean) => {
  comparing = on;
  repaired = true;
  scrub.value = "2350";
  document.body.classList.toggle("comparing", on);
  scrub.hidden = !on;
  if (on) scrub.focus();
};

$("compare").onclick = () => inspect(true);
$("branch").onclick = () => {
  repaired = !repaired;
  audio.play(repaired ? "bridge" : "impact");
};

let lastTick = 0;
scrub.oninput = () => {
  if (performance.now() - lastTick > 110) {
    audio.play("foot");
    lastTick = performance.now();
  }
};

$("pinHit").onclick = () => {
  if (room.decision && !room.locked) $("action").click();
};
$("courier").onclick = () => {
  bubbleUntil = performance.now() + 2400;
  audio.play("courier");
  $("robot").classList.remove("greet");
  requestAnimationFrame(() => $("robot").classList.add("greet"));
};

function effects() {
  document.body.classList.toggle("reduced", !motion);
  $("motion").textContent = motion ? "Motion on" : "Motion off";
}
effects();
$("motion").onclick = () => {
  motion = !motion;
  effects();
};

$("help").onclick = () => {
  room.switch(room.mode);
  dialog("guide").showModal();
};
$("reset").onclick = () => {
  inspect(false);
  room.reset();
  audio.play("reset");
};

$("action").onclick = () => {
  if (comparing) {
    inspect(false);
    audio.play("click");
    return;
  }
  const note = room.won
    ? "reset"
    : room.speed
      ? room.paused
        ? "forward"
        : "pause"
      : room.decision && !room.locked
        ? "latch"
        : room.mode === "live"
          ? room.armed
            ? "pause"
            : "arm"
          : room.time
            ? "rewind"
            : "forward";
  room.action(Date.now());
  if (room.armed) cam.signal.beginMove(room.since);
  audio.play(note);
};

$("skip").onclick = () => {
  if (room.mode === "keyboard" && room.decision && !room.locked) {
    room.move("exhale", "keyboard", Date.now());
    audio.play("forward");
  }
};

window.onkeydown = (e) => {
  if (document.querySelector("dialog[open]")) {
    if (
      setup.open &&
      e.code === "Space" &&
      cam.active &&
      !(e.target instanceof Element && e.target.closest("#trial-panel"))
    ) {
      e.preventDefault();
      if (!e.repeat) {
        const now = Date.now();
        if (!$("mark").hidden) {
          ($("mark") as HTMLButtonElement).disabled = !cam.signal.fresh(now);
          $("mark").click();
        } else if (!$("enter").hidden) {
          ($("enter") as HTMLButtonElement).disabled = !cam.signal.ready(now);
          $("enter").click();
        }
      }
    }
    return;
  }
  if (!$("landing").hidden || proof.active || adventure.active || crusher.active || ferry.active || shiftGame.active) return;
  if (e.code === "Escape" && comparing) inspect(false);
  if (e.code === "Space" && e.target === scrub) {
    e.preventDefault();
    return;
  }
  if (
    e.code === "Space" &&
    (!(e.target instanceof HTMLButtonElement) ||
      e.target === $("action") ||
      !e.target.matches(":focus-visible"))
  ) {
    e.preventDefault();
    if (!e.repeat) $("action").click();
  }
  if (e.repeat) return;
  if (e.key.toLowerCase() === "r") $("reset").click();
  if (e.key === "ArrowRight" && room.decision) $("skip").click();
};

const setup = dialog("setup");
const keyInput = $("presage-key") as HTMLInputElement;
let hasConfiguredKey = false;
let comparisonModel: Model | undefined;
const modelFile = $("trial-model") as HTMLInputElement;
modelFile.onchange = async () => {
  const file = modelFile.files?.[0];
  comparisonModel = undefined;
  $("model-load-status").textContent = "";
  if (!file) return;
  try {
    const model = readModel(await file.text());
    if (modelFile.files?.[0] !== file) return;
    comparisonModel = model;
    $("model-load-status").textContent = "Model ready for the next trial";
  } catch {
    $("model-load-status").textContent =
      "Choose a model exported by the training script";
  }
};
let trial: BreathTrial | undefined;
let trialStats = cam.stats;

function clearTrial() {
  cam.observe = undefined;

  trial = undefined;
  $("trial-count").textContent = "";
}

$("trial-start").onclick = () => {
  if (!cam.active || trial) return;
  trial = new BreathTrial(Date.now(), comparisonModel);
  trialStats = cam.stats;
  ($("shuttle-mode") as HTMLSelectElement).value = trial.mode;

  cam.observe = (point) => trial?.sample(point);
};

for (const [id, phase] of [
  ["trial-in", "inhale"],
  ["trial-out", "exhale"],
] as const) {
  $(id).onclick = () => trial?.mark(phase, Date.now());
}

$("shuttle-mode").onchange = () => {
  const mode = ($("shuttle-mode") as HTMLSelectElement).value;
  if (mode === "rewind" || mode === "advance" || mode === "hold")
    trial?.setMode(mode);
};

$("trial-clear").onclick = clearTrial;
$("trial-save").onclick = () => {
  if (!trial) return;
  const blob = new Blob(
    [
      JSON.stringify(
        {
          ...trial.report(),
          cameraSession: { ...trialStats },
          platform: navigator.platform,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "timefold-trial-" + trial.startMs + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

async function refreshCameraList() {
  const select = $("camera-source") as HTMLSelectElement;
  const current = select.value;
  if (typeof window.cameraKey === "function") {
    try {
      const k = await window.cameraKey();
      hasConfiguredKey = typeof k === "string" && k.length > 0;
    } catch {
      hasConfiguredKey = false;
    }
  }
  $("key-entry").hidden = cam.active || hasConfiguredKey;
  if (!navigator.mediaDevices?.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cams = devices.filter((d) => d.kind === "videoinput");
    select.innerHTML =
      '<option value="builtin">Built-in / USB Webcam</option><option value="iriun">Iriun Webcam (phone)</option><option value="default">System default</option>';
    for (const d of cams) {
      if (!d.deviceId || /iriun/i.test(d.label)) continue;
      const opt = document.createElement("option");
      opt.value = d.deviceId;
      opt.textContent = d.label || "Camera " + (select.options.length - 2);
      select.append(opt);
    }
    if (Array.from(select.options).some((o) => o.value === current))
      select.value = current;
  } catch {
    /* ignore enumeration errors */
  }
}

function keyboard() {
  clearTrial();
  if (canvas.parentElement !== $("meter")) $("meter").prepend(canvas);
  keyInput.value = "";
  room.switch("keyboard");
  cam.stop();
  video.srcObject = null;
  setup.close();
  requestAnimationFrame(() => $("action").focus());
}

$("camera").onclick = () => {
  room.switch("live");
  setup.showModal();
  void refreshCameraList();
};
$("cancel").onclick = $("stop").onclick = keyboard;
setup.oncancel = keyboard;

$("start").onclick = () => {
  const sessionKey = keyInput.value.trim();
  keyInput.value = "";
  cam.start(
    video,
    (p, t) => {
      if(proof.active)return;
      if (shiftGame.active) { shiftGame.edge(p,cam.signal.ready(Date.now())); return; }
      if (crusher.active || ferry.active || factory.active) return;
      if (adventure.active) {
        adventure.edge(p, t);
        return;
      }
      if (
        !adventure.active &&
        !document.querySelector("dialog[open]") &&
        document.hasFocus()
      ) {
        const previous = room.speed;
        room.move(p, "live", t);
        if (!previous && room.speed)
          audio.play(room.speed < 0 ? "rewind" : "forward");
      }
    },
    sessionKey,
    ($("camera-source") as HTMLSelectElement).value,
  );
};

$("enter").onclick = () => {
  const now = Date.now();
  if (!cam.signal.ready(now)) return;
  setup.close();
  if (
    !adventure.active &&
    !proof.active &&
    !crusher.active &&
    !ferry.active &&
    !shiftGame.active &&
    !room.speed &&
    !room.won &&
    (!room.decision || room.locked)
  ) {
    room.action(now);
    cam.signal.beginMove(now);
  }
  requestAnimationFrame(() => $("action").focus());
};

$("retry").onclick = () => cam.signal.recalibrate();
$("adjust").onclick = () => {
  room.switch("live");
  cam.signal.recalibrate();
  setup.showModal();
  void refreshCameraList();
};
$("mark").onclick = () => cam.signal.mark(Date.now());
window.addEventListener("beforeunload", () => cam.stop());
window.onblur = () => room.switch(room.mode);

const canvas = $("meter").querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
let lastStats = 0;
let measuredStream: MediaStream | undefined;
let previousFrames = 0,
  frameWindowStart = 0,
  renderFrames = 0;

function diagnostic(now: number) {
  if (trial && !cam.active) trial.finished = true;
  if (trial) trial.checkTime(now);
  ($("trial-start") as HTMLButtonElement).disabled = !cam.active;
  $("trial-start").hidden = !!trial;
  $("trial-mappings").hidden = !trial;
  $("trial-in").hidden = $("trial-out").hidden = !trial || trial.finished;
  $("trial-save").hidden = $("trial-clear").hidden = !trial;
  if (trial) {
    ($("trial-shuttle") as HTMLMeterElement).value = trial.shuttleTime;
    ($("trial-scrub") as HTMLMeterElement).value = trial.scrubTime;
    const label =
      trial.samples.length +
      " samples / " +
      trial.marks.length +
      " marks / " +
      trial.cycleCount +
      " cycles / " +
      (trial.mode === "hold"
        ? "holding"
        : trial.awaitingExhale
          ? "inhale detected"
          : "waiting for inhale") +
      (trial.finished ? " / finished" : "");
    if ($("trial-count").textContent !== label)
      $("trial-count").textContent = label;
  }

  const s = cam.signal,
    ready = s.ready(now),
    pts = s.points;
  const fresh = s.fresh(now);
  const label = ready ? s.phase : cam.active ? "waiting" : "off";
  $("meter").hidden = room.mode !== "live";
  const meter = setup.open ? $("setup") : proof.active ? $("proof-readout") : shiftGame.active ? $("shift-readout") : ferry.active ? $("ferry-readout") : crusher.active ? $("crusher-readout") : $("meter");
  if (canvas.parentElement !== meter)
    meter.insertBefore(canvas, meter.firstChild);
  $("meter").querySelector("span")!.textContent =
    (cam.stream ? "CAM ON · " : "CAM OFF · ") +
    (ready ? label : cam.status) +
    (ready && s.edge
      ? " · " + Math.round(now - s.edge) + " ms since edge"
      : "");
  video.hidden = $("framing").hidden = !cam.stream;
  const stats = cam.stats;
  if (cam.stream && cam.stream !== measuredStream) {
    measuredStream = cam.stream;
    previousFrames = video.getVideoPlaybackQuality?.().totalVideoFrames ?? 0;
    frameWindowStart = now;
    renderFrames = 0;
  }
  if (!cam.stream) measuredStream = undefined;
  if (cam.stream) {
    renderFrames++;
    const interval = now - frameWindowStart;
    if (interval >= 1000) {
      const quality = video.getVideoPlaybackQuality?.();
      if (quality) {
        stats.previewFps =
          (Math.max(0, quality.totalVideoFrames - previousFrames) * 1000) /
          interval;
        stats.previewDropped = quality.droppedVideoFrames;
        previousFrames = quality.totalVideoFrames;
      }
      stats.renderFps = (renderFrames * 1000) / interval;
      frameWindowStart = now;
      renderFrames = 0;
    }
  }
  const guide =
    stats.quality === ValidationCode.kFaceTooLow
      ? "↑"
      : stats.quality === ValidationCode.kFaceTooHigh
        ? "↓"
        : stats.quality === ValidationCode.kChestNotVisible
          ? "↔"
          : stats.quality === ValidationCode.kOk
            ? "✓"
            : "";
  if ($("direction").textContent !== guide) $("direction").textContent = guide;
  const elapsed = s.warmMs / 1000;
  $("stats").hidden = $("steps").hidden = $("progress").hidden = !cam.stream;
  ($("progress") as HTMLProgressElement).value = elapsed;
  const step = ready ? 3 : fresh ? 2 : s.validAt ? 1 : 0;
  Array.from($("steps").children).forEach((el, i) =>
    el.classList.toggle("current", i <= step),
  );
  if (cam.stream && setup.open && now - lastStats >= 250) {
    lastStats = now;
    $("stats").textContent = [
      stats.running ? "Running" : "Starting",
      "V" + stats.quality,
      stats.validation + " checks",
      stats.previewFps === null
        ? "Measuring preview FPS"
        : stats.previewFps.toFixed(1) +
          " preview FPS / " +
          stats.previewDropped +
          " dropped",
      stats.renderFps === null
        ? "Measuring game FPS"
        : stats.renderFps.toFixed(1) + " game FPS",
      stats.packets + " packets",
      stats.stable + "/" + stats.samples + " stable",
      stats.latest
        ? Math.round(now - stats.latest) + " ms age"
        : "Awaiting trace",
    ].join(" · ");
  }
  const cancel = cam.active ? "Stop camera" : "Play with keyboard";
  if ($("cancel").textContent !== cancel) $("cancel").textContent = cancel;
  $("start").hidden = cam.active;
  $("source-entry").hidden = cam.active;
  $("key-entry").hidden = cam.active || hasConfiguredKey;
  $("mark").hidden = !cam.stream || elapsed < 30 || !!s.threshold;
  ($("mark") as HTMLButtonElement).disabled = !fresh;
  const mark = s.marks.length ? "Mark exhale · 2/2" : "Mark inhale · 1/2";
  if ($("mark").textContent !== mark) $("mark").textContent = mark;
  $("retry").hidden = !s.marks.length;
  $("enter").hidden = !s.threshold;
  ($("enter") as HTMLButtonElement).disabled = !ready;
  const enter = proof.active ? "Return to the prototype" : shiftGame.active ? "Return to Aftershift" : ferry.active ? "Return to the ferry" : crusher.active ? "Return to the press hall" : adventure.active
    ? "Return to adventure"
    : room.speed || room.won || (room.decision && !room.locked)
      ? "Return to room"
      : room.decision
        ? "Enter & arm replay"
        : "Enter & arm rewind";
  if ($("enter").textContent !== enter) $("enter").textContent = enter;
  const msg = ready
    ? "Calibrated · " + label + " · Press Space to enter"
    : fresh && !s.threshold
      ? s.feedback ||
        "Press Space midway through your " +
          (s.marks.length ? "exhale." : "inhale.")
      : s.threshold
        ? "Calibration saved · " + cam.status
        : elapsed < 30 && cam.stream
          ? cam.status + " · " + Math.floor(elapsed) + " / 30 s"
          : cam.status;
  if ($("status").textContent !== msg) $("status").textContent = msg;
  ctx.clearRect(0, 0, 160, 40);
  if (fresh) {
    const ys = pts.map((p) => p.y),
      lo = Math.min(...ys),
      range = Math.max(...ys) - lo || 1;
    ctx.beginPath();
    for (const p of pts)
      ctx.lineTo(160 - (s.last - p.t) / 38, 36 - (32 * (p.y - lo)) / range);
    ctx.stroke();
  }
  return ready;
}

const factory = installFactoryFloor(
  () => $("camera").click(),
  keyboard,
  audio,
);
const adventure = installAdventure(
  () => {
    room.switch("live");
    setup.showModal();
    void refreshCameraList();
  },
  keyboard,
  audio,
  () => cam.signal.beginMove(Date.now()),
);

const crusher = installCrusher(() => $("camera").click(), keyboard, adventure.enterLift, audio, cam.signal);
const ferry = installFerry(() => $("camera").click(), keyboard, () => audio.play("finish"));
const shiftGame = installAftershift(() => $("camera").click(), keyboard, () => audio.play("latch"));

const proof=installPressProof(()=>$("camera").click(),keyboard,()=>audio.play("latch"));
cam.onChest=proof.chest;
cam.onSignalLoss = () => {
  if(proof.active)proof.interrupt();
  shiftGame.lost();
  trial?.interrupt();
  adventure.lost();
};
let last = performance.now(),
  state = "";

function frame(ms: number) {
  document.body.classList.toggle("setup-open", setup.open);
  document.body.classList.toggle(
    "live-camera",
    room.mode === "live" && cam.active,
  );
  const live = room.mode === "live",
    ready = live ? diagnostic(Date.now()) : true;
  if (!live) $("meter").hidden = true;
  if (live && !cam.active && !document.querySelector("dialog[open]"))
    setup.showModal();
  if (setup.open) {
    last = ms;
    requestAnimationFrame(frame);
    return;
  }
  if(proof.active){proof.frame(Math.min(80,Math.max(0,ms-last)),live);last=ms;requestAnimationFrame(frame);return;}
  if (shiftGame.active) {
    shiftGame.frame(Math.max(0,Math.min(ms-last,80)),live,ready);
    last=ms; requestAnimationFrame(frame); return;
  }
  if (crusher.active || ferry.active) {
    const currentRoom = ferry.active ? ferry : crusher;
    currentRoom.frame(Math.max(0, Math.min(ms - last, 80)), live, ready, cam.signal.phase);
    last = ms;
    requestAnimationFrame(frame);
    return;
  }
  if (factory.active) {
    factory.frame(
      Math.max(0, Math.min(ms - last, 80)),
      live,
      ready,
      cam.signal.phase,
      motion,
      cam.signal.points,
      cam.signal.threshold,
    );
    last = ms;
    requestAnimationFrame(frame);
    return;
  }
  if (adventure.active) {
    adventure.frame(
      Math.max(0, Math.min(ms - last, 80)),
      live,
      ready,
      cam.signal.phase,
      motion,
      cam.signal.points,
      cam.signal.threshold,
    );
    last = ms;
    requestAnimationFrame(frame);
    return;
  }

  const moving = room.speed,
    before = room.time;
  room.tick(Math.min(ms - last, 80), ready, ms - last);
  last = ms;
  if (moving && !room.speed)
    audio.play(room.won ? "finish" : moving < 0 ? "courier" : "pause");
  if (before < 0.44 && room.time >= 0.44)
    audio.play(room.locked ? "bridge" : "impact");
  if (before >= 0.44 && room.time < 0.44) audio.play("bridge");
  if (before < 0.16 && room.time >= 0.16 && !room.locked) audio.play("latch");
  if (
    room.locked &&
    room.time > 0.42 &&
    room.time < 0.96 &&
    Math.floor(before * 23) !== Math.floor(room.time * 23)
  )
    audio.play("foot");

  const { time: t, locked, decision, speed, won, paused, armed } = room;
  const key = [
    live,
    ready,
    locked,
    decision,
    speed,
    won,
    paused,
    armed,
    live && !room.acceptsPhase(cam.signal.phase),
    room.started,
    comparing,
    repaired,
    motion,
  ].join();

  if (state !== key) {
    state = key;
    $("pinHit").hidden = !decision || locked;
    $("compare").hidden = !won || live || comparing;
    $("next-story").hidden = !won || comparing;
    $("branch").hidden = !comparing;
    $("branch").textContent = repaired ? "Show collapse" : "Show rescue";
    document.body.classList.toggle("won", won && !comparing);
    $("cue").classList.remove("reveal");
    void $("cue").offsetWidth;
    $("cue").classList.add("reveal");
    $("scene").classList.toggle(
      "reverse",
      motion && speed < 0 && !paused && ready,
    );
    $("stamp").textContent = won
      ? "✓  DELIVERED"
      : !speed ||
          paused ||
          !ready ||
          (live && !room.acceptsPhase(cam.signal.phase))
        ? "Ⅱ  PAUSED"
        : speed < 0
          ? "◀◀  REWINDING"
          : "▶  REPLAYING";
    $("mode").textContent = live
      ? "SMARTSPECTRA · " + (ready ? "LIVE" : "PAUSED")
      : "KEYBOARD · CAMERA OFF";
    $("story").innerHTML = won
      ? "The courier crossed safely.<br>Enter the investigation to find the first failure and free the gantry worker."
      : decision
        ? locked
          ? "The pin now holds the weight.<br>Watch the shadow of the old timeline."
          : "The loose pin released the weight.<br>Lock it before time moves again."
        : room.started && !speed && !locked && t === 1
          ? "The loose pin let the weight fall again.<br>Rewind to the latch, secure it, then replay the crossing."
          : room.started
            ? "Get the courier across. Rewind to see what drops onto the bridge."
            : "The bridge collapsed. Examine the wreckage, find what failed first, and change the accident before it traps a second worker.";
    const needsSignal = !won && !(decision && !locked);
    $("cue").textContent =
      !ready && needsSignal
        ? "Reframe or use keyboard."
        : won
          ? "Delivery complete."
          : live &&
              speed &&
              ready &&
              !paused &&
              !room.acceptsPhase(cam.signal.phase)
            ? "Time waits for your next breath."
            : paused
              ? "Press Space to resume."
              : speed < 0
                ? "Follow the falling weight."
                : speed
                  ? "Watch the crossing."
                  : decision && !locked
                    ? "Secure the loose pin."
                    : armed
                      ? t
                        ? "Inhale to rewind."
                        : "Exhale to replay."
                      : decision
                        ? live
                          ? "Press Space to arm replay."
                          : "Replay the crossing."
                        : live
                          ? "Press Space to arm rewind."
                          : room.started
                            ? "Try a different past."
                            : "Rewind the collapse.";
    $("camera").hidden = live || won || (decision && !locked);
    $("skip").hidden = live || !decision || locked;
    const action = won
      ? "Restart"
      : paused
        ? "Resume"
        : speed
          ? "Pause"
          : decision && !locked
            ? "Lock latch"
            : armed
              ? "Disarm"
              : (live ? "Arm " : "") + (t ? "Rewind" : "Replay");
    $("action").innerHTML = action + "<kbd>SPACE</kbd>";
    ($("action") as HTMLButtonElement).disabled = !ready && needsSignal;
    if (comparing) {
      $("stamp").textContent = repaired ? "02  /  RESCUE" : "01  /  COLLAPSE";
      $("cue").textContent = "Drag to explore both paths.";
      $("mode").textContent = "REPLAY STUDY · CAMERA OFF";
      $("story").innerHTML = repaired
        ? "The pin catches the load.<br>The courier crosses safely."
        : "The weight slips past the pin.<br>The bridge gives way.";
      $("action").innerHTML = "Done <kbd>ESC</kbd>";
    }
  }

  const pos = comparing ? scrub.valueAsNumber / 4800 : t;
  const secured = comparing ? repaired : locked;
  const robot = $("courier");
  robot.style.left = pose(pos, secured).x / 14 + "%";
  const message = secured
    ? pos === 1
      ? "Package delivered!"
      : "The pin is holding."
    : pos === 0
      ? "That pin looks loose."
      : "Can you turn back time?";
  if ($("bubble").textContent !== message) $("bubble").textContent = message;
  robot.classList.toggle("greeting", ms < bubbleUntil);
  $("clock").textContent = (pos * 4.8).toFixed(2).padStart(5, "0") + " s";
  $("fill").style.width = $("needle").style.left = pos * 100 + "%";
  draw(pos, secured, motion, ms);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
