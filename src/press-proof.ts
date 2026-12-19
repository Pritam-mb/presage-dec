import { PressHall, sampleCurve } from "./press-hall.ts";
import { FoundryWorld3D } from "./three/world3d.ts";
const el = (id: string) => document.getElementById("proof-" + id)!;
export function installPressProof(
  camera: () => void,
  stop: () => void,
  sound: () => void,
) {
  let game = new PressHall(),
    active = false,
    mode: "choose" | "live" | "practice" = "choose",
    paused = false,
    manual = false,
    sim = 0,
    last = 0,
    x = 250,
    target = 250,
    lost = false;
  let world: FoundryWorld3D | undefined;
  const slider = el("delay") as HTMLInputElement,
    scrub = el("scrub") as HTMLInputElement;
  function reset() {
    game = new PressHall();
    paused = manual = false;
    sim = last = 0;
    x = target = 250;
    slider.value = "10";
    (el("wide") as HTMLInputElement).checked = false;
    lost = false;
  }
  function interrupt() {
    if (!lost) {
      game.interrupt();
      lost = true;
    }
    last = 0;
  }
  function close() {
    active = false;
    if (mode === "live") stop();
    mode = "choose";
    reset();
    world?.dispose();
    world = undefined;
    el("stage").replaceChildren();
    el("room").hidden = true;
    document.getElementById("landing")!.hidden = false;
    el("start").focus();
  }
  el("start").onclick = () => {
    reset();
    mode = "choose";
    try {
      world = new FoundryWorld3D(
        el("stage"),
        (i) => (target = i === 4 ? 250 : 780),
      );
    } catch {
      el("start").textContent = "Press Hall requires WebGL 2";
      return;
    }
    active = true;
    el("room").hidden = false;
    document.getElementById("landing")!.hidden = true;
  };
  el("exit").onclick = close;
  el("live").onclick = () => {
    reset();
    mode = "live";
    camera();
  };
  el("practice").onclick = () => {
    if (mode === "live") stop();
    reset();
    mode = "practice";
  };
  el("walk").onclick = () => (target = target === 250 ? 780 : 250);
  el("pin").onclick = () => {
    if (!paused && !lost && x < 310) game.pin();
  };
  el("arm").onclick = () => {
    if (!paused && !lost && x > 730) game.arm();
  };
  el("reset").onclick = () => {
    game.interrupt();
    game.status = "Last catch restored. Arm again when ready.";
  };
  el("pause").onclick = () => {
    paused = !paused;
    game.interrupt();
  };
  el("loop").onclick = () => (manual = false);
  scrub.oninput = () => (manual = true);
  slider.oninput = () => {
    if (!game.running) game.delay = Number(slider.value) / 100;
  };
  (el("wide") as HTMLInputElement).onchange = (e) => {
    game.wide = (e.target as HTMLInputElement).checked;
  };
  window.addEventListener("keydown", (e) => {
    if (
      !active ||
      document.querySelector("dialog[open]") ||
      e.target instanceof HTMLInputElement
    )
      return;
    const k = e.key.toLowerCase();
    const id = (
      { e: "pin", " ": "arm", r: "reset", escape: "pause" } as Record<
        string,
        string
      >
    )[k];
    if (
      k === " " &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(":focus-visible")
    )
      return;
    if (id) {
      e.preventDefault();
      if (!e.repeat) el(id).click();
    }
    if (k === "a") target = 250;
    if (k === "d") target = 780;
    if (!game.running && (k === "arrowleft" || k === "arrowright")) {
      slider.value = String(
        Number(slider.value) + (k === "arrowleft" ? -1 : 1),
      );
      game.delay = Number(slider.value) / 100;
      e.preventDefault();
    }
  });
  window.addEventListener("blur", () => {
    if (active) interrupt();
  });
  function ingest(t: number, y: number, b: number) {
    const tooth = game.tooth;
    game.push(t, y, b);
    if (game.tooth !== tooth) sound();
  }
  return {
    get active() {
      return active;
    },
    interrupt,
    chest(t: number, y: number | null, scale: number) {
      if (
        !active ||
        mode !== "live" ||
        paused ||
        !document.hasFocus() ||
        document.querySelector("dialog[open]")
      )
        return;
      if (y === null || !scale || Date.now() - t > 500) {
        interrupt();
        return;
      }
      if (last && t - last > 500) interrupt();
      lost = false;
      last = t;
      ingest(
        t,
        y * Math.sign(scale),
        Math.max(0.000001, Math.abs(scale) * 0.07),
      );
    },
    frame(dt: number, cameraOn: boolean) {
      if (!active || !world) return;
      if (mode === "live" && !cameraOn) {
        reset();
        mode = "choose";
      }
      if (mode === "live" && (!last || Date.now() - last > 500)) interrupt();
      if (mode === "practice" && !paused && document.hasFocus()) {
        lost = false;
        sim += dt;
        const t = Math.floor(sim / 33) * 33;
        if (t > last) {
          last = t;
          ingest(
            t,
            manual
              ? Number(scrub.value) / 100
              : (1 - Math.cos((t * Math.PI) / 2000)) / 2,
            0.022,
          );
        }
      }
      if (!paused && !lost)
        x += Math.sign(target - x) * Math.min(Math.abs(target - x), dt * 0.32);
      const lift = Math.min(1, (game.tooth + game.score / 0.24) / 2);
      world.render({
        hallWheel: game.wheel,
        local: x > 730,
        lift,
        press: 1 - game.z,
        low: true,
        mode: "play",
        act: 2,
        time: 1 - game.z,
        direction: 0,
        robotX: x,
        raised: false,
        jumpY: 0,
        walking: x !== target,
        facing: target >= x ? 1 : -1,
        reaction: "curious",
        available: [4, 5],
        repair: 0,
        route: "",
        safeRoute: "relief",
        gate: game.tooth === 2,
        synced: false,
        valve: false,
        component: false,
        showEcho: !!game.pinned.length,
        echo: { t: 0, x: 250, raised: false, open: true },
        lens: false,
        motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
        ms: game.z * 4000,
        dt,
      });
      const choosing = mode === "choose";
      const finished = game.tooth === 2;
      const showControls = !choosing && !finished;
      el("goal").textContent = choosing ? "Rescue the worker" : finished ? "Worker rescued" : game.tooth ? "Upper catch / 1 of 2 locked" : "Lower catch / 0 of 2 locked";
      el("percent").textContent = slider.value + "%";
      el("instruments").hidden = !showControls;
      el("live").hidden = !choosing && !(paused && mode === "practice");
      el("practice").hidden = !choosing && !(mode === "live" && (paused || lost));
      el("walk").hidden = !showControls || !game.pinned.length || paused;
      el("pin").hidden = !showControls || x >= 310 || paused;
      el("arm").hidden = !showControls || x <= 730 || paused;
      el("pause").hidden = !showControls;
      el("reset").hidden = !showControls || !paused;
      if (!showControls) el("manual").hidden = true;
      el("walk").textContent =
        target === 250 ? "Walk to lift" : "Walk to valve";
      el("pause").textContent = paused ? "Resume" : "Pause";
      el("manual").hidden = mode !== "practice" || !showControls;
      el("mode").textContent =
        mode === "practice"
          ? "PRACTICE · SIMULATED"
          : mode === "live"
            ? "LIVE · CAMERA"
            : "Camera off";
      const message =
        mode === "choose"
          ? "Leave your exhale turning the valve, then raise the press with your next inhale."
          : paused
            ? "Paused."
            : lost
              ? "Waiting for fresh chest samples."
              : mode === "practice" && !game.calibrated ? "Recording the practice loop. Pin the glow when it is ready." : game.status;
      if (el("msg").textContent !== message) el("msg").textContent = message;
      slider.disabled = game.running;
      (el("arm") as HTMLButtonElement).disabled =
        x < 730 || !game.pinned.length || paused || lost || game.tooth >= 2;
      (el("pin") as HTMLButtonElement).disabled =
        x > 310 || !game.latest.length || paused || lost;
      const c = el("plot") as HTMLCanvasElement,
        g = c.getContext("2d")!;
      g.clearRect(0, 0, c.width, c.height);
      const lo = game.tooth ? 0.5 : 0.2,
        hi = game.tooth ? 0.93 : 0.65;
      g.fillStyle = "#eee3bb";
      g.fillRect(0, 60 - hi * 52, 320, (hi - lo) * 52);
      g.strokeStyle = "#915b1c";
      g.setLineDash([]);
      g.strokeRect(0, 60 - game.z * 52, 320, 1);
      const history = game.running ? game.opening : game.lastOpening;
      g.beginPath();
      history.forEach((p, i) => {
        if (i) g.lineTo(p.t * 320, 60 - p.y * 52);
        else g.moveTo(p.t * 320, 60 - p.y * 52);
      });
      g.stroke();
      g.setLineDash([4, 3]);
      g.strokeStyle = "#138396";
      g.beginPath();
      for (let i = 0; i <= 160; i++) {
        const y =
          60 - 52 * sampleCurve(game.pinned, (i / 160 - game.delay) / 0.55);
        if (i) g.lineTo(i * 2, y);
        else g.moveTo(0, y);
      }
      g.stroke();
      g.setLineDash([]);
    },
  };
}
