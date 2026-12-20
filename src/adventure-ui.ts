import { Adventure, echoAt, failures, machines, stations } from "./adventure.ts";
import type { Difficulty } from "./adventure.ts";
import { inspectModel } from "./inspection.ts";
import { Inspector3D } from "./three/inspector3d.ts";
import { FoundryWorld3D, renderThreeHistories3D } from "./three/world3d.ts";

import type { Phase } from "./signal.ts";
import type { Sound } from "./audio.ts";

const $ = (id: string) => document.getElementById(id)!;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const titles = [
  "",
  "The Fracture",
  "The Echo",
  "The Paradox",
  "Three Histories",
];
const seconds = (t: number) => (4.8 * t).toFixed(2) + " s";
export function installAdventure(
  camera: () => void,
  stop: () => void,
  audio: Sound,
  arm: () => void,
) {
  let game = new Adventure(),
    active = false,
    lens = false,
    walking = 0,
    target: number | undefined,
    part = 0,
    angle = 0,
    tilt = 0.22,
    zoom = 1.4,
    opened = false;
  let autoInspect = false;
  let previousLift = 0,
    previousPress = 1,
    previousStep = 0;
  let world: FoundryWorld3D | undefined,
    facing = 1,
    elapsed = 0,
    low = false,
    liveMode = false,
    armedAt = 0;
  const navigate = (i: number) => {
    if (game.local || game.act === 4 || !game.available.includes(i)) return;
    autoInspect = true;
    target = stations[i];
    message("Approaching " + machines[i] + ".");
  };
  function choose(d: number) {
    if (game.act === 4) return;
    game.select(d);
    armedAt = Date.now();
    audio.play(d < 0 ? "rewind" : d ? "forward" : "pause");
  }
  function closeInput() {
    keys.clear();
    target = undefined;
    walking = 0;
    autoInspect = false;
    game.hold();
  }
  window.addEventListener("beforeunload", () => {
    world?.dispose();
    inspector3d?.dispose();
  });

  let painted = 0,
    lastHint = "",
    replay = true,
    endTime = 0,
    lastX = 0;

  const keys = new Set<string>(),
    dialog = $("machine-dialog") as HTMLDialogElement,
    notebook = $("notebook-dialog") as HTMLDialogElement,
    canvas = $("model") as HTMLCanvasElement;
  const range = $("model-time") as HTMLInputElement,
    endSlider = $("end-time") as HTMLInputElement;

  let inspector3d: Inspector3D | undefined;
  let inspectorTried = false;
  function ensureInspector() {
    if (inspectorTried) return inspector3d;
    inspectorTried = true;
    try {
      inspector3d = new Inspector3D(
        canvas,
        (label) => {
          $("model-part-label").textContent =
            label || "Drag to orbit · Scroll to zoom · Click parts or cover";
        },
        (role) => {
          if (role === "cover") $("cover").click();
          else if (role === "clue") $("sample-clue").click();
        },
      );
    } catch {
      inspector3d = undefined;
    }
    return inspector3d;
  }

  function message(t: string) {
    game.message = t;
  }

  function updateInspectSteps(t: number) {
    const needAngle =
      game.difficulty === "Story" ||
      Math.cos(angle) < (game.difficulty === "Expert" ? -0.55 : 0.2);
    const minT = failures[part] ?? 0;
    const afterFailure = t >= minT;
    const steps: [boolean, string][] = [
      [opened, opened ? "Cover open" : "1. Remove cover"],
      [needAngle, needAngle ? "Back visible" : "2. Rotate to back"],
      [
        afterFailure,
        afterFailure
          ? "Ready · click Examine detail"
          : "3. Scrub ≥ " + seconds(minT),
      ],
    ];
    $("inspect-steps").innerHTML = steps
      .map(
        ([done, label]) =>
          `<span class="${done ? "ok" : ""}">${done ? "✓ " : ""}${label}</span>`,
      )
      .join("");
  }

  function model() {
    const t = +range.value / 1000;
    const i3d = ensureInspector();
    if (i3d) {
      i3d.render(part, t, angle, tilt, zoom, opened, game.crossedWiring);
    } else {
      inspectModel(
        canvas,
        part,
        t,
        angle,
        tilt,
        zoom,
        opened,
        game.crossedWiring,
      );
    }
    updateInspectSteps(t);
    $("model-clock").textContent = seconds(t);
    $("cover").textContent = opened ? "Replace cover" : "Remove cover";
  }

  function interact() {
    if (game.local) return;
    if (game.act === 4) return;
    const i = game.closest;
    if (i === undefined) {
      message("Walk to a marked station first.");
      return;
    }
    if (i < 3 || i === 6) {
      game.hold();
      keys.clear();
      target = undefined;
      part = i;
      angle = 0;
      opened = false;
      zoom = 1.4;
      tilt = 0.22;
      range.value = String(game.time * 1000);
      $("machine-title").textContent = machines[i];
      $("commit-fix").hidden = i === 6;
      $("route-main").hidden = $("route-relief").hidden = !(
        i === 6 && game.act === 3
      );
      $("clue-result").textContent =
        game.difficulty === "Story"
          ? "Open the cover, scrub forward and examine the damage."
          : "Examine the back of the assembly at different times.";
      game.reaction = "curious";
      dialog.showModal();
      model();
      return;
    }
    message(game.apply(i));
    audio.play(i === 5 && game.synced ? "bridge" : "latch");
  }

  function climb() {
    if (game.local || game.act === 4) return;
    if (game.act !== 3 || game.closest !== 7) {
      message("The climbable ladder is at the release gate.");
      return;
    }
    if (
      game.raised ||
      game.available.some((i) => Math.abs(game.x - stations[i]) < 82)
    ) {
      game.raised = !game.raised;
      game.recordPoint();
      message(
        game.raised
          ? "On the service platform."
          : "Back on the workshop floor.",
      );
    } else message("Walk to a station ladder first.");
  }

  function stage() {
    painted = game.act;
    $("chapter").textContent =
      game.act === 4
        ? "THE FOUNDRY"
        : "CHAPTER " + ["", "I", "II", "III"][game.act];
    $("chapter-title").textContent = titles[game.act];
    $("ending").hidden = game.act !== 4;
    $("ad-controls").hidden =
      $("ad-stage").hidden =
      $("ad-instructions").hidden =
        game.act === 4;
    $("record-echo").hidden = game.act !== 2;
    $("expedition").dataset.act = String(game.act);
    $("ad-stage")
      .querySelectorAll("[data-station]")
      .forEach((el) => el.remove());
    $("chapter-title").parentElement!.classList.toggle("transition", false);
    void $("chapter-title").offsetWidth;
    $("chapter-title").parentElement!.classList.add("transition");
    if (game.act === 4) {
      if (liveMode) stop();
      endTime = 0;
      replay = true;
      audio.play("finish");
      return;
    }
    if (!world) {
      try {
        world = new FoundryWorld3D($("ad-stage"), navigate);
      } catch {
        active = false;
        stop();
        $("landing").hidden = false;
        $("expedition").hidden = true;
        $("ad-start").textContent = "3D unavailable · check WebGL";
        return;
      }
    }
    for (const i of game.available) {
      const btn = document.createElement("button");
      btn.dataset.station = String(i);
      btn.textContent = machines[i];
      btn.onclick = () => navigate(i);
      $("ad-stage").append(btn);
    }
  }

  function openAdventure() {
    active = true;
    $("ad-mute").textContent = $("sound").textContent;
    $("ad-motion").textContent = $("motion").textContent;
    $("landing").hidden = true;
    $("expedition").hidden = false;
    stage();
    if (active) {
      $("rooms-start").hidden = true;
      $("ad-start").hidden = false;
      $("ad-start").textContent = "Resume investigation";
      document.querySelector<HTMLDetailsElement>(".mission-extras")!.open = false;
    }
  }

  $("ad-start").onclick = openAdventure;
  function enterLift() {
    // Start after the bridge repair, using the same playable rescue as the campaign.
    game = new Adventure(game.act === 4 ? !game.crossedWiring : game.crossedWiring);
    $("ad-book").replaceChildren();
    lastHint = "";
    game.repair = 0;
    game.difficulty = "Story";
    ($("difficulty") as HTMLSelectElement).value = "Story";
    game.next("Press Record Echo, then click the bypass valve. Your recorded self will hold it while you ride the lift.");
    openAdventure();
    if (!active) game = new Adventure();
    return active;
  }
  if ($("next-story")) $("next-story").onclick = openAdventure;
  $("replay-rescue").onclick = () => {
    $("ad-exit").click();
    $("rooms-start").hidden = false;
    $("rooms-start").click();
  };
  $("ad-exit").onclick = () => {
    active = false;
    closeInput();
    keys.clear();
    walking = 0;
    target = undefined;
    stop();
    $("expedition").hidden = true;
    $("landing").hidden = false;
    $("ad-start").focus();
  };
  $("ad-restart").onclick = () => {
    closeInput();
    game = new Adventure(!game.crossedWiring);
    $("ad-book").replaceChildren();
    lastHint = "";
    game.difficulty = ($("difficulty") as HTMLSelectElement)
      .value as Difficulty;
    stage();
  };
  $("difficulty").onchange = () => {
    game.difficulty = ($("difficulty") as HTMLSelectElement)
      .value as Difficulty;
  };
  $("ad-camera").onclick = () => {
    closeInput();
    camera();
  };
  $("ad-lens").onclick = () => {
    lens = !lens;
    $("ad-lens").setAttribute("aria-pressed", String(lens));
  };
  $("btn-notebook").onclick = () => {
    closeInput();
    notebook.showModal();
  };
  $("ad-stop").onclick = () => {
    closeInput();
    stop();
  };
  $("ad-settings").onclick = () => {
    closeInput();
    ($("ad-options") as HTMLDialogElement).showModal();
  };
  $("ad-quality").onclick = () => {
    low = !low;
    $("ad-quality").textContent = low ? "Quality · Eco" : "Quality · High";
  };
  $("ad-mute").onclick = () => {
    $("sound").click();
    $("ad-mute").textContent = $("sound").textContent;
  };
  $("ad-motion").onclick = () => {
    $("motion").click();
    $("ad-motion").textContent = $("motion").textContent;
  };
  $("lift").onclick = () => game.chooseTarget("Lift");
  $("press").onclick = () => game.chooseTarget("Press");
  $("close-notebook").onclick = () => notebook.close();
  $("ad-back").onclick = () => choose(-1);
  $("ad-forward").onclick = () => choose(1);
  $("ad-pause").onclick = () => choose(0);
  $("record-echo").onclick = () => {
    game.record();
    audio.play("arm");
  };
  $("climb").onclick = climb;
  $("interact").onclick = interact;
  for (const [id, d] of [
    ["walk-left", -1],
    ["walk-right", 1],
  ] as const)
    $(id).onclick = () => {
      autoInspect = false;
      target = clamp(game.x + d * 85, 30, 1060);
    };

  window.addEventListener("keydown", (e) => {
    if (
      !active ||
      document.querySelector("dialog[open]") ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLInputElement
    )
      return;
    const k = e.key.toLowerCase();
    if (game.act === 4) return;
    if (k === "escape") {
      $("ad-settings").click();
      return;
    }
    const action: Record<string, string> = {
      q: "ad-back",
      r: "ad-forward",
      s: "ad-pause",
      f: "record-echo",
      "1": "lift",
      "2": "press",
    };
    if (k === "j" || (k === " " && !(e.target instanceof HTMLButtonElement))) {
      e.preventDefault();
      game.jump();
      return;
    }
    if (k in action) {
      if (!e.repeat) $(action[k]).click();
      return;
    }
    if (!["a", "d", "arrowleft", "arrowright", "w", "arrowup", "e"].includes(k))
      return;
    e.preventDefault();
    if (k === "w" || k === "arrowup") {
      if (!e.repeat) climb();
    } else if (k === "e") {
      if (!e.repeat) interact();
    } else {
      keys.add(k);
      autoInspect = false;
      target = undefined;
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => {
    keys.clear();
    target = undefined;
    game.hold();
  });

  $("cover").onclick = () => {
    audio.play("latch");
    opened = !opened;
    model();
  };
  $("rotate").onclick = () => {
    angle += Math.PI / 4;
    model();
  };
  range.oninput = model;
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      angle += e.movementX * 0.018;
      tilt = clamp(tilt + e.movementY * 0.012, -1.1, 1.1);
      model();
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = clamp(zoom - Math.sign(e.deltaY) * 0.12, 0.8, 2.3);
    model();
  };
  canvas.onkeydown = (e) => {
    if (
      ["ArrowLeft", "ArrowRight", "+", "-", "ArrowUp", "ArrowDown"].includes(
        e.key,
      )
    ) {
      e.preventDefault();
      angle += e.key === "ArrowLeft" ? -0.3 : e.key === "ArrowRight" ? 0.3 : 0;
      tilt = clamp(
        tilt + (e.key === "ArrowUp" ? 0.2 : e.key === "ArrowDown" ? -0.2 : 0),
        -1.1,
        1.1,
      );
      zoom = clamp(
        zoom + (e.key === "+" ? 0.1 : e.key === "-" ? -0.1 : 0),
        0.8,
        2.3,
      );
      model();
    }
  };
  $("sample-clue").onclick = () => {
    const text = game.clue(part, +range.value / 1000, opened, angle);
    $("clue-result").textContent = text;
    if (game.evidence.has(part) || (part === 6 && game.inspectedRoute)) {
      audio.play("courier");
      if (
        !Array.from($("ad-book").children).some((el) => el.textContent === text)
      ) {
        const li = document.createElement("li");
        li.textContent = text;
        $("ad-book").append(li);
      }
    }
  };
  $("commit-fix").onclick = () => {
    audio.play("latch");
    message(game.apply(part));
    dialog.close();
  };
  for (const route of ["relief", "main"])
    $("route-" + route).onclick = () => {
      if (!game.inspectedRoute) {
        $("clue-result").textContent =
          "Trace the circuit behind the cover first.";
        return;
      }
      game.route = route;
      message("Transfer routed to the " + route + " bus.");
      dialog.close();
    };
  $("leave-model").onclick = () => dialog.close();
  endSlider.oninput = () => {
    endTime = +endSlider.value / 1000;
    replay = false;
  };
  $("end-play").onclick = () => {
    replay = !replay;
  };

  let lastStepsKey = "";
  function renderSteps() {
    let items: [boolean, string][] = [];
    if (game.act === 1) {
      const needed = game.difficulty === "Story" ? 2 : 3;
      items = [
        [
          game.evidence.size >= needed,
          `Inspect mechanisms (${game.evidence.size}/${needed})`,
        ],
        [game.component, "Take spare keeper (Parts cabinet)"],
        [
          game.repair >= 0,
          game.repair >= 0
            ? "Advance to test repair"
            : "Rewind < 0.58 s & fix root cause",
        ],
      ];
    } else if (game.act === 2) {
      if (game.local) {
        items = [
          [game.lift >= 0.5, `1 · Advance Lift (${Math.round(game.lift * 100)}%)`],
          [
            game.press === 0,
            `2 · Rewind Press (${Math.round(game.press * 100)}%)`,
          ],
          [game.lift >= 1, "1 · Advance Lift to 100%"],
        ];
      } else {
        items = [
          [
            game.echo.length > 1 && !game.recording,
            game.recording
              ? "Open valve, advance & commit"
              : "Record Echo at Bypass valve",
          ],
          [
            game.difficulty === "Story" || game.inspectedRoute,
            "Rewind & inspect Distributor back",
          ],
          [
            game.aboard,
            "Board Transfer latch during Echo",
          ],
        ];
      }
    } else if (game.act === 3) {
      items = [
        [game.isolated, "Isolate Bypass valve with Echo"],
        [
          game.inspectedRoute && !!game.route,
          "Trace & route Distributor safely",
        ],
        [
          game.gate,
          game.gate
            ? "Advance to save both workers"
            : "Climb & pull Release gate",
        ],
      ];
    }
    const key = items.map(([d, t]) => (d ? "1" : "0") + t).join("|");
    if (key === lastStepsKey) return;
    lastStepsKey = key;
    let firstPending = true;
    $("ad-steps").innerHTML = items
      .map(([done, text]) => {
        const current = !done && firstPending;
        if (current) firstPending = false;
        return `<li class="${done ? "done" : current ? "now" : ""}">${done ? "✓" : current ? "→" : "·"} ${text}</li>`;
      })
      .join("");
  }

  function isNextStation(i: number) {
    if (game.act === 1) {
      const needed = game.difficulty === "Story" ? 2 : 3;
      if (game.evidence.size < needed) return i < 3 && !game.evidence.has(i);
      if (!game.component) return i === 3;
      return i < 3 && game.repair < 0;
    }
    if (game.act === 2 && !game.local) {
      if (!game.echo.length || game.recording) return i === 4;
      if (game.difficulty !== "Story" && !game.inspectedRoute) return i === 6;
      return i === 5;
    }
    if (game.act === 3) {
      if (!game.isolated) return i === 4;
      if (!game.inspectedRoute || !game.route) return i === 6;
      return i === 7;
    }
    return false;
  }

  function renderRibbon(
    live: boolean,
    ready: boolean,
    phase: Phase,
    points?: { t: number; y: number }[],
    threshold?: number,
  ) {
    const c = $("breath-ribbon") as HTMLCanvasElement;
    const g = c.getContext("2d");
    if (!g) return;
    const w = c.width,
      h = c.height;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#ffffff26";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    if (live && points && points.length > 1 && ready) {
      const slice = points.slice(-48);
      const ys = slice.map((p) => p.y);
      const min = Math.min(...ys),
        max = Math.max(...ys);
      const span = Math.max(max - min, (threshold || 0.01) * 4, 0.001);
      g.strokeStyle =
        phase === "inhale"
          ? "#5be7f0"
          : phase === "exhale"
            ? "#ffca6e"
            : "#9db4ba";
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
    if (live && !ready) {
      g.strokeStyle = "#8a9194";
      g.setLineDash([4, 4]);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(4, h / 2);
      g.lineTo(w - 4, h / 2);
      g.stroke();
      g.setLineDash([]);
      return;
    }
    // Keyboard mode: subtle live directional pulse showing clock flow.
    const dir = game.direction;
    g.strokeStyle =
      dir < 0 ? "#5be7f0" : dir > 0 ? "#ffca6e" : "#89a0a6";
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 3; x < w - 3; x += 3) {
      const phaseShift = elapsed * 0.008 * (dir || 0);
      const amp = dir ? 7 : 1.5;
      const y = h / 2 + Math.sin(x * 0.14 - phaseShift) * amp;
      if (x === 3) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }

  function frame(
    dt: number,
    live: boolean,
    ready: boolean,
    phase: Phase,
    motion: boolean,
    signalPoints?: { t: number; y: number }[],
    threshold?: number,
  ) {
    if (!active) return;
    liveMode = live;
    elapsed += dt;
    $("ad-stop").hidden = !live;
    $("ad-quality").textContent = live
      ? "Quality · Camera eco"
      : low
        ? "Quality · Eco"
        : "Quality · High";
    ($("ad-quality") as HTMLButtonElement).disabled = live;
    $("ad-camera").hidden = live || game.act === 4;
    $("expedition").classList.toggle("still", !motion);
    $("ad-camera").textContent = live ? "Camera settings" : "◉   Use breath";
    if (!document.querySelector("dialog[open]")) {
      walking =
        Number(keys.has("d") || keys.has("arrowright")) -
        Number(keys.has("a") || keys.has("arrowleft"));
      if (game.act < 4) {
        if (target !== undefined) {
          const delta = target - game.x;
          game.walk(Math.sign(delta) * Math.min(Math.abs(delta), dt * 0.32));
          if (Math.abs(delta) < 1) {
            target = undefined;
            if (autoInspect) {
              autoInspect = false;
              interact();
            }
          }
        } else if (walking) game.walk(walking * dt * 0.32);
        game.stepPhysics(dt);
        game.tick(dt, live, ready, phase);
        if (game.x !== lastX) facing = Math.sign(game.x - lastX);
        lastX = game.x;
      }
    }
    if (game.local) {
      if (previousLift < 0.5 && game.lift === 0.5) audio.play("impact");
      if (previousPress > 0 && game.press === 0) audio.play("bridge");
    }
    previousLift = game.lift;
    previousPress = game.press;
    if (Math.abs(game.x - previousStep) > 55) {
      audio.play("foot");
      previousStep = game.x;
    }
    if (game.act !== painted) {
      keys.clear();
      autoInspect = false;
      if (game.act < 4) audio.play("bridge");
      target = undefined;
      stage();
    }
    if (game.message !== lastHint) {
      lastHint = game.message;
      $("ad-message").textContent = lastHint;
    }
    if (game.act === 4) {
      if (replay && !document.querySelector("dialog[open]"))
        endTime = (endTime + dt / 6500) % 1;
      endSlider.value = String(endTime * 1000);
      $("end-play").textContent = replay ? "Pause replay" : "Play replay";
      renderThreeHistories3D(
        $("finale-view") as HTMLCanvasElement,
        endTime,
        game.synced &&
          game.gate &&
          game.isolated &&
          game.route === game.safeRoute,
      );
      return;
    }
    const signalLost = live && !ready;
    $("expedition").classList.toggle("signal-lost", signalLost);
    $("ad-signal-lost").hidden = !signalLost;
    renderSteps();
    renderRibbon(live, ready, phase, signalPoints, threshold);
    const ghost = echoAt(game.echo, game.time);
    const visible =
      !!ghost && game.echoRewound && game.time <= (game.echo.at(-1)?.t ?? 0);
    const blocked = !!document.querySelector("dialog[open]");
    const moving =
      !blocked &&
      game.direction !== 0 &&
      (!live || (ready && phase === (game.direction < 0 ? "inhale" : "exhale")));
    if (world) {
      world.render({
        mode: "play",
        act: game.act,
        time: game.time,
        direction: moving ? game.direction : 0,
        robotX: game.x,
        raised: game.raised,
        jumpY: game.jumpY,
        walking: !game.local && !blocked && !!(walking || target !== undefined),
        facing,
        reaction: game.reaction,
        closest: game.closest,
        available: game.available,
        repair: game.repair,
        route: game.route,
        safeRoute: game.safeRoute,
        gate: game.gate,
        synced: game.synced,
        valve: game.valve || game.holding,
        component: game.component,
        echo: ghost,
        showEcho: visible,
        lens,
        motion,
        ms: elapsed,
        dt,
        inspectingStation: dialog.open ? part : undefined,
        lift: game.lift,
        press: game.press,
        local: game.local,
        low: low || live,
      });
      let leftEdge = 0,
        rightEdge = 0;
      $("ad-stage")
        .querySelectorAll<HTMLElement>("[data-station]")
        .forEach((btn) => {
          const i = Number(btn.dataset.station),
            pos = world!.projectStation(i);
          if (!pos) return;
          btn.style.left =
            clamp(pos.x, 76, $("ad-stage").clientWidth - 76) + "px";
          const offset =
            pos.x < 150
              ? leftEdge++
              : pos.x > $("ad-stage").clientWidth - 150
                ? rightEdge++
                : 0;
          btn.style.top =
            clamp(pos.y + offset * 52, 135, $("ad-stage").clientHeight - 140) +
            "px";
          btn.classList.toggle("near", game.closest === i);
          const done =
            game.evidence.has(i) ||
            (i === 3 && game.component) ||
            (i === 6 && game.inspectedRoute);
          btn.classList.toggle("done", done);
          btn.classList.toggle("next-step", !done && isNextStation(i));
          btn.hidden = game.local;
        });
    }
    $("ad-objective").textContent = game.objective;
    $("climb").hidden = game.act !== 3;
    $("expedition").classList.toggle("local-time", game.local);
    $("local-controls").hidden = !game.local;
    $("travel").hidden = game.local;
    $("record-echo").hidden = game.act !== 2 || game.local;
    $("lift").setAttribute("aria-pressed", String(game.target === "Lift"));
    $("press").setAttribute("aria-pressed", String(game.target === "Press"));
    $("ad-instructions").textContent = game.local
      ? "Lift " +
        Math.round(game.lift * 100) +
        "%   /   Press " +
        Math.round(game.press * 100) +
        "%   ·   Echo locked at " +
        seconds(game.time)
      : lens
        ? game.act === 1
          ? "Keeper → weight → deck → cable"
          : game.act === 2
            ? "Valve → Echo → latch → lift"
            : "Bypass → distributor → release gate"
        : "A D  Walk    ·    J  Jump    ·    W  Climb    ·    E  Use    ·    Q S R  Time";
    $("ad-back").setAttribute("aria-pressed", String(game.direction < 0));
    $("ad-forward").setAttribute("aria-pressed", String(game.direction > 0));
    $("interact").textContent =
      game.closest === undefined ? "Inspect" : machines[game.closest];
    $("record-echo").textContent = game.recording
      ? "Commit Echo"
      : game.echo.length
        ? "Record new Echo"
        : "Record Echo";
    $("ad-rail-fill").style.width = $("ad-rail-needle").style.left =
      game.time * 100 + "%";
    const echoSpan = $("ad-echo-span");
    if (game.echo.length > 1 && !game.recording) {
      echoSpan.hidden = false;
      const span = game.intervals[0];
      const start = span?.start ?? 0;
      echoSpan.style.left = start * 100 + "%";
      echoSpan.style.width =
        Math.max(2, ((span?.end ?? 0) - start) * 100) + "%";
    } else echoSpan.hidden = true;
    $("ad-clock").textContent = [
      seconds(game.time),
      live
        ? !ready
          ? "CAM ON · Hold steady (paused)"
          : game.direction < 0
            ? phase === "inhale"
              ? "Rewinding (inhale)"
              : "Inhale to rewind"
            : game.direction > 0
              ? phase === "exhale"
                ? "Advancing (exhale)"
                : "Exhale to advance"
              : "CAM ON · Pick Rewind or Advance"
        : "Keyboard time",
      game.direction < 0 ? "Rewind" : game.direction > 0 ? "Advance" : "Hold",
      game.recording ? "Recording" : "",
    ]
      .filter(Boolean)
      .join("  /  ");
  }

  if (location.hash === "#adventure") openAdventure();
  return {
    enterLift,
    get active() {
      return active;
    },
    frame,
    lost() {
      if (active) game.shuttleTarget = null;
    },
    edge(_p: Phase, _t: number) {
      void armedAt;
    },
  };
}
