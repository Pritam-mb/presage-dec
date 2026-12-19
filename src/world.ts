import { pose } from "./game.ts";
const repeat = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join("");
const r = (i: number) => Math.abs(Math.sin(i * 824.24 + 81) * 316.39) % 1;
function city(k: number) {
  return repeat(68, (i) => {
    const x = i * 22 - 15,
      y = 470 + k * 48 - r(i + k) * 100 - (70 * Math.abs(x - 700)) / 700;
    return `<g transform="translate(${x} ${y})"><path d="M0 400V0h32v400M5 0v-${r(i) * 100}h5v110"/><path stroke="white" opacity=".5" stroke-dasharray="2 6" stroke-width="12" d="M20 10v80"/></g>`;
  });
}
const truss = repeat(
  7,
  (i) =>
    `<path d="M${i * 50} 0l25 30 25-30" fill="none" stroke="#191b1c" stroke-width="5"/>`,
);
const deck = `<path d="M0 0h350M0 32h350" stroke="#18191a" stroke-width="7"/>${truss}<path stroke="#18191a" stroke-width="2" d="M0 -34h350"/>${repeat(8, (i) => `<path stroke="#18191a" stroke-width="3" d="M${i * 50} -37v37"/>`)}<path d="M0 3h350" stroke="white" stroke-dasharray="20 3"/>`;
export const bot = `<g stroke="#151617" stroke-width="4" fill="#fff">
<rect x="-30" y="-42" width="18" height="31" rx="4" fill="#383938"/>
<rect x="-17" y="-42" width="35" height="33" rx="9"/>
<path d="M0 -68l-7 -16"/><circle cx="-7" cy="-84" r="4"/>
<rect x="-25" y="-70" width="56" height="38" rx="14"/>
<rect x="-13" y="-62" width="42" height="23" rx="10" fill="#151617"/>
<path stroke="#fff" stroke-linecap="round" d="M0 -54v6m16 -6v6"/>
<circle cx="-13" cy="-23" r="7"/><path d="M2 -25h9"/>
<g id="feet"><circle cx="-10" cy="-8" r="8" fill="#222"/><circle cx="12" cy="-8" r="8" fill="#222"/></g></g>`;
export const foundryBackdrop = `<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#fafaf8"/><stop offset=".55" stop-color="#dedfdb"/><stop offset="1" stop-color="white"/></linearGradient>
<linearGradient id="fog" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<pattern id="lines" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v7" stroke="#fff" stroke-opacity=".22" stroke-width="2"/></pattern>
<pattern id="hazard" width="18" height="18" patternTransform="rotate(40)" patternUnits="userSpaceOnUse"><rect width="9" height="18" fill="#fff"/></pattern>
<g id="gear">${repeat(22, (i) => `<rect x="-6" y="-100" width="12" height="17" transform="rotate(${(i * 360) / 22})"/>`)}<circle r="81" stroke="currentColor" stroke-width="17" fill="none"/>${repeat(8, (i) => `<rect x="-6" width="12" height="80" transform="rotate(${i * 45})"/>`)}<circle r="24"/></g>
</defs>
<rect width="1400" height="660" fill="url(#sky)"/>
<circle cx="911" cy="255" r="177" fill="#fff" opacity=".87"/>
<g fill="#c6c7c4">${city(0)}</g>
<g fill="#a1a3a0">${city(1)}</g>
<g fill="#797b79"><use href="#gear" x="90" y="474"/><use href="#gear" transform="translate(1240 387) scale(1.4)"/></g>
<rect y="230" width="1400" height="450" fill="url(#fog)"/>
<g stroke="#616361" fill="none"><path d="M-20 195Q220 550 510 320M-20 222Q220 550 510 320M1000 270Q1180 490 1430 145M1000 270Q1180 490 1430 180"/>
<g id="birds">${repeat(8, (i) => `<path transform="translate(${800 + r(i) * 222} ${120 + r(i + 2) * 110}) scale(${0.4 + r(i)})" d="M-9 -4Q-3 -4 0 1Q3 -5 10 -6" stroke-width="1.7"/>`)}</g></g>
`;
export const scene = `<svg viewBox="0 0 1400 660" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-label="A courier, hinged bridge and overhead counterweight">
${foundryBackdrop}
<g fill="#191b1c">
<path d="M1155 422V0h19v422m35 0V0h10v422M680 45h720v15H680zM680 0h720v7H680z"/>
<path d="M680 5${"l30 42 30-42".repeat(12)}M1167 53${"l45 30-45 30".repeat(6)}M980 56l180 146M1220 150l180-100" stroke="#191b1c" stroke-width="5" fill="none"/>
<path d="M1170 50Q1280 280 1420 50M1170 50Q1280 330 1420 50M900 55Q1050 198 1160 55" stroke="#191b1c" stroke-width="2" fill="none"/>
<path d="M690 42h29v115h-29z"/><circle cx="704" cy="56" r="22"/><circle cx="704" cy="56" r="14" fill="url(#lines)" stroke="white"/>
<g id="weight"><path d="M697 139h14v52h-14z"/><rect x="654" y="172" width="100" height="76" rx="7"/><rect x="658" y="230" width="92" height="12" fill="url(#hazard)"/><path stroke="white" fill="none" stroke-width="3" d="M691 194l13 11 13-11m-26 10 13 11 13-11"/></g>
<g id="pin"><rect x="661" y="147" width="62" height="10" rx="3" stroke="white"/><circle cx="663" cy="152" r="10" stroke="white"/></g>
<g id="target" fill="none" stroke="#181818"><circle cx="663" cy="152" r="23" stroke-dasharray="3 3"/><path d="M638 152h-42"/></g>
<g id="ghost" opacity=".16"><rect x="654" y="172" width="100" height="76" rx="7"/></g>
<g transform="translate(350 450)"><g id="left">${deck}</g></g><g transform="translate(1050 450) scale(-1 1)"><g id="right">${deck}</g></g>
${[0, 1]
  .map(
    (i) => `<g transform="translate(${i * 1400} 450) scale(${1 - 2 * i} 1)">
<path d="M0 -7h420v25l-45 5-114 175v90H0z"/><path d="M0 24h361L242 205H0z" fill="url(#lines)"/>
<path d="M0 6h418" stroke="white" stroke-width="2"/><rect x="318" y="-5" width="97" height="9" fill="url(#hazard)"/>
<path d="M0 -62h245v56M0 -40h245" fill="none" stroke="#171819" stroke-width="4"/>${repeat(6, (i) => `<rect x="${i * 47}" y="-67" width="6" height="65"/>`)}
<circle cx="350" r="14" stroke="white"/><circle cx="350" r="5" fill="white"/>
<g fill="#333" color="#333"><use href="#gear" transform="translate(80 139) scale(1.45)"/><use href="#gear" transform="translate(278 70) scale(.54)"/></g></g>`,
  )
  .join("")}
<path d="M1116 445V324h4v121M1120 324l55 16-55 16"/>
<g id="robot">${bot}</g></g>
<g id="dust">${repeat(55, (i) => `<circle cx="${r(i) * 1400}" cy="${r(i + 12) * 655}" r="${0.5 + r(i + 3) * 2}" fill="white"/>`)}</g>
</svg>`;
const attr = (id: string, value: string) =>
  document.getElementById(id)!.setAttribute("transform", value);
export function draw(t: number, locked: boolean, motion: boolean, ms: number) {
  const p = pose(t, locked);
  attr("weight", "translate(0 " + p.drop + ")");
  attr("ghost", "translate(0 " + pose(t, false).drop + ")");
  attr("pin", "translate(" + p.pin + ")");
  for (const id of ["left", "right"]) attr(id, "rotate(" + p.angle + ")");
  attr(
    "robot",
    "translate(" +
      p.x +
      " " +
      (443 - (motion ? Math.abs(Math.sin(p.x / 10)) * 4 : 0)) +
      ")",
  );
  attr("birds", "translate(" + (motion ? Math.sin(ms / 7000) * 30 : 0) + ")");
  attr("dust", "translate(0 " + (motion ? Math.sin(ms / 3300) * 22 : 0) + ")");
  document.getElementById("target")!.style.opacity =
    t === 0 && !locked ? "1" : "0";
  document.getElementById("ghost")!.style.opacity = locked ? ".18" : "0";
}

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  kind: "dust" | "steam" | "cyan" | "amber";
};
const particles: Particle[] = Array.from({ length: 56 }, (_, i) => ({
  x: (i * 97) % 1400,
  y: (i * 53) % 700,
  vx: ((i % 7) - 3) * 4,
  vy: -6 - (i % 5) * 4,
  r: 1 + (i % 3) * 0.9,
  a: 0.16 + (i % 4) * 0.08,
  kind: i % 9 === 0 ? "steam" : "dust",
}));

export function drawAtmosphere(
  canvas: HTMLCanvasElement,
  dt: number,
  direction: number,
  rescued: boolean,
  motion: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (
    canvas.width !== canvas.clientWidth ||
    canvas.height !== canvas.clientHeight
  ) {
    canvas.width = Math.max(1, canvas.clientWidth);
    canvas.height = Math.max(1, canvas.clientHeight);
  }
  const w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (!motion) return;
  const s = Math.min(dt, 50) / 1000;
  const flow = direction < 0 ? -1.8 : direction > 0 ? 1.2 : 0.45;
  for (const p of particles) {
    p.x = (p.x + p.vx * s * flow + 1400) % 1400;
    p.y = (p.y + p.vy * s * (direction < 0 ? -1.5 : 1) + 700) % 700;
    const sx = (p.x / 1400) * w;
    const sy = (p.y / 700) * h;
    ctx.beginPath();
    if (direction < 0) {
      ctx.fillStyle = `rgba(69, 196, 207, ${p.a * 1.4})`;
      ctx.fillRect(sx, sy, 14, 1.5);
    } else if (rescued) {
      ctx.fillStyle = `rgba(212, 154, 69, ${p.a * 1.3})`;
      ctx.arc(sx, sy, p.r * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "steam") {
      ctx.fillStyle = `rgba(255, 255, 255, ${p.a * 0.55})`;
      ctx.arc(sx, sy, p.r * 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255, 255, 255, ${p.a})`;
      ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
