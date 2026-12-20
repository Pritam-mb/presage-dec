import {
  FACTORY_BOUNDS,
  FactorySim,
  KEY_SPOTS,
  TASK_SPOTS,
  getMapWalls,
  type MapId,
  type ScenarioId,
  type TaskId,
  type Vec2,
} from "./factory-sim.ts";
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
  let scenario: ScenarioId = "boiler";
  let uiTab: "boiler" | "vault" | "yard" | "sabotage" = "boiler";
  let sabMap: MapId = "foundry";
  let sabTask: TaskId = "rescue";
  let sabBrush: "key" | "wall" | "crate" | "erase" = "key";
  let sabKeyPos: Vec2 = { x: KEY_SPOTS.shelves.x, z: KEY_SPOTS.shelves.z };
  let sabWalls: Vec2[] = [];
  let sabCrates: Vec2[] = [];
  let score = { saboteurs: 0, rescuers: 0 };
  let scoredRound = false;
  let dragging = false;
  let lastDragX = 0;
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

  const sabCanvas = $("sab-canvas") as HTMLCanvasElement;
  function drawBuilder() {
    const ctx = sabCanvas.getContext("2d");
    if (!ctx) return;
    const w = sabCanvas.width,
      h = sabCanvas.height;
    ctx.fillStyle =
      sabMap === "yard"
        ? "#6ea852"
        : sabMap === "vault"
          ? "#3f474f"
          : theme === "bright"
            ? "#f5f4ee"
            : "#151c22";
    ctx.fillRect(0, 0, w, h);
    const toX = (x: number) => ((x + FACTORY_BOUNDS.x + 1.2) / ((FACTORY_BOUNDS.x + 1.2) * 2)) * (w - 20) + 10;
    const toZ = (z: number) => ((z + FACTORY_BOUNDS.z + 1.0) / ((FACTORY_BOUNDS.z + 1.0) * 2)) * (h - 20) + 10;

    // Subtle grid
    ctx.strokeStyle = theme === "bright" ? "rgba(25,30,34,0.1)" : "rgba(220,235,245,0.1)";
    ctx.lineWidth = 1;
    for (let gx = -18; gx <= 18; gx += 3) {
      ctx.beginPath();
      ctx.moveTo(toX(gx), 8);
      ctx.lineTo(toX(gx), h - 8);
      ctx.stroke();
    }
    for (let gz = -9; gz <= 9; gz += 3) {
      ctx.beginPath();
      ctx.moveTo(8, toZ(gz));
      ctx.lineTo(w - 8, toZ(gz));
      ctx.stroke();
    }
    // Map base walls
    for (const wall of getMapWalls(sabMap)) {
      ctx.fillStyle = wall.label === "boiler" ? "#c45a28" : wall.glass ? "rgba(60,180,215,0.5)" : "#45525d";
      const x0 = toX(wall.x0),
        z0 = toZ(wall.z0);
      ctx.fillRect(x0, z0, Math.max(3, toX(wall.x1) - x0), Math.max(3, toZ(wall.z1) - z0));
    }
    // Task preview icons
    if (sabTask === "shutdown") {
      const fs = sabMap === "vault" ? TASK_SPOTS.vaultFuses : sabMap === "yard" ? TASK_SPOTS.yardFuses : TASK_SPOTS.foundryFuses;
      ctx.fillStyle = "#16b8d8";
      for (const f of fs) ctx.fillRect(toX(f.x) - 5, toZ(f.z) - 5, 10, 10);
    } else if (sabTask === "echo") {
      ctx.fillStyle = "#16b8d8";
      ctx.fillRect(toX(TASK_SPOTS.switchA.x) - 6, toZ(TASK_SPOTS.switchA.z) - 6, 12, 12);
      ctx.fillStyle = "#f2b729";
      ctx.fillRect(toX(TASK_SPOTS.switchB.x) - 6, toZ(TASK_SPOTS.switchB.z) - 6, 12, 12);
    }
    // Custom Saboteur walls (vermilion!)
    ctx.fillStyle = "#c24c2f";
    for (const p of sabWalls) ctx.fillRect(toX(p.x) - 8, toZ(p.z) - 8, 16, 16);
    // Custom Saboteur crates (amber!)
    ctx.fillStyle = "#e09c24";
    for (const p of sabCrates) ctx.fillRect(toX(p.x) - 5, toZ(p.z) - 5, 10, 10);
    // Hidden Keycard pin!
    ctx.fillStyle = "#ffd04d";
    ctx.strokeStyle = "#1b1d1e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(toX(sabKeyPos.x), toZ(sabKeyPos.z), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme === "bright" ? "#1b1d1e" : "#eef4f6";
    ctx.font = "bold 9px monospace";
    ctx.fillText("KEY", toX(sabKeyPos.x) - 9, toZ(sabKeyPos.z) - 10);
    ctx.fillText("SPAWN", toX(sabMap === "vault" ? -0.2 : -15.2) - 15, toZ(sabMap === "vault" ? 7.6 : 3.4) + 15);
  }

  function pointerToWorld(e: PointerEvent): Vec2 {
    const rect = sabCanvas.getBoundingClientRect();
    const u = (e.clientX - rect.left - 10 * (rect.width / sabCanvas.width)) / (rect.width - 20 * (rect.width / sabCanvas.width));
    const v = (e.clientY - rect.top - 10 * (rect.height / sabCanvas.height)) / (rect.height - 20 * (rect.height / sabCanvas.height));
    const x = Math.max(-17.2, Math.min(17.2, u * (FACTORY_BOUNDS.x + 1.2) * 2 - (FACTORY_BOUNDS.x + 1.2)));
    const z = Math.max(-9.2, Math.min(9.2, v * (FACTORY_BOUNDS.z + 1.0) * 2 - (FACTORY_BOUNDS.z + 1.0)));
    return { x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2 };
  }

  const scenarioCopy: Record<"boiler" | "vault" | "yard" | "sabotage", string> = {
    boiler:
      "Clockwork Foundry · Rescue the trapped worker using the Breaker, Plate B, and an Echo at Valve A.",
    vault:
      "Auto Garage · Your friend is trapped on the 2nd-floor balcony! Pull all 3 cyan Power Fuses around the car lift.",
    yard:
      "Windmill Farm · Your friend is stuck in the red barn hayloft! Hold Switch A & Switch B together with an Echo or Crate.",
    sabotage:
      "2v2 Custom · Saboteurs pick Foundry, Garage, or Windmill Farm, choose a task & timer, and paint walls, crates & Keycard on the blueprint.",
  };

  function selectScenario(next: typeof uiTab) {
    uiTab = next;
    scenario = next === "sabotage" ? "sabotage" : next === "boiler" ? "boiler" : "scramble";
    $("factory-intro-copy").textContent = scenarioCopy[next];
    $("sabotage-setup").hidden = next !== "sabotage";
    $("factory-begin").textContent =
      next === "sabotage" ? "Lock room & pass to Rescuers" : "Begin shift";
    document.querySelectorAll<HTMLButtonElement>("[data-scenario]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.scenario === next));
    });
    if (next === "sabotage") drawBuilder();
  }

  function applyScenarioConfig() {
    scoredRound = false;
    if (uiTab === "boiler") {
      sim.configure({
        scenario: "boiler",
        mapId: "foundry",
        taskId: "rescue",
        customKeyPos: null,
        customWalls: [],
        customCrates: [],
        durationSec: 45,
        crateLayout: "standard",
        clue: "",
      });
    } else if (uiTab === "vault") {
      sim.configure({
        scenario: "boiler",
        mapId: "vault",
        taskId: "shutdown",
        customKeyPos: null,
        customWalls: [],
        customCrates: [],
        durationSec: 60,
        crateLayout: "wide",
        clue: "",
      });
    } else if (uiTab === "yard") {
      sim.configure({
        scenario: "boiler",
        mapId: "yard",
        taskId: "echo",
        customKeyPos: null,
        customWalls: [],
        customCrates: [],
        durationSec: 60,
        crateLayout: "standard",
        clue: "",
      });
    } else {
      sim.configure({
        scenario: "sabotage",
        mapId: sabMap,
        taskId: sabTask,
        customKeyPos: { ...sabKeyPos },
        customWalls: sabWalls,
        customCrates: sabCrates,
        crateLayout: "standard",
        durationSec: Number(($("sab-time") as HTMLSelectElement).value) || 60,
        clue: ($("sab-clue") as HTMLInputElement).value,
      });
    }
    $("sab-score").textContent = `Saboteurs ${score.saboteurs} · Rescuers ${score.rescuers}`;
  }

  function dismissIntro() {
    if (!showIntro) return;
    applyScenarioConfig();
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
    camMode = "follow";
    view.setCameraMode(camMode);
    view.resetCameraYaw();
    $("factory-cam-btn").textContent = "Cam · Follow";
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
  document.querySelectorAll<HTMLButtonElement>("[data-scenario]").forEach((b) => {
    b.onclick = () => selectScenario(b.dataset.scenario as typeof uiTab);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-brush]").forEach((b) => {
    b.onclick = () => {
      sabBrush = b.dataset.brush as typeof sabBrush;
      document.querySelectorAll<HTMLButtonElement>("[data-brush]").forEach((x) => {
        x.setAttribute("aria-pressed", String(x === b));
      });
    };
  });
  ($("sab-map") as HTMLSelectElement).onchange = (e) => {
    sabMap = (e.target as HTMLSelectElement).value as MapId;
    drawBuilder();
  };
  ($("sab-task") as HTMLSelectElement).onchange = (e) => {
    sabTask = (e.target as HTMLSelectElement).value as TaskId;
    drawBuilder();
  };
  $("sab-clear").onclick = () => {
    sabWalls = [];
    sabCrates = [];
    drawBuilder();
  };
  $("sab-random").onclick = () => {
    const maps: MapId[] = ["foundry", "vault", "yard"];
    const tasks: TaskId[] = ["rescue", "shutdown", "echo"];
    sabMap = maps[Math.floor(Math.random() * maps.length)];
    sabTask = tasks[Math.floor(Math.random() * tasks.length)];
    ($("sab-map") as HTMLSelectElement).value = sabMap;
    ($("sab-task") as HTMLSelectElement).value = sabTask;
    const spots = Object.values(KEY_SPOTS);
    const kp = spots[Math.floor(Math.random() * spots.length)];
    sabKeyPos = { x: kp.x, z: kp.z };
    sabWalls = [
      { x: Math.round((Math.random() * 14 - 7) * 2) / 2, z: 3.5 },
      { x: Math.round((Math.random() * 14 - 7) * 2) / 2, z: -6.5 },
    ];
    sabCrates = [{ x: Math.round((Math.random() * 12 - 6) * 2) / 2, z: 5.5 }];
    drawBuilder();
  };
  sabCanvas.addEventListener("pointerdown", (e) => {
    const pt = pointerToWorld(e);
    if (sabBrush === "key") {
      sabKeyPos = pt;
    } else if (sabBrush === "wall") {
      if (sabWalls.length < 12) sabWalls.push(pt);
    } else if (sabBrush === "crate") {
      if (sabCrates.length < 8) sabCrates.push(pt);
    } else {
      sabWalls = sabWalls.filter((w) => Math.hypot(w.x - pt.x, w.z - pt.z) > 1.5);
      sabCrates = sabCrates.filter((c) => Math.hypot(c.x - pt.x, c.z - pt.z) > 1.5);
    }
    drawBuilder();
  });
  stage.addEventListener("pointerdown", (e) => {
    if (showIntro) return;
    dragging = true;
    lastDragX = e.clientX;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging || !active || !view) return;
    const dx = e.clientX - lastDragX;
    lastDragX = e.clientX;
    view.rotateCamera(-dx * 0.008);
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
  });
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
      if (["input", "select", "textarea"].includes((e.target as HTMLElement)?.tagName.toLowerCase())) {
        return;
      }
      if (k === "enter" || k === " ") {
        e.preventDefault();
        dismissIntro();
      }
      return;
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
    } else if (k === "0") {
      view?.resetCameraYaw();
      audio.play("click");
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
    // Hold J / L (or [ / ]) to orbit camera 360° smoothly!
    if (!blocked && view) {
      if (keys.has("j") || keys.has("[")) view.rotateCamera(dtMs * 0.0024);
      if (keys.has("l") || keys.has("]")) view.rotateCamera(-dtMs * 0.0024);
    }
    const rawRight = blocked
      ? 0
      : Number(keys.has("d") || keys.has("arrowright")) -
        Number(keys.has("a") || keys.has("arrowleft"));
    const rawFwd = blocked
      ? 0
      : Number(keys.has("w") || keys.has("arrowup")) -
        Number(keys.has("s") || keys.has("arrowdown"));
    const yaw = camMode === "blueprint" || !view ? 0 : view.getCameraYaw();
    const inputX = rawRight * Math.cos(yaw) - rawFwd * Math.sin(yaw);
    const inputZ = -rawRight * Math.sin(yaw) - rawFwd * Math.cos(yaw);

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
    if (showMap) drawFactoryMinimap(minimap, snap, theme, false);
    drawRibbon(live, ready, phase, snap.direction, signalPoints, threshold);

    const rem = Math.max(0, snap.durationSec - snap.time);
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
      const worldName =
        snap.mapId === "vault"
          ? "AUTO GARAGE"
          : snap.mapId === "yard"
            ? "WINDMILL FARM"
            : "PLATE 04";
      $("factory-mode").innerHTML = `${worldName} &nbsp; / &nbsp; ${snap.zone}`;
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
    $("tick-end").innerHTML = `${snap.durationSec}.0 s &nbsp; / &nbsp; OVERLOAD`;
    $("tick-breaker").classList.toggle("on", snap.breakerOn);
    $("tick-door").classList.toggle("on", snap.plateActive);
    $("tick-valve").classList.toggle("on", snap.valveOpen);

    const pct = `${(snap.time / snap.durationSec) * 100}%`;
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
      bar.style.left = `${(s / snap.durationSec) * 100}%`;
      bar.style.width = `${Math.max(2, ((end - s) / snap.durationSec) * 100)}%`;
    });

    const signalLost = live && !ready;
    root.classList.toggle("signal-lost", signalLost);
    $("factory-signal-lost").hidden = !signalLost;

    const endBanner = $("factory-banner");
    const stamp = $("factory-stamp");
    if (snap.rescued) {
      if (scenario === "sabotage" && !scoredRound) {
        scoredRound = true;
        score.rescuers++;
        $("sab-score").textContent = `Saboteurs ${score.saboteurs} · Rescuers ${score.rescuers}`;
      }
      endBanner.hidden = false;
      stamp.hidden = true;
      $("factory-banner-kicker").textContent = "SHIFT COMPLETE · RESCUE RECORD";
      $("factory-banner-title").textContent =
        snap.taskId === "shutdown"
          ? "Reactor shut down."
          : snap.taskId === "echo"
            ? "Containment unlocked."
            : "Worker released.";
      $("factory-banner-sub").textContent =
        `${snap.time.toFixed(1)} s elapsed  ·  ${snap.echoes.length} Echo${snap.echoes.length === 1 ? "" : "es"}  ·  ${snap.cooled ? "Boiler cooled" : "Standard pressure"}`;
    } else if (snap.crushed || snap.exploded) {
      if (scenario === "sabotage" && !scoredRound && snap.exploded) {
        scoredRound = true;
        score.saboteurs++;
        $("sab-score").textContent = `Saboteurs ${score.saboteurs} · Rescuers ${score.rescuers}`;
      }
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
