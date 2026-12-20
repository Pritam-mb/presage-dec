import { scene } from "./world.ts";
import { pose } from "./game.ts";
import { stations } from "./adventure.ts";
import type { WorldFrameInput } from "./three/world3d.ts";

function illustration(prefix: string) {
  return scene
    .replace(/id="([^"]+)"/g, 'id="' + prefix + '-$1"')
    .replace(/(href="|url\()#/g, "$1#" + prefix + "-");
}
const worldX = (x: number) => 80 + x * 1.15;
export class PaperFoundry {
  private svg: SVGSVGElement;
  constructor(private stage: HTMLElement) {
    stage.insertAdjacentHTML("afterbegin", illustration("paper"));
    this.svg = stage.querySelector("svg")!;
    this.svg.classList.add("paper-scene");
    this.svg.setAttribute(
      "aria-label",
      "Illustrated foundry, courier and workshop mechanisms",
    );
    this.svg.querySelector("#paper-dust")!.insertAdjacentHTML(
      "beforebegin",
      `
    <g id="paper-machinery" fill="#212322" stroke="#212322">
      <g transform="translate(368 418)"><path d="M-12 28h24l-5-26H-7z"/><use id="paper-wheel" href="#paper-gear"/></g>
      <g transform="translate(563 422)"><rect x="-25" y="-22" width="50" height="43" rx="4"/><path d="M-17 0h10l9-12 7 17 9-7" fill="none" stroke="white"/></g>
      <path d="M935 442V218h100v224" fill="none" stroke-width="6"/>
      <g id="paper-press"><rect x="947" y="215" width="78" height="36" rx="4"/><rect x="950" y="241" width="72" height="7" fill="url(#paper-hazard)"/></g>
      <g id="paper-lift"><path d="M930 440h105v12H930z"/><path d="M935 439v-22m95 22v-22" stroke-width="4"/></g>
      <g id="paper-worker"><use href="#paper-robot-shape"/></g>
    </g><g id="paper-double" opacity=".45"><use href="#paper-robot-shape"/></g>`,
    );
    const robot = this.svg.querySelector("#paper-robot")!;
    const shape = robot.cloneNode(true) as SVGElement;
    shape.id = "paper-robot-shape";
    shape.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    this.svg.querySelector("defs")!.append(shape);
  }
  dispose() {
    this.svg.remove();
  }
  projectStation(i: number) {
    return {
      x: (worldX(stations[i]) * this.stage.clientWidth) / 1400,
      y: this.stage.clientHeight * 0.56,
    };
  }
  render(s: WorldFrameInput) {
    const get = (name: string) =>
      this.svg.querySelector<SVGElement>("#paper-" + name)!;
    const tr = (name: string, value: string) =>
      get(name).setAttribute("transform", value);
    const p = pose(s.time, s.act > 1 || s.repair === 0);
    tr("left", `rotate(${p.angle})`);
    tr("right", `rotate(${p.angle})`);
    tr("pin", `translate(${p.pin})`);
    tr("weight", `translate(0 ${p.drop})`);
    get("target").style.display = get("ghost").style.display = "none";
    get("machinery").style.display = s.act > 1 ? "" : "none";
    tr("wheel", `rotate(${s.valve ? s.time * 300 : 0}) scale(.27)`);
    tr("press", `translate(0 ${s.press * 118})`);
    tr("lift", `translate(0 ${-112 * s.lift})`);
    tr(
      "robot",
      `translate(${worldX(s.robotX)} ${442 - s.jumpY * 0.4 - (s.local ? s.lift * 112 : s.raised ? 56 : 0)}) scale(${s.facing * 0.82} .82)`,
    );
    get("double").style.display = s.showEcho && s.echo ? "" : "none";
    if (s.echo)
      tr("double", `translate(${worldX(s.echo.x) - 24} 442) scale(.82)`);
    tr(
      "worker",
      `translate(${s.gate ? 1230 : 1020} ${s.act === 2 ? 437 - s.lift * 112 : 385}) scale(.52)`,
    );
  }
}
export function paperEnding(
  container: HTMLElement,
  t: number,
  rescued: boolean,
) {
  if (!container.firstElementChild)
    container.innerHTML = [0, 1, 2]
      .map((i) => illustration("ending" + i))
      .join("");
  for (let i = 0; i < 3; i++) {
    const get = (id: string) =>
      container.querySelector("#ending" + i + "-" + id)!;
    const p = pose(t, i > 0);
    for (const id of ["left", "right"])
      get(id).setAttribute("transform", `rotate(${p.angle})`);
    get("weight").setAttribute("transform", `translate(0 ${p.drop})`);
    get("robot").setAttribute("transform", `translate(${p.x} 442)`);
    if (!get("robot").nextElementSibling) {
      get("robot").insertAdjacentHTML(
        "afterend",
        '<use class="ending-worker" href="#ending' + i + '-robot"/>',
      );
    }
    const worker = get("robot").nextElementSibling!;
    worker.setAttribute(
      "transform",
      `translate(${(i === 2 && rescued ? 970 + 180 * t : 1170) - p.x * 0.6} 177) scale(.6)`,
    );
  }
}
