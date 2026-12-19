import * as T from "three";
import type { WorldFrameInput } from "./world3d.ts";

// Batch identical architectural details. Only the lift, press and flywheel have local transforms.
export function works(scene: T.Scene) {
  const iron = new T.MeshStandardMaterial({
    color: 0x243139,
    metalness: 0.65,
    roughness: 0.48,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0x898781,
    metalness: 0.8,
    roughness: 0.45,
  });
  const amber = new T.MeshStandardMaterial({
    color: 0xd78c29,
    metalness: 0.58,
    roughness: 0.36,
  });
  const light = new T.MeshBasicMaterial({ color: 0xffcd78 });
  const blue = new T.MeshBasicMaterial({ color: 0x5deafa });
  const cube = new T.BoxGeometry();
  const batch = (
    parent: T.Object3D,
    mat: T.Material,
    count: number,
    place: (i: number) => number[],
  ) => {
    const mesh = new T.InstancedMesh(cube, mat, count);
    const o = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, y, z, w, h, d, a = 0] = place(i);
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.z = a;
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    parent.add(mesh);
  };
  const box = (p: T.Object3D, m: T.Material, ...v: number[]) =>
    batch(p, m, 1, () => v);
  // A separate service catwalk stays connected even when the freight bridge breaks.
  batch(scene, iron, 40, (i) => [i * 0.75 - 14, -0.14, 1.97, 0.735, 0.27, 2.4]);
  batch(scene, edge, 80, (i) => [
    i * 0.375 - 14,
    -0.015,
    3.04,
    0.32,
    0.045,
    0.15,
  ]);
  batch(scene, amber, 40, (i) => [
    i * 0.75 - 14,
    -0.22,
    3.18,
    0.38,
    0.13,
    0.04,
    0.38,
  ]);
  batch(scene, iron, 32, (i) => [
    i - 14,
    -0.78,
    3,
    1.62,
    0.14,
    0.16,
    i % 2 ? 0.9 : -0.9,
  ]);
  batch(scene, edge, 31, (i) => [i - 14, -0.46, 3.08, 0.12, 0.12, 0.08]);
  box(scene, iron, 0, -1.42, 3, 34, 0.2, 0.24);
  batch(scene, light, 10, (i) => [i * 3 - 13, -1.4, 3.16, 1.1, 0.055, 0.05]);
  batch(scene, iron, 18, (i) => [
    i * 2 - 17,
    6.16,
    -1,
    2.5,
    0.13,
    0.2,
    i % 2 ? 0.6 : -0.6,
  ]);
  batch(scene, edge, 18, (i) => [i * 2 - 17, 5.44, -1, 2, 0.09, 0.14]);
  batch(scene, light, 9, (i) => [i * 4 - 16, 5.37, -1, 1.6, 0.06, 0.16]);
  batch(scene, edge, 12, (i) => [i * 3 - 17, 1, -7, 0.17, 20, 0.3]);
  batch(scene, light, 180, (i) => [
    (i % 30) * 1.25 - 17,
    Math.floor(i / 30) * 1.25 - 2,
    -11,
    0.15,
    0.38,
    0.1,
  ]);
  // Inspection pedestals cantilever off the service walkway.
  batch(scene, iron, 2, (i) => [
    i ? -1.09 : -2.17,
    -0.14,
    0.08,
    1.55,
    0.27,
    2.8,
  ]);
  batch(scene, edge, 2, (i) => [
    i ? -1.09 : -2.17,
    -1.56,
    -0.7,
    0.21,
    3.4,
    0.25,
  ]);
  batch(scene, iron, 8, (i) => [i * 4 - 14, 1.85, -4, 0.21, 14, 0.35]);
  for (let i = 0; i < 8; i++) {
    const x = i * 4 - 14;
    const cable = new T.QuadraticBezierCurve3(
      new T.Vector3(x, 6.5, -3.6),
      new T.Vector3(x + 2, 2.7 + (i % 3), -3.55),
      new T.Vector3(x + 4, 6.5, -3.6),
    );
    scene.add(new T.Mesh(new T.TubeGeometry(cable, 16, 0.041, 5), iron));
  }
  // Soft additive pools around the hanging lamps.
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d")!,
    glow = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, "rgba(255,255,255,.76)");
  glow.addColorStop(0.15, "rgba(255,255,255,.32)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  const halo = new T.SpriteMaterial({
    map: new T.CanvasTexture(c),
    color: 0xffbb5a,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const lamps = new T.Group();
  scene.add(lamps);
  for (let i = 0; i < 9; i++) {
    const bulb = new T.Sprite(halo);
    bulb.position.set(i * 4 - 16, 5.25, -0.75);
    bulb.scale.set(4, 2, 1);
    lamps.add(bulb);
  }
  const lift = new T.Group(),
    press = new T.Group(),
    shaft = new T.Group(),
    core = new T.Group(),
    gate = new T.Group();
  scene.add(shaft, core, gate);
  shaft.add(lift, press);
  shaft.position.x = (780 - 520) / 46;
  batch(shaft, edge, 2, (i) => [i ? 1.69 : -1.69, 2.7, 1.15, 0.15, 5.65, 0.31]);
  batch(shaft, blue, 2, (i) => [i ? 1.69 : -1.69, 2.7, 1.32, 0.05, 5.5, 0.04]);
  box(lift, amber, 0, -0.1, 2.24, 3.24, 0.2, 2.3);
  box(lift, blue, 0, -0.05, 3.4, 3.22, 0.06, 0.04);
  box(press, iron, 0, 0.38, 2.25, 3, 0.72, 1.88);
  batch(press, amber, 10, (i) => [
    i * 0.29 - 1.29,
    0.38,
    3.2,
    0.15,
    0.69,
    0.06,
    0.34,
  ]);
  batch(press, edge, 2, (i) => [i ? 0.8 : -0.8, 1.82, 2.3, 0.34, 2.2, 0.36]);
  core.position.set(0, 2, -2);
  for (const [radius, mat] of [
    [3.7, edge],
    [3.48, light],
    [2.75, amber],
    [2.35, iron],
    [1.5, blue],
    [0.88, light],
  ] as const) {
    const ring = new T.Mesh(
      new T.TorusGeometry(
        radius,
        mat === light || mat === blue ? 0.045 : 0.16,
        8,
        80,
      ),
      mat,
    );
    core.add(ring);
  }
  batch(core, light, 60, (i) => {
    const a = (i * Math.PI) / 30;
    return [
      3.18 * Math.cos(a),
      3.18 * Math.sin(a),
      0,
      i % 5 ? 0.16 : 0.42,
      0.048,
      0.07,
      a,
    ];
  });
  batch(core, edge, 8, (i) => {
    const a = (i * Math.PI) / 4;
    return [1.84 * Math.cos(a), 1.84 * Math.sin(a), -0.2, 1.96, 0.22, 0.27, a];
  });
  gate.position.set((940 - 520) / 46, 0, 1.4);
  batch(gate, amber, 2, (i) => [i ? 0.46 : -0.46, 0.9, 0, 0.085, 1.9, 0.1]);
  batch(gate, edge, 6, (i) => [0, i * 0.3 + 0.13, 0, 0.9, 0.075, 0.1]);
  box(gate, iron, 0, 1.54, 0.84, 3.5, 0.2, 2.7);
  return (s: WorldFrameInput) => {
    lamps.visible = !s.low;
    shaft.visible = s.act === 2;
    core.visible = gate.visible = s.act === 3;
    lift.position.y = s.lift * 2.45;
    press.position.y = 5.05 - s.press * 1.72;
    core.rotation.z = s.time * Math.PI * 2;
  };
}
