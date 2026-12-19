import { HallClock, type HallSample } from "./hall-clock.ts";
import { bot, foundryBackdrop } from "./world.ts";
import type { Signal } from "./signal.ts";
import type { Sound } from "./audio.ts";
const el = (id: string) => document.getElementById(id)!;
export function installCrusher(
  camera: () => void,
  keyboard: () => void,
  enterLift: () => boolean,
  sound: Sound,
  signal: Signal,
) {
  let game = new HallClock(),
    active = false,
    liveMode = false,
    walking = false,
    manual = 0,
    filtered = 0;
  let recording = false,
    tape: HallSample[] = [],
    trace: { b: number; t: number; rewind: boolean }[] = [],
    since = 0,
    breaths = 0,
    inhaling = false;
  let onsets: number[] = [];
  let lastReset = 0,
    flash = 0,
    previousSpeed = 0,
    rewinds = 0,
    usedCamera = false;
  const keys = new Set<string>();
  // Namespace the reused artwork so each room owns its SVG paint references.
  const backdrop = foundryBackdrop.replace(/id="([^"]+)"/g, 'id="hall-bg-$1"').replace(/(href="|url\()#/g, '$1#hall-bg-');
  el("crusher-track").insertAdjacentHTML("afterbegin", '<svg class="hall-skyline" viewBox="0 0 1400 660" preserveAspectRatio="none" aria-hidden="true">'+backdrop+'</svg>');
  const sprite =
    '<svg viewBox="-34 -90 70 93" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
    bot.replace('id="feet"', "") +
    "</svg>";
  el("crusher-robot").innerHTML = el("hall-echo").innerHTML = sprite;
  const graph = el("hall-graph") as HTMLCanvasElement;
  function hint(s: string) {
    if (el("crusher-hint").textContent !== s)
      el("crusher-hint").textContent = s;
  }
  function clean() {
    keys.clear();
    walking = false;
    manual = filtered = 0;
    inhaling = recording = false;
    sound.hallMusic(0);
  }
  function renderCard() {
    const c = el("hall-card") as HTMLCanvasElement,
      g = c.getContext("2d")!;
    g.fillStyle = "#162725";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#ecdfbd";
    g.font = "24px serif";
    g.fillText("One Breath Back · Press Hall rescued", 20, 36);
    g.font = "14px monospace";
    g.fillText(
      Math.round(game.elapsed) +
        " s   " +
        (usedCamera ? breaths + " measured cycles" : "Keyboard run") +
        "   " +
        game.rewindSeconds.toFixed(1) +
        " s rewinding",
      20,
      65,
    );
    g.fillText(
      Math.round(game.spent) +
        " air spent   " +
        game.echoes +
        " Echoes   " +
        game.resets +
        " retries",
      20,
      90,
    );
    g.fillText(
      [
        "Rescued",
        ...(rewinds <= 1 && !game.resets ? ["Clean rewind"] : []),
        ...(usedCamera && breaths > 0 && breaths < 20
          ? ["Under 20 cycles"]
          : []),
      ].join("  /  "),
      20,
      115,
    );
    paint(
      g,
      trace.map((p) => p.b),
      130,
      65,
      c.width,
      "#b8eed6",
      true,
    );
    const maxTick = trace.reduce((max, p) => Math.max(max, p.t), 1);
    g.beginPath();
    trace.forEach((sample, i) => {
      const x = (i * c.width) / Math.max(1, trace.length - 1),
        y = 195 - (60 * sample.t) / maxTick;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.strokeStyle = "#ebb882";
    g.stroke();
    g.font = "11px monospace";
    g.fillStyle = "#ecdfbd";
    g.fillText("Mint: input   Gold: room clock   Shading: rewind", 16, 207);
    c.hidden = false;
    el("hall-export").hidden = false;
  }
  function paint(
    g: CanvasRenderingContext2D,
    values: number[],
    y: number,
    h: number,
    w: number,
    color: string,
    shade = false,
  ) {
    if (!values.length) return;
    g.beginPath();
    values.forEach((v, i) => {
      const x = (i * w) / Math.max(1, values.length - 1);
      if (shade && trace[i]?.rewind) {
        g.fillStyle = "#634c4e";
        g.fillRect(x, y, Math.max(1, w / values.length), h);
      }
      const py = y + h * (0.5 - 0.45 * v);
      if (i) g.lineTo(x, py);
      else g.moveTo(x, py);
    });
    g.strokeStyle = color;
    g.stroke();
  }
  el("hall-export").onclick = () => {
    const a = document.createElement("a");
    a.download = "one-breath-back.png";
    a.href = (el("hall-card") as HTMLCanvasElement).toDataURL();
    a.click();
  };
  el("rooms-start").onclick = () => {
    active = true;
    game = new HallClock();
    clean();
    tape = [];
    trace = [];
    onsets = [];
    since = breaths = lastReset = rewinds = previousSpeed = 0;
    usedCamera = false;
    el("landing").hidden = true;
    el("crusher-room").hidden = false;
    for (const id of ["hall-card", "hall-export", "crusher-next"])
      el(id).hidden = true;
  };
  el("crusher-camera").onclick = () => {
    clean();
    if (liveMode) keyboard();
    else camera();
  };
  el("crusher-exit").onclick = () => {
    clean();
    active = false;
    keyboard();
    el("crusher-room").hidden = true;
    el("landing").hidden = false;
    el("rooms-start").focus();
  };
  el("crusher-next").onclick = () => {
    if (game.won && enterLift()) {
      clean();
      active = false;
      el("crusher-room").hidden = true;
    }
  };
  el("crusher-reset").onclick = () => {
    if (!game.won) {
      game.retry();
      clean();
    }
  };
  el("crusher-dial").onclick = () => (manual = 1);
  el("hall-back").onclick = () => (manual = -1);
  el("crusher-park").onclick = () => (manual = 0);
  el("crusher-walk").onclick = () => (walking = !walking);
  function record() {
    if (!game.won && active) {
      tape = [];
      recording = true;
    }
  }
  const rec = el("hall-record");
  rec.onpointerdown = (e) => {
    rec.setPointerCapture(e.pointerId);
    record();
  };
  rec.onlostpointercapture = () => (recording = false);
  function drop() {
    if (tape.some((p) => p.valve)) {
      recording = false;
      game.drop(tape);
      sound.play("latch");
    }
  }
  el("hall-drop").onclick = drop;
  window.addEventListener("keydown", (e) => {
    if (!active || document.querySelector("dialog[open]")) return;
    const k = e.key.toLowerCase();
    if (!["arrowleft", "arrowright", " ", "a", "d", "f", "g", "r"].includes(k))
      return;
    if (
      k === " " &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(":focus-visible")
    )
      return;
    e.preventDefault();
    keys.add(k);
    if (!e.repeat) {
      if (k === "f") record();
      if (k === "g") drop();
      if (k === "r") el("crusher-reset").click();
      if (k === " ") manual = 0;
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.key.toLowerCase());
    if (e.key.toLowerCase() === "f") recording = false;
  });
  window.addEventListener("blur", clean);
  return {
    get active() {
      return active;
    },
    frame(ms: number, live: boolean, ready: boolean) {
      liveMode = live;
      const dt = ms / 1000,
        paused = !document.hasFocus() || (live && !ready);
      let b = 0;
      if (!paused && live) {
        const end = signal.points.at(-1),
          start = end && signal.points.find((p) => p.t >= end.t - 240);
        if (
          end &&
          start &&
          end.t - start.t >= 130 &&
          Date.now() - end.t < 400 &&
          signal.marks.length === 2
        ) {
          const slope = ((end.y - start.y) * 700) / (end.t - start.t);
          const reference = signal.marks[slope * signal.marks[0] > 0 ? 0 : 1];
          b = Math.max(-1, Math.min(1, -slope / reference));
        }
        if (Math.abs(b) < 0.15) b = 0;
      } else if (!paused)
        b = keys.has(" ")
          ? 0
          : keys.has("arrowleft")
            ? -1
            : keys.has("arrowright")
              ? 0.5
              : manual > 0
                ? 0.5
                : manual;
      filtered = paused
        ? 0
        : live
          ? filtered + (b - filtered) * (1 - Math.exp(-dt / 0.15))
          : b;
      const speed =
        Math.abs(filtered) < 0.03 ? 0 : filtered * (filtered < 0 ? 4 : 2);
      if (!paused && !game.won) {
        usedCamera ||= live;
        if (live && filtered < -0.15) inhaling = true;
        if (live && filtered > 0.15 && inhaling) {
          breaths++;
          onsets.push(game.elapsed);
          inhaling = false;
        }
        if (speed < 0 && previousSpeed >= 0) rewinds++;
        previousSpeed = speed;
        game.advance(
          dt,
          speed,
          Number(walking || keys.has("d")) - Number(keys.has("a")),
          () => {
            if (recording && tape.length < 1200)
              tape.push({
                x: game.state.x,
                signal: b,
                valve: Math.abs(game.state.x - 69) < 6,
              });
          },
        );
        since += dt;
        if (since >= 0.1) {
          trace.push({ b, t: game.state.tick, rewind: speed < 0 });
          since = 0;
        }
        if (game.won) {
          clean();
          renderCard();
          sound.play("finish");
          el("crusher-next").hidden = false;
        }
      }
      if (game.resets !== lastReset) {
        lastReset = game.resets;
        flash = 0.5;
        tape = [];
        clean();
      }
      flash = Math.max(0, flash - dt);
      sound.hallMusic(paused || game.won ? 0 : Math.sign(speed));
      const s = game.state,
        echo = game.echo;
      el("crusher-room").dataset.lost = String(paused);
      el("crusher-track").style.backgroundColor = flash
        ? "#ffe0ae"
        : "hsl(42 30% " + (85 - 12 * Math.abs(filtered)) + "%)";
      onsets = onsets.filter((t) => game.elapsed - t <= 15);
      const periods = onsets.slice(1).map((t, i) => t - onsets[i]);
      const mean =
        periods.reduce((a, b) => a + b, 0) / Math.max(1, periods.length);
      const variance =
        periods.reduce((sum, t) => sum + (t - mean) ** 2, 0) /
        Math.max(1, periods.length);
      const wobble = Math.min(2, Math.sqrt(variance));
      el("hall-lamp").style.opacity = String(0.3 + 0.7 * Math.abs(filtered));
      el("hall-steam").style.transform =
        "translateY(" +
        (-10 * Math.sin(s.tick / 40) - 15 * Math.abs(filtered)) +
        "px)";
      el("hall-steam").style.opacity = String(0.2 + 0.5 * Math.abs(filtered));
      el("hall-lamp").style.transform =
        "translateX(" + wobble * Math.sin(s.tick * 0.6) + "px)";
      el("crusher-head").style.bottom = game.press * 76 + "%";
      el("crusher-robot").style.left = s.x + "%";
      el("crusher-robot").style.bottom = s.lift * 32 - s.fall * 24 + "%";
      el("hall-echo").hidden = !echo;
      if (echo) el("hall-echo").style.left = echo.x + "%";
      el("hall-platform").style.bottom = s.lift * 32 + "%";
      el("crusher-camera").textContent = live ? "Stop camera" : "Use breath";
      for (const id of ["crusher-dial", "crusher-park", "hall-back"])
        el(id).hidden = live || game.won;
      el("hall-air").setAttribute("value", String(game.air));
      el("crusher-status").textContent =
        (live ? "Camera" : "Keyboard") +
        " · " +
        speed.toFixed(1) +
        "× · Air " +
        Math.ceil(game.air) +
        " · Pressure " +
        Math.floor(s.tick / 108) +
        "%";
      hint(
        game.won
          ? "Lift reached. Save your run or continue the rescue."
          : paused
            ? "Paused. Restore the signal or return focus."
            : s.fall
              ? "Caught! Rewind until the courier is back on the floor."
              : recording
                ? "Recording. Stay at the valve while time advances, then release and drop the Echo."
                : echo
                  ? "Your Echo holds the valve when its recorded pose reaches it. Walk onto the lift and advance."
                  : game.reachedValve
                    ? "Stand on VALVE. Hold F while time advances, release, then G to drop your Echo."
                    : "Cross to the valve. A/D walk as time advances. Inhale rewinds mistakes; exhale moves the room forward.",
      );
      const g = graph.getContext("2d")!;
      g.clearRect(0, 0, graph.width, graph.height);
      paint(
        g,
        trace.slice(-100).map((p) => p.b),
        0,
        22,
        graph.width,
        "#215b54",
      );
      if (s.echo.length)
        paint(
          g,
          s.echo.map((p) => p.signal),
          24,
          18,
          graph.width,
          "#965734",
        );
    },
  };
}
