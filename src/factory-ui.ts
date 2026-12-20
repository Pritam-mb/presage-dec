import { FactorySim, LOOP_SECONDS } from "./factory-sim.ts";
import { Factory3D, drawFactoryMinimap, type FactoryTheme } from "./factory3d.ts";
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
  let bigMap = false;
  let theme: FactoryTheme = "dark";
  let lastMusicDir = 0;
  let prevHint = "";
  let prevStepsKey = "";
  const keys = new Set<string>();
  let holdRewindBtn = false;

  const root = $("factory-room");
  const stage = $("factory-stage");
  const minimap = $("factory-map") as HTMLCanvasElement;
  const ribbon = $("factory-ribbon") as HTMLCanvasElement;

  function applyTheme(next: FactoryTheme) {
    theme = next;
    root.classList.toggle("bright", theme === "bright");
    view?.setTheme(theme);
    $("factory-theme").textContent = theme === "bright" ? "☾ Dark" : "☀ Bright";
  }

  function open() {
    active = true;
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
    audio.unlock();
    audio.play("courier");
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
  $("factory-exit").onclick = close;
  $("factory-camera").onclick = () => {
    keys.clear();
    camera();
  };
  $("factory-stop").onclick = () => {
    stop();
  };
  $("factory-reset").onclick = () => {
    sim.fullReset();
    audio.play("reset");
  };
  $("factory-theme").onclick = () => {
    applyTheme(theme === "dark" ? "bright" : "dark");
    audio.play("click");
  };
  $("factory-echo").onclick = () => {
    const started = sim.toggleRecording();
    audio.play(started ? "arm" : "rewind");
  };
  $("factory-use").onclick = () => {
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
    holdRewindBtn = true;
    audio.play("rewind");
  };
  window.addEventListener("pointerup", () => {
    holdRewindBtn = false;
  });

  minimap.onclick = () => {
    bigMap = !bigMap;
    minimap.classList.toggle("big", bigMap);
  };

  window.addEventListener("keydown", (e) => {
    if (!active) return;
    if (document.querySelector("dialog[open]")) return;
    const k = e.key.toLowerCase();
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
      applyTheme(theme === "dark" ? "bright" : "dark");
      audio.play("click");
    } else if (k === "m" || k === "tab") {
      e.preventDefault();
      bigMap = !bigMap;
      minimap.classList.toggle("big", bigMap);
    } else if (k === "escape") {
      close();
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.key.toLowerCase());
  });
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
    const w = ribbon.width,
      h = ribbon.height;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.2)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    if (live && !ready) {
      g.strokeStyle = "#8a9194";
      g.setLineDash([4, 4]);
      g.beginPath();
      g.moveTo(4, h / 2);
      g.lineTo(w - 4, h / 2);
      g.stroke();
      g.setLineDash([]);
      return;
    }
    if (live && points && points.length > 1) {
      const slice = points.slice(-48);
      const ys = slice.map((p) => p.y);
      const min = Math.min(...ys),
        max = Math.max(...ys);
      const span = Math.max(max - min, (threshold || 0.01) * 4, 0.001);
      g.strokeStyle =
        phase === "inhale"
          ? "#45ebff"
          : phase === "exhale"
            ? "#ffca6e"
            : "#9bb3ba";
      g.lineWidth = 2;
      g.beginPath();
      slice.forEach((p, idx) => {
        const x = (idx / Math.max(1, slice.length - 1)) * (w - 6) + 3;
        const y = h - 4 - ((p.y - min) / span) * (h - 8);
        if (idx === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      });
      g.stroke();
      return;
    }
    g.strokeStyle = dir < 0 ? "#45ebff" : dir > 0 ? "#ffca6e" : "#889ca3";
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 3; x < w - 3; x += 3) {
      const y =
        h / 2 +
        Math.sin(x * 0.16 - sim.time * 4.5 * (dir || 0)) * (dir ? 6 : 1.5);
      if (x === 3) g.moveTo(x, y);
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
    const blocked = !!document.querySelector("dialog[open]");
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

    // Sound effects from simulation events
    for (const ev of sim.events) {
      if (ev === "impact") audio.play("impact");
      else if (ev === "crushed" || ev === "explode") audio.play("impact");
      else if (ev === "breaker" || ev === "valve" || ev === "plate")
        audio.play("latch");
      else if (ev === "doorOpen") audio.play("bridge");
      else if (ev === "rescue") audio.play("finish");
      else if (ev === "foot") audio.play("foot");
    }

    const musicDir = sim.rescued || sim.crushed || sim.exploded ? 0 : timeDir;
    if (musicDir !== lastMusicDir) {
      audio.hallMusic(musicDir);
      lastMusicDir = musicDir;
    }

    const snap = sim.snapshot();
    view?.render(snap, dtMs, motion);
    drawFactoryMinimap(minimap, snap, theme);
    drawRibbon(live, ready, phase, snap.direction, signalPoints, threshold);

    // HUD updates
    const rem = Math.max(0, LOOP_SECONDS - snap.time);
    const timerEl = $("factory-timer");
    timerEl.textContent = rem.toFixed(1) + " s";
    timerEl.classList.toggle("danger", rem < 6 || snap.exploded);
    $("factory-mode").textContent = live
      ? ready
        ? phase === "inhale"
          ? "BREATH · REWINDING"
          : phase === "exhale"
            ? "BREATH · ADVANCING"
            : "BREATH · HOLD"
        : "CAM ON · SIGNAL LOST"
      : snap.recording
        ? "● RECORDING ECHO"
        : snap.direction < 0
          ? "◀ REWINDING"
          : "DECK 04 · 3D FOUNDRY";
    if (snap.hint !== prevHint) {
      prevHint = snap.hint;
      $("factory-hint").textContent = snap.hint;
    }
    const stepsKey = snap.steps.map((s) => (s.done ? "1" : "0") + s.label).join("|");
    if (stepsKey !== prevStepsKey) {
      prevStepsKey = stepsKey;
      $("factory-steps").innerHTML = snap.steps
        .map(
          (s) =>
            `<li class="${s.done ? "done" : s.bonus ? "bonus" : ""}">${s.done ? "✓" : s.bonus ? "★" : "○"} ${s.label}</li>`,
        )
        .join("");
    }
    const promptEl = $("factory-prompt");
    if (snap.nearPrompt) {
      promptEl.hidden = false;
      promptEl.textContent = snap.nearPrompt;
    } else {
      promptEl.hidden = true;
    }

    $("factory-echo").textContent = snap.recording
      ? "Commit Echo & Rewind (R)"
      : snap.echoes.length
        ? `Record Echo ${snap.echoes.length}/2 (R)`
        : "Record Echo (R)";
    $("factory-echo").classList.toggle("rec", snap.recording);
    $("factory-clear-echo").hidden = snap.echoes.length === 0;
    $("factory-stop").hidden = !live;
    $("factory-camera").hidden = live;

    // Loop progress bar + Echo timeline bars
    $("factory-rail-fill").style.width = `${(snap.time / LOOP_SECONDS) * 100}%`;
    const e0 = $("factory-echo-0");
    const e1 = $("factory-echo-1");
    [e0, e1].forEach((bar, i) => {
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
    if (snap.rescued) {
      endBanner.hidden = false;
      $("factory-banner-title").textContent = "Worker Rescued!";
      $("factory-banner-sub").textContent =
        `Completed in ${snap.time.toFixed(1)} s with ${snap.echoes.length} Echo${snap.echoes.length === 1 ? "" : "es"}.`;
    } else if (snap.crushed || snap.exploded) {
      endBanner.hidden = false;
      $("factory-banner-title").textContent = snap.crushed
        ? "Caught by the Press"
        : "Reactor Overloaded";
      $("factory-banner-sub").textContent =
        "Hold Q (or Inhale in breath mode) to rewind the loop!";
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
