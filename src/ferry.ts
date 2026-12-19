import { bot } from "./world.ts";
import type { Phase } from "./signal.ts";

const el = (id: string) => document.getElementById(id)!;
const clamp = (n: number, limit: number) => Math.max(0, Math.min(limit, n));
type Snapshot = {
  time: number;
  operator: number;
  distance: number;
  height: number;
};
const start = (): Snapshot => ({
  time: 0,
  operator: 55,
  distance: 0,
  height: 0,
});

export function installFerry(
  camera: () => void,
  stop: () => void,
  finish: () => void,
) {
  let active = false,
    liveMode = false;
  let stage: "record" | "ride" | "home" = "record";
  let pose = start(),
    tape: Snapshot[] = [pose],
    cursor = 0;
  let destination = 55,
    direction = 0,
    pip = false,
    kit = false;
  const hint = (message: string) => {
    el("ferry-hint").textContent = message;
  };
  const robot = (name: string) => `<g id="f-${name}"><use href="#f-bot"/></g>`;
  el("ferry-scene").innerHTML =
    `<svg viewBox="0 0 1000 320" role="img" aria-label="Rescue ferry between home and two docks">
    <defs><g id="f-bot">${bot.replace('id="feet"', "")}</g>
    <pattern id="f-rivets" width="22" height="14" patternUnits="userSpaceOnUse"><rect width="22" height="14" fill="#535851"/><circle cx="4" cy="5" r="1.5" fill="#b8b5a7"/></pattern></defs>
    <rect width="1000" height="320" fill="#e8e6dc"/>
    <path d="M0 244L140 155l63 38 138-94 94 51 160-111 166 103 143-67 96 67v178H0" fill="#d5d6ca"/>
    <g fill="url(#f-rivets)"><path d="M0 236h280v84H0zM822 236h178v84H822zM832 103h168v15H832z"/></g>
    <path d="M268 53H833M276 58H833" stroke="#85887c" stroke-width="3"/>
    <path d="M11 235v-80l37-26 36 26v80" fill="#335b4f"/><rect x="34" y="192" width="27" height="44" fill="#ffe0a0"/>
    <g fill="#293830" font-size="14" font-family="monospace"><text x="16" y="120">HOME</text><text x="115" y="264" fill="white">FERRY</text><text x="198" y="264" fill="white">HOIST</text><text x="890" y="211">PIP</text><text x="890" y="80">KIT</text></g>
    <path d="M117 234h49" stroke="#ab6927" stroke-width="7"/><path d="M201 234h48" stroke="#45857a" stroke-width="7"/>
    <g id="f-platform"><path d="M-45 0h92l-8 12h-74z" fill="#304b45"/><path d="M-44 0v-16m88 16v-16" stroke="#304b45" stroke-width="3"/></g>
    ${robot("host")}${robot("pip")}${robot("kit")}${robot("operator")}${robot("rider")}
  </svg>`;
  function place(name: string, x: number, y: number, scale: number) {
    el("f-" + name).setAttribute(
      "transform",
      `translate(${x} ${y}) scale(${scale})`,
    );
  }
  function draw() {
    const x = 309 + pose.distance * 475,
      y = 236 - pose.height * 133;
    el("f-platform").setAttribute("transform", `translate(${x} ${y})`);
    place("host", 30, 236, 0.34);
    place("operator", pose.operator, 236, 0.49);
    el("f-operator").style.opacity = stage === "record" ? "1" : ".35";
    el("f-rider").style.display = stage === "record" ? "none" : "";
    place("rider", stage === "home" ? 105 : x, y, 0.49);
    place(
      "pip",
      pip ? (stage === "home" ? 57 : x - 24) : 853,
      pip ? y : 236,
      0.36,
    );
    place(
      "kit",
      kit ? (stage === "home" ? 78 : x + 24) : 853,
      kit ? y : 103,
      0.31,
    );
  }
  function controls() {
    for (const id of ["sail", "hoist", "board"])
      el("ferry-" + id).hidden = stage !== "record";
    for (const id of ["clock", "return"])
      el("ferry-" + id).hidden = stage !== "ride";
    el("ferry-retry").textContent =
      stage === "home" && !kit ? "Try for both robots" : "Record a new route";
  }
  function reset() {
    stage = "record";
    pose = start();
    tape = [pose];
    cursor = direction = 0;
    destination = 55;
    pip = kit = false;
    hint(
      "Pip is waiting across the gap. Stand on the ferry switch to record a crossing for your Echo.",
    );
    controls();
    draw();
  }
  el("ferry-start").onclick = () => {
    active = true;
    el("landing").hidden = true;
    el("ferry-room").hidden = false;
    reset();
    el("ferry-sail").focus();
  };
  el("ferry-exit").onclick = () => {
    active = false;
    stop();
    el("ferry-room").hidden = true;
    el("landing").hidden = false;
    el("ferry-start").focus();
  };
  el("ferry-camera").onclick = () => {
    direction = 0;
    if (liveMode) stop();
    else camera();
  };
  el("ferry-retry").onclick = reset;
  el("ferry-sail").onclick = () => {
    destination = 142;
    hint(
      "Watch the empty ferry. When it reaches Pip, board at home to replay the crossing.",
    );
  };
  el("ferry-hoist").onclick = () => {
    destination = 225;
    hint(
      "The hoist raises the ferry at the far dock. Record both switches to reach Kit.",
    );
  };
  el("ferry-board").onclick = () => {
    if (pose.distance < 0.999) {
      hint(
        "Your route ends short of Pip. Stay on the ferry switch until the platform reaches the far dock.",
      );
      return;
    }
    stage = "ride";
    cursor = 0;
    pose = tape[0];
    direction = 0;
    controls();
    draw();
    hint("You're aboard. Select Advance time to follow your Echo to Pip.");
  };
  el("ferry-clock").onclick = () => {
    direction = 1;
    hint(
      liveMode
        ? "Breathe naturally. Each exhale advances the recorded crossing."
        : "Watch your Echo work the switches while you ride.",
    );
  };
  el("ferry-return").onclick = () => {
    direction = -1;
    hint(
      liveMode
        ? "Each inhale brings the ferry closer to home."
        : "Your ferry is retracing its route to home.",
    );
  };

  function record(dt: number) {
    const operator =
      pose.operator +
      Math.sign(destination - pose.operator) *
        Math.min(Math.abs(destination - pose.operator), dt * 0.16);
    const distance = clamp(
      pose.distance + (operator === 142 ? dt / 2100 : 0),
      1,
    );
    const height = clamp(
      pose.height + (operator === 225 && distance === 1 ? dt / 1400 : 0),
      1,
    );
    if (
      operator === pose.operator &&
      distance === pose.distance &&
      height === pose.height
    )
      return;
    pose = { operator, distance, height, time: pose.time + dt };
    tape.push(pose);
    if (distance === 1 && tape[tape.length - 2].distance < 1)
      hint(
        "Pip's dock reached. Board now, or add the hoist switch to your recording for Kit.",
      );
    if (height === 1 && tape[tape.length - 2].height < 1)
      hint("Both docks are on your route. Board at home to replay it.");
  }
  function ride(dt: number) {
    const end = tape[tape.length - 1].time;
    cursor = clamp(cursor + dt * direction, end);
    let low = 0,
      high = tape.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (tape[mid].time <= cursor) low = mid;
      else high = mid - 1;
    }
    pose = tape[low];
    if (pose.distance === 1 && !pip) {
      pip = true;
      hint(
        "Pip is aboard. Rewind to take Pip home, or continue up if you recorded the hoist.",
      );
    }
    if (pose.height === 1 && !kit) {
      kit = true;
      hint("Both aboard. Rewind time to bring them home.");
    }
    if (cursor === end || cursor === 0) direction = 0;
    if (cursor === 0 && pip) {
      stage = "home";
      finish();
      controls();
      hint(
        kit
          ? "Pip and Kit made it home together."
          : "Pip is home. Kit is still up on the walkway. Could one recording reach both?",
      );
    }
  }
  return {
    get active() {
      return active;
    },
    frame(dt: number, live: boolean, ready: boolean, phase: Phase) {
      liveMode = live;
      if (document.hasFocus() && (!live || ready)) {
        if (stage === "record") record(dt);
        if (
          stage === "ride" &&
          direction &&
          (!live || phase === (direction > 0 ? "exhale" : "inhale"))
        )
          ride(dt);
      }
      el("ferry-camera").textContent = live ? "Stop camera" : "Use breath";
      const clock = stage === "ride" ? cursor : pose.time;
      el("ferry-status").textContent =
        (live
          ? ready
            ? "Camera on · " + phase
            : "Signal unavailable · paused"
          : "Keyboard / pointer") +
        " · " +
        (stage === "record"
          ? "Recording"
          : stage === "home"
            ? "Home"
            : "Echo playback") +
        " · " +
        (clock / 1000).toFixed(1) +
        " s";
      draw();
    },
  };
}
