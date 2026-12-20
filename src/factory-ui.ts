import { FactorySim, LOOP_SECONDS } from "./factory-sim.ts";
import {
  Factory3D,
  drawFactoryMinimap,
  type FactoryCamMode,
  type FactoryTheme,
} from "./factory3d.ts";
import type { Phase } from "./signal.ts";
import type { Sound } from "./audio.ts";

const $ = (id: string) => document.getElementById(id)!;

export function installFactoryFloor(
  camera: () => void,
  stop: () => void,
  audio: Sound,
) {
  let sim = new FactorySim();
  let view: Factory3D | undefined;
  let active = false;
  let showIntro = true;
  let showMap = false;
  let showHelp = false;
  let theme: FactoryTheme = "bright"; // Cream paper & ink is the default brand look!
  let camMode: FactoryCamMode = "follow";
  const camModes: FactoryCamMode[] = ["follow", "shoulder", "blueprint"];
  let prevZone = "";
  let lastMusicDir = 0;
  let prevHint = "";
  const keys = new Set<string>();
  let holdRewindBtn = false;

  const root = $("factory-room");
  const stage = $("factory-stage");
  const minimap = $("factory-map") as HTMLCanvasElement;
  const mapWrap = $("factory-map-wrap");
  const helpBox = $("factory-help");
  const introEl = $("factory-intro");
  const ribbon = $("factory-ribbon") as HTMLCanvasElement;

  function applyTheme(next: FactoryTheme) {
    theme = next;
    root.classList.toggle("bright", theme === "bright");
    view?.setTheme(theme);
    $("factory-theme").textContent = theme === "bright" ? "Night shift" : "Paper";
  }

  function dismissIntro() {
    if (!showIntro) return;
    showIntro = false;
    introEl.hidden = true;
    audio.unlock();
    audio.play("courier");
  }

  function cycleCam() {
    const idx = (camModes.indexOf(camMode) + 1) % camModes.length;
    camMode = camModes[idx];
    view?.setCameraMode(camMode);
    $("factory-cam-btn").textContent =
      "Cam · " + camMode[0].toUpperCase() + camMode.slice(1);
    audio.play("click");
  }

  function toggleMap() {
    showMap = !showMap;
    mapWrap.hidden = !showMap;
    $("factory-map-btn").setAttribute("aria-pressed", String(showMap));
  }

  function toggleHelp() {
    showHelp = !showHelp;
    helpBox.hidden = !showHelp;
    $("factory-help-btn").setAttribute("aria-pressed", String(showHelp));
  }

  function open() {
    active = true;
    showIntro = true;
    showMap = false;
    showHelp = false;
    introEl.hidden = false;
    mapWrap.hidden = true;
    helpBox.hidden = true;
    sim.fullReset();
    keys.clear();
    holdRewindBtn = false;
    $("landing").hidden = true;
    root.hidden = false;
    if (!view) {
      try {
        view = new Factory3D(stage);
      } catch {
        root.hidden = true;
        $("landing").hidden = false;
        active = false;
        return;
      }
    }
    applyTheme(theme);
    view.setCameraMode(camMode);
    $("factory-cam-btn").textContent =
      "Cam · " + camMode[0].toUpperCase() + camMode.slice(1);
    audio.unlock();
  }

  function close() {
    active = false;
    keys.clear();
    holdRewindBtn = false;
    if (lastMusicDir !== 0) {
      audio.hallMusic(0);
      lastMusicDir = 0;
    }
    stop();
    root.hidden = true;
    $("landing").hidden = false;
    $("factory-start").focus();
  }

  $("factory-start").onclick = open;
  $("factory-begin").onclick = dismissIntro;
  $("factory-exit").onclick = close;
  $("factory-cam-btn").onclick = cycleCam;
  $("factory-map-btn").onclick = toggleMap;
  minimap.onclick = toggleMap;
  $("factory-help-btn").onclick = toggleHelp;
  $("factory-camera").onclick = () => {
    keys.clear();
    dismissIntro();
    camera();
  };
  $("factory-stop").onclick = () => stop();
  $("factory-reset").onclick = () => {
    dismissIntro();
    sim.fullReset();
    audio.play("reset");
  };
  $("factory-theme").onclick = () => {
    applyTheme(theme === "bright" ? "dark" : "bright");
    audio.play("click");
  };
  $("factory-echo").onclick = () => {
    dismissIntro();
    const started = sim.toggleRecording();
    audio.play(started ? "arm" : "rewind");
  };
  $("factory-use").onclick = () => {
    dismissIntro();
    if (sim.interact()) audio.play("latch");
  };
  $("factory-clear-echo").onclick = () => {
    sim.clearEchoes();
    audio.play("pause");
  };
  $("factory-replay").onclick = () => {
    sim.fullReset();
    audio.play("reset");
  };

  const rewindBtn = $("factory-rewind");
  rewindBtn.onpointerdown = () => {
    dismissIntro();
    holdRewindBtn = true;
    audio.play("rewind");
  };
  window.addEventListener("pointerup", () => {
    holdRewindBtn = false;
  });

  window.addEventListener("keydown", (e) => {
    if (!active) return;
    if (document.querySelector("dialog[open]")) return;
    const k = e.key.toLowerCase();
    if (showIntro && !["escape"].includes(k)) {
      dismissIntro();
      if ([" ", "enter"].includes(k)) {
        e.preventDefault();
        return;
      }
    }
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      e.preventDefault();
    }
    keys.add(k);
    if (e.repeat) return;
    if (k === "e") {
      if (sim.interact()) audio.play("latch");
    } else if (k === "r") {
      const started = sim.toggleRecording();
      audio.play(started ? "arm" : "rewind");
    } else if (k === "f") {
      sim.fullReset();
      audio.play("reset");
    } else if (k === "t") {
      applyTheme(theme === "bright" ? "dark" : "bright");
      audio.play("click");
    } else if (k === "v") {
      cycleCam();
    } else if (k === "m" || k === "tab") {
      e.preventDefault();
      toggleMap();
    } else if (k === "?") {
      toggleHelp();
    } else if (k === "escape") {
      if (showHelp) toggleHelp();
      else if (showMap) toggleMap();
      else close();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => {
    keys.clear();
    holdRewindBtn = false;
  });

  function drawRibbon(
    live: boolean,
    ready: boolean,
    phase: Phase,
    dir: number,
    points?: { t: number; y: number }[],
    threshold?: number,
  ) {
    const g = ribbon.getContext("2d");
    if (!g) return;
    const ink = theme === "bright" ? "#1d2022" : "#dce6ea";
    const w = ribbon.width,
      h = ribbon.height;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = theme === "bright" ? "#1d202226" : "#ffffff26";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    if (live && !ready) {
      g.strokeStyle = "#888f92";
      g.setLineDash([3, 3]);
      g.beginPath();
      g.moveTo(2, h / 2);
      g.lineTo(w - 2, h / 2);
      g.stroke();
      g.setLineDash([]);
      return;
    }
    if (live && points && points.length > 1) {
      const slice = points.slice(-44);
      const ys = slice.map((p) => p.y);
      const min = Math.min(...ys),
        max = Math.max(...ys);
      const span = Math.max(max - min, (threshold || 0.01) * 4, 0.001);
      g.strokeStyle =
        phase === "inhale" ? "#16a8c4" : phase === "exhale" ? "#c24c2f" : ink;
      g.lineWidth = 1.6;
      g.beginPath();
      slice.forEach((p, idx) => {
        const x = (idx / Math.max(1, slice.length - 1)) * (w - 4) + 2;
        const y = h - 3 - ((p.y - min) / span) * (h - 6);
        if (idx === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.stroke();
      return;
    }
    g.strokeStyle = dir < 0 ? "#16a8c4" : dir > 0 ? ink : "#8a9194";
    g.lineWidth = 1.4;
    g.beginPath();
    for (let x = 2; x < w - 2; x += 2) {
      const y =
        h / 2 + Math.sin(x * 0.17 - sim.time * 4.2 * (dir || 0)) * (dir ? 4.5 : 1);
      if (x === 2) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  function frame(
    dtMs: number,
    live: boolean,
    ready: boolean,
    phase: Phase,
    motion: boolean,
    signalPoints?: { t: number; y: number }[],
    threshold?: number,
  ) {
    if (!active) return;
    const blocked = showIntro || !!document.querySelector("dialog[open]");
    const inputX = blocked
      ? 0
      : Number(keys.has("d") || keys.has("arrowright")) -
        Number(keys.has("a") || keys.has("arrowleft"));
    const inputZ = blocked
      ? 0
      : Number(keys.has("s") || keys.has("arrowdown")) -
        Number(keys.has("w") || keys.has("arrowup"));

    const manualRewind = holdRewindBtn || keys.has("q");
    let timeDir = 1;
    if (blocked) {
      timeDir = 0;
    } else if (manualRewind) {
      timeDir = -1;
    } else if (live) {
      if (!ready) timeDir = 0;
      else if (phase === "inhale") timeDir = -1;
      else if (phase === "exhale") timeDir = 1;
      else timeDir = 0;
    }

    sim.step(dtMs / 1000, inputX, inputZ, timeDir);

    for (const ev of sim.events) {
      if (ev === "impact" || ev === "crushed" || ev === "explode")
        audio.play("impact");
      else if (ev === "breaker" || ev === "valve" || ev === "plate")
        audio.play("latch");
      else if (ev === "doorOpen") audio.play("bridge");
      else if (ev === "rescue") audio.play("finish");
      else if (ev === "foot") audio.play("foot");
    }

    const musicDir =
      showIntro || sim.rescued || sim.crushed || sim.exploded ? 0 : timeDir;
    if (musicDir !== lastMusicDir) {
      audio.hallMusic(musicDir);
      lastMusicDir = musicDir;
    }

    const snap = sim.snapshot();
    view?.render(snap, dtMs, motion);
    if (showMap) drawFactoryMinimap(minimap, snap, theme);
    drawRibbon(live, ready, phase, snap.direction, signalPoints, threshold);

    const rem = Math.max(0, LOOP_SECONDS - snap.time);
    const timerEl = $("factory-timer");
    timerEl.textContent = rem.toFixed(1) + " s";
    timerEl.classList.toggle("danger", rem < 7 || snap.exploded);

    $("factory-status-line").textContent = snap.recording
      ? `● REC  ${snap.time.toFixed(1)} s`
      : live
        ? !ready
          ? "CAMERA ON  ·  HOLD STEADY"
          : phase === "inhale"
            ? "BREATH  ·  REWINDING"
            : phase === "exhale"
              ? "BREATH  ·  ADVANCING"
              : "BREATH  ·  HOLD"
        : snap.direction < 0
          ? "◀  REWINDING"
          : "KEYBOARD  ·  CAMERA OFF";

    if (snap.zone !== prevZone) {
      prevZone = snap.zone;
      $("factory-mode").innerHTML = `PLATE 04 &nbsp; / &nbsp; ${snap.zone}`;
    }
    if (snap.hint !== prevHint) {
      prevHint = snap.hint;
      $("factory-hint").textContent = snap.hint;
    }

    const promptEl = $("factory-prompt");
    const useBtn = $("factory-use");
    if (snap.nearPrompt && !showIntro) {
      promptEl.hidden = false;
      promptEl.textContent = snap.nearPrompt;
      useBtn.hidden = false;
    } else {
      promptEl.hidden = true;
      useBtn.hidden = true;
    }

    const echoBtn = $("factory-echo");
    echoBtn.innerHTML = snap.recording
      ? `Commit Echo <kbd>R</kbd>`
      : snap.echoes.length
        ? `Echo ${snap.echoes.length}/2 <kbd>R</kbd>`
        : `Record Echo <kbd>R</kbd>`;
    echoBtn.classList.toggle("rec", snap.recording);
    $("factory-clear-echo").hidden = snap.echoes.length === 0;
    $("factory-stop").hidden = !live;
    $("factory-camera").hidden = live;

    // Event tick status highlights on thin editorial rail
    $("tick-breaker").classList.toggle("on", snap.breakerOn);
    $("tick-door").classList.toggle("on", snap.plateActive);
    $("tick-valve").classList.toggle("on", snap.valveOpen);

    const pct = `${(snap.time / LOOP_SECONDS) * 100}%`;
    $("factory-rail-fill").style.width = pct;
    $("factory-rail-needle").style.left = pct;

    [$("factory-echo-0"), $("factory-echo-1")].forEach((bar, i) => {
      const tr = snap.echoes[i];
      if (!tr || !tr.frames.length) {
        bar.hidden = true;
        return;
      }
      const s = tr.frames[0].t;
      const end = tr.frames[tr.frames.length - 1].t;
      bar.hidden = false;
      bar.className = "factory-echo-bar " + tr.color;
      bar.style.left = `${(s / LOOP_SECONDS) * 100}%`;
      bar.style.width = `${Math.max(2, ((end - s) / LOOP_SECONDS) * 100)}%`;
    });

    const signalLost = live && !ready;
    root.classList.toggle("signal-lost", signalLost);
    $("factory-signal-lost").hidden = !signalLost;

    const endBanner = $("factory-banner");
    const stamp = $("factory-stamp");
    if (snap.rescued) {
      endBanner.hidden = false;
      stamp.hidden = true;
      $("factory-banner-kicker").textContent = "SHIFT COMPLETE · RESCUE RECORD";
      $("factory-banner-title").textContent = "Worker released.";
      $("factory-banner-sub").textContent =
        `${snap.time.toFixed(1)} s elapsed  ·  ${snap.echoes.length} Echo${snap.echoes.length === 1 ? "" : "es"}  ·  ${snap.cooled ? "Boiler cooled" : "Standard pressure"}`;
    } else if (snap.crushed || snap.exploded) {
      endBanner.hidden = false;
      stamp.hidden = false;
      stamp.textContent = snap.crushed ? "PRESSED" : "OVERLOAD";
      $("factory-banner-kicker").textContent = "TIMELINE INTERRUPTED";
      $("factory-banner-title").textContent = snap.crushed
        ? "Caught beneath the ram."
        : "The boiler gave way.";
      $("factory-banner-sub").textContent =
        "Hold Q — or inhale in breath mode — to rewind the shift.";
    } else {
      endBanner.hidden = true;
    }
  }

  window.addEventListener("beforeunload", () => view?.dispose());

  if (location.hash === "#factory") open();

  return {
    get active() {
      return active;
    },
    frame,
    open,
  };
}
