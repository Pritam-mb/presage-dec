type V = [number, number, number];
type Face = { vertices: V[]; color: string };
export function inspectModel(
  canvas: HTMLCanvasElement,
  part: number,
  time: number,
  angle: number,
  tilt: number,
  zoom: number,
  opened: boolean,
  crossedWiring = false,
) {
  const ctx = canvas.getContext("2d")!;
  const faces: Face[] = [];
  function prism(a: V[], b: V[], color: string) {
    faces.push({ vertices: a, color }, { vertices: b, color });
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      faces.push({ vertices: [a[i], a[j], b[j], b[i]], color });
    }
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
  ) {
    const ring: V[] = [
      [x, y, z],
      [x + w, y, z],
      [x + w, y + h, z],
      [x, y + h, z],
    ];
    prism(
      ring,
      ring.map(([a, b, c]) => [a, b, c + d]),
      col,
    );
  }
  function wheel(
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    col: string,
    teeth = false,
  ) {
    const ring: V[] = Array.from({ length: 48 }, (_, i) => {
      const a = (i * Math.PI) / 24 + (teeth ? time : 0),
        radius = r * (teeth && i % 4 < 2 ? 0.84 : 1);
      return [x + Math.cos(a) * radius, y + Math.sin(a) * radius, z];
    });
    prism(
      ring,
      ring.map(([a, b, c]) => [a, b, c + d]),
      col,
    );
  }
  block(-57, 35, -29, 114, 10, 58, "#3e4346");
  if (part === 0) {
    for (const x of [-44, 24]) block(x, -10, -12, 18, 45, 25, "#596063");
    block(-55 - time * 12, -14, -6, 112, 12, 12, "#d4a65a");
    if (time < 0.12) block(35, -23, -10, 5, 26, 18, "#45c4cf");
  } else if (part === 1) {
    wheel(-19, 0, -14, 35, 16, "#c99b52", true);
    wheel(27, 9, -12, time >= 0.5 ? 18 : 22, 14, time >= 0.5 ? "#c96249" : "#788084", true);
    wheel(-19, 0, 2, 8, 9, "#34393b");
  } else if (part === 2) {
    for (let i = 0; i < 7; i++) {
      const x = -18 + i * 6;
      const frayed = time >= 0.66 && i % 2;
      block(x, -38, -2, 4, frayed ? 35 + i : 73, 5, frayed ? "#c96249" : "#b88f56");
    }
    block(-35, 15, -10, 70, 18, 20, "#596063");
  } else {
    for (const x of [-33, 20]) {
      block(x, -30, -13, 11, 64, 15, "#c99b52");
      wheel(x + 5, -21, 2, 9, 8, "#6a7175");
    }
    // The rear copper strap identifies the bus connected to the outside vent.
    block(crossedWiring ? -30 : 19, -32, -24, 8, 57, 9, "#d49a45");
    block(crossedWiring ? -30 : 19, 19, -39, 8, 7, 23, "#d49a45");
    block(-25, -9, -6, 48, 7, 8, "#45c4cf");
  }
  if (!opened) {
    block(-54, -43, 20, 108, 76, 5, "#4a5054");
  } else {
    block(-54, -84, 34, 108, 18, 5, "#363b3e");
  }
  function project([x, y, z]: V) {
    const u = x * Math.cos(angle) + z * Math.sin(angle),
      v = -x * Math.sin(angle) + z * Math.cos(angle);
    const depth = v * Math.cos(tilt) - y * Math.sin(tilt),
      s = (zoom * 460) / (390 - depth);
    return {
      x: canvas.width / 2 + u * s,
      y: canvas.height / 2 + (y * Math.cos(tilt) + v * Math.sin(tilt)) * s,
      z: depth,
    };
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const polygons = faces.map((f) => ({
    points: f.vertices.map(project),
    color: f.color,
  }));
  const depth = (p: (typeof polygons)[number]) =>
    p.points.reduce((n, v) => n + v.z, 0) / p.points.length;
  polygons.sort((a, b) => depth(a) - depth(b));
  for (const f of polygons) {
    ctx.beginPath();
    f.points.forEach((p, i) =>
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y),
    );
    ctx.closePath();
    ctx.fillStyle = f.color;
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = "#344648";
    ctx.stroke();
  }
}
