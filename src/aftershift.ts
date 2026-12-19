import {
  AftershiftRun,
  checkpoints,
  finishX,
  skyline,
} from "./aftershift-level.ts";
import type { Phase } from "./signal.ts";
const el = (id: string) => document.getElementById(id)!;

export function installAftershift(
  camera: () => void,
  stop: () => void,
  chime: () => void,
) {
  const canvas = el("shift-city") as HTMLCanvasElement;
  const g = canvas.getContext("2d")!;
  const held = new Set<string>();
  let run = new AftershiftRun(),
    active = false,
    live = false,
    ready = false;
  let armed = false,
    inhaled = false,
    scroll = 0,
    elapsed = 0,
    facing = 1;
  let feedback = "",
    feedbackTime = 0,
    previousRoute = "";
  function say(msg: string) {
    feedback = msg;
    feedbackTime = 3;
  }
  function clear() {
    armed = inhaled = false;
    held.clear();
  }
  function start() {
    run = new AftershiftRun();
    elapsed = scroll = feedbackTime = 0;
    facing = 1;
    clear();
    el("shift-replay").hidden = true;
    el("shift-world").hidden = false;
    el("shift-jump").hidden = false;
    el("shift-retry").hidden = false;
  }
  el("shift-start").onclick = () => {
    active = true;
    start();
    el("landing").hidden = true;
    el("aftershift").hidden = false;
    canvas.focus();
  };
  el("shift-exit").onclick = () => {
    active = false;
    clear();
    stop();
    el("aftershift").hidden = true;
    el("landing").hidden = false;
    el("shift-start").focus();
  };
  el("shift-camera").onclick = () => {
    clear();
    if (live) stop();
    else camera();
  };
  el("shift-replay").onclick = () => {
    start();
    canvas.focus();
  };
  function shift() {
    if (run.finished) return;
    if (!live) {
      run.shift();
      chime();
    } else if (ready) {
      armed = !armed;
      inhaled = false;
    } else say("Waiting for a stable camera signal.");
  }
  function retry() {
    if (!run.finished) {
      clear();
      run.retry();
      say("Back at the last rooftop beacon.");
    }
  }
  el("shift-world").onclick = shift;
  el("shift-retry").onclick = retry;
  el("shift-jump").onclick = () => run.jump();
  for (const [id, key] of [
    ["shift-left", "a"],
    ["shift-right", "d"],
  ]) {
    const button = el(id);
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      held.add(key);
    };
    button.onlostpointercapture = () => held.delete(key);
  }
  window.addEventListener("keydown", (e) => {
    if (
      !active ||
      document.querySelector("dialog[open]") ||
      ![
        "a",
        "d",
        "arrowleft",
        "arrowright",
        " ",
        "w",
        "arrowup",
        "e",
        "r",
      ].includes(e.key.toLowerCase())
    )
      return;
    if (
      e.key === " " &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(":focus-visible")
    )
      return;
    e.preventDefault();
    const k = e.key.toLowerCase();
    held.add(k);
    if (e.repeat) return;
    if ([" ", "w", "arrowup"].includes(k)) run.jump();
    if (k === "e") shift();
    if (k === "r") retry();
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    held.delete(k);
    if (active && [" ", "w", "arrowup"].includes(k)) run.releaseJump();
  });
  window.addEventListener("blur", clear);
  function rect(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function draw() {
    const night = run.era === "night";
    const sky = g.createLinearGradient(0, 0, 0, 360);
    sky.addColorStop(0, night ? "#10152e" : "#867eab");
    sky.addColorStop(0.7, night ? "#364169" : "#f6bc98");
    sky.addColorStop(1, night ? "#805c72" : "#fce2aa");
    g.fillStyle = sky;
    g.fillRect(0, 0, 800, 360);
    g.fillStyle = night ? "#e8d9ad" : "#ffe6aa";
    g.beginPath();
    g.arc(627 - scroll * 0.012, 75, night ? 18 : 38, 0, Math.PI * 2);
    g.fill();
    for (let layer = 0; layer < 2; layer++) {
      const speed = layer ? 0.32 : 0.14,
        width = layer ? 56 : 76;
      const first = Math.floor((scroll * speed) / width);
      for (let i = first; i < first + 18; i++) {
        const x = i * width - scroll * speed,
          top = 109 + Math.sin(i * 8.73 + layer) * 39 + layer * 39;
        rect(
          x,
          top,
          width - 4,
          360 - top,
          layer
            ? night
              ? "#262c45"
              : "#75667c"
            : night
              ? "#3b405f"
              : "#ac90a1",
        );
        rect(
          x + 9,
          top - 9,
          16,
          10,
          layer
            ? night
              ? "#262c45"
              : "#75667c"
            : night
              ? "#3b405f"
              : "#ac90a1",
        );
        for (let col = 1; col < 5; col++)
          for (let row = 1; row < 7; row++)
            if ((row + col + i) % 3 === 0)
              rect(
                x + col * 9,
                top + row * 13,
                4,
                5,
                night ? "#dfb083" : "#cba49b",
              );
      }
    }
    g.save();
    g.translate(-scroll, 0);
    for (const s of skyline) {
      if (s.x + s.w < scroll || s.x > scroll + 810) continue;
      if (s.era && s.era !== run.era) {
        g.strokeStyle = night ? "#b6bfcb77" : "#433a5777";
        g.setLineDash([4, 6]);
        g.strokeRect(s.x, s.y, s.w, 9);
        g.setLineDash([]);
        continue;
      }
      if (s.kind === "tram") {
        rect(s.x, s.y, s.w, 34, "#ca6758");
        rect(s.x + 4, s.y - 3, s.w - 8, 4, "#f0cf9d");
        for (let j = 10; j < s.w - 20; j += 31)
          rect(s.x + j, s.y + 8, 23, 13, "#323a50");
        if (s.era === "night")
          for (const offset of [19, s.w - 19])
            rect(s.x + offset, 0, 2, s.y, "#585169");
      } else if (s.kind === "sign") {
        rect(s.x, s.y, s.w, 18, "#653459");
        rect(s.x, s.y, s.w, 3, "#ffb1d1");
        rect(s.x + 8, s.y + 18, 4, 160, "#443851");
        g.fillStyle = "#ffc3dc";
        g.font = "10px monospace";
        g.fillText("NIGHT LINE", s.x + 12, s.y + 14);
      } else {
        rect(s.x, s.y, s.w, 360 - s.y, "#282c3a");
        rect(s.x, s.y, s.w, 5, night ? "#86d9cd" : "#eac594");
        rect(s.x + 3, s.y + 11, s.w - 6, 3, "#505364");
        for (let j = 16; j < s.w - 12; j += 29)
          rect(s.x + j, s.y + 27, 11, 19, night ? "#797263" : "#4e4e60");
      }
    }
    for (const cp of checkpoints) {
      if (cp < scroll - 20 || cp > scroll + 800) continue;
      const y = skyline.find((s) => !s.era && cp >= s.x && cp <= s.x + s.w)!.y;
      rect(cp - 2, y - 25, 3, 25, "#3c414b");
      rect(cp - 5, y - 26, 9, 6, "#adf1ca");
    }
    rect(finishX - 10, 133, 68, 57, "#273d41");
    rect(finishX, 151, 22, 39, "#f5db9f");
    g.fillStyle = "#e0f1df";
    g.font = "bold 11px monospace";
    g.fillText("STATION", finishX - 2, 146);
    g.save();
    g.translate(run.x, run.y);
    g.scale(facing, 1);
    const stride = run.grounded
      ? Math.sin(run.x * 0.14) * Math.min(4, Math.abs(run.vx) * 0.03)
      : 3;
    rect(-6, -14, 5, 14 - stride, "#192532");
    rect(2, -13, 5, 13 + stride, "#314154");
    rect(-7, -26, 15, 15, "#34635e");
    rect(-6, -37, 13, 12, "#24303d");
    rect(1, -34, 8, 4, "#d8eed4");
    g.fillStyle = "#ff765b";
    g.beginPath();
    g.moveTo(5, -26);
    g.lineTo(-5, -23);
    g.lineTo(-18, -26 - stride * 0.5);
    g.lineTo(-6, -29);
    g.fill();
    g.restore();
    g.restore();
  }
  return {
    get active() {
      return active;
    },
    lost() {
      armed = inhaled = false;
    },
    edge(phase: Phase, valid: boolean) {
      if (
        !active ||
        !armed ||
        !valid ||
        !document.hasFocus() ||
        document.querySelector("dialog[open]")
      )
        return;
      if (phase === "inhale") inhaled = true;
      if (phase === "exhale" && inhaled) {
        run.shift();
        armed = inhaled = false;
        chime();
      }
    },
    frame(dt: number, cameraOn: boolean, valid: boolean) {
      live = cameraOn;
      ready = valid;
      if (!ready || !live) armed = inhaled = false;
      if (document.hasFocus() && (!live || ready) && !run.finished) {
        const move =
          Number(held.has("d") || held.has("arrowright")) -
          Number(held.has("a") || held.has("arrowleft"));
        const tries = run.tries;
        run.step(dt / 1000, move);
        elapsed += dt / 1000;
        feedbackTime -= dt / 1000;
        if (tries !== run.tries) {
          clear();
          say("Back at the last rooftop beacon.");
        }
        if (move) facing = move;
        if (run.finished) {
          previousRoute = run.route;
          clear();
          chime();
          el("shift-replay").hidden = false;
          for (const id of ["world", "jump", "retry"])
            el("shift-" + id).hidden = true;
        }
      }
      scroll = Math.max(0, Math.min(finishX - 530, run.x - 220));
      draw();
      el("shift-camera").textContent = live ? "Stop camera" : "Use breath";
      el("shift-world").textContent = armed
        ? "Cancel shift (E)"
        : live
          ? "Arm shift (E)"
          : "Shift city (E)";
      const district =
        run.x < 1600
          ? "East rooftops"
          : run.x < 2240
            ? "Cable crossing"
            : run.x < 3760
              ? "Switchyard"
              : "Station approach";
      el("shift-status").textContent =
        (run.era === "night" ? "Before blackout" : "After blackout") +
        "  /  " +
        district +
        "  /  " +
        Math.min(100, Math.floor((run.x / finishX) * 100)) +
        "%";
      const hint = run.finished
        ? `Station reached via ${run.route}. ${Math.round(elapsed)} s · ${run.tries} retries. Try the ${run.route === "Tram depot" ? "neon rooftops" : "tram depot"} next.`
        : live && !ready
          ? "Signal paused. Reframe or switch to keyboard."
          : armed
            ? inhaled
              ? "Inhale detected. Exhale naturally to shift."
              : "Shift armed. Breathe in, then out."
            : feedbackTime > 0
              ? feedback
              : run.x < 500
                ? previousRoute
                  ? "Take a different path to the station."
                  : "Reach West Station. Run with A/D. Hold Space for a longer jump."
                : run.x > 1550 && run.x < 1930
                  ? "The cable car ran before the blackout. Shift the city here."
                  : run.x >= 2240 && run.x < 2570
                    ? "Choose your crossing. Before the blackout: neon signs. After: the fallen tram."
                    : "Reach West Station · A/D run · Space jump · E shift · R retry";
      if (el("shift-hint").textContent !== hint) el("shift-hint").textContent = hint;
    },
  };
}
