import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  CRATE_HALF,
  FACTORY_BOUNDS,
  LOOP_SECONDS,
  MEZZANINE,
  SPOTS,
  WALLS,
  sampleEcho,
  type FactorySnapshot,
} from "./factory-sim.ts";

export type FactoryTheme = "dark" | "bright";
export type FactoryCamMode = "follow" | "shoulder" | "blueprint";

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(bright: boolean) {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      // Cream architectural print floor (paper) vs dark charcoal steel (night shift)
      ctx.fillStyle = bright ? "#f2f1eb" : "#22272c";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = bright ? "#1d202226" : "#121619";
      ctx.lineWidth = bright ? 2 : 4;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.strokeStyle = bright ? "#1d202210" : "#2e353b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      // Subtle registration corner dots
      ctx.fillStyle = bright ? "#1d202235" : "#444d55";
      for (const [rx, ry] of [
        [12, 12],
        [w - 12, 12],
        [12, h - 12],
        [w - 12, h - 12],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, bright ? 2 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    14,
    10,
  );
}

function makeHazardTexture(repeatX = 3) {
  return makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = "#d99e26";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1b1e20";
      for (let i = -h; i < w + h; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i + 16 - h, h);
        ctx.lineTo(i - h, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let i = 0; i < 60; i++) {
        ctx.fillRect((i * 37) % w, (i * 53) % h, 4, 4);
      }
    },
    repeatX,
    1,
  );
}

function makeRivetedMetalTexture(base = "#3a4249") {
  return makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      for (let p = 16; p < w; p += 32) {
        ctx.beginPath();
        ctx.arc(p, 10, 2.5, 0, Math.PI * 2);
        ctx.arc(p, h - 10, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    2,
    2,
  );
}

function makeGaugeTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const cx = w / 2,
      cy = h / 2;
    ctx.fillStyle = "#efe9d8";
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#222528";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = "#d94534";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, -0.35, 0.55);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.8 + (i / 10) * Math.PI * 1.4;
      ctx.strokeStyle = i >= 7 ? "#b33022" : "#222";
      ctx.lineWidth = i % 2 === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80);
      ctx.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
      ctx.stroke();
    }
    ctx.fillStyle = "#222";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("STEAM", cx, cy + 52);
  });
}

function buildGear(radius: number, teeth: number, thickness: number, mat: T.Material) {
  const g = new T.Group();
  const rim = new T.Mesh(
    new T.TorusGeometry(radius, radius * 0.14, 10, 28),
    mat,
  );
  rim.castShadow = true;
  g.add(rim);
  const hub = new T.Mesh(
    new T.CylinderGeometry(radius * 0.25, radius * 0.25, thickness * 1.4, 16),
    mat,
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  for (let i = 0; i < 6; i++) {
    const spoke = new T.Mesh(
      new T.BoxGeometry(radius * 1.75, radius * 0.14, thickness * 0.7),
      mat,
    );
    spoke.rotation.z = (i * Math.PI) / 3;
    g.add(spoke);
  }
  const toothGeo = new T.BoxGeometry(radius * 0.19, radius * 0.26, thickness);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new T.Mesh(toothGeo, mat);
    t.position.set(
      Math.cos(a) * (radius + radius * 0.14),
      Math.sin(a) * (radius + radius * 0.14),
      0,
    );
    t.rotation.z = a - Math.PI / 2;
    g.add(t);
  }
  return g;
}

type CourierHandle = {
  root: T.Group;
  update: (
    x: number,
    y: number,
    z: number,
    yaw: number,
    walking: boolean,
    holding: boolean,
    ms: number,
    motion: boolean,
  ) => void;
};

let cachedGltf: Promise<T.Group> | undefined;
function makeCourierActor(tint: "player" | "cyan" | "amber" | "worker"): CourierHandle {
  const root = new T.Group();
  const ringMat = new T.MeshBasicMaterial({
    color:
      tint === "cyan"
        ? 0x45ebff
        : tint === "amber"
          ? 0xffbd4f
          : tint === "worker"
            ? 0xffc857
            : 0xffffff,
    transparent: true,
    opacity: tint === "player" ? 0.3 : 0.6,
    side: T.DoubleSide,
  });
  const baseRing = new T.Mesh(new T.RingGeometry(0.46, 0.62, 24), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  root.add(baseRing);

  const actor = new T.Group();
  root.add(actor);

  let animate: ((ms: number, walking: boolean, holding: boolean, motion: boolean) => void) | undefined;
  cachedGltf ??= new GLTFLoader()
    .loadAsync("./assets/courier.glb")
    .then((g) => g.scene);
  cachedGltf
    .then((scene) => {
      const rig = clone(scene);
      rig.scale.setScalar(0.96);
      rig.traverse((node) => {
        if (!(node instanceof T.Mesh)) return;
        node.castShadow = tint === "player" || tint === "worker";
        node.receiveShadow = true;
        const m = (node.material = node.material.clone()) as T.MeshStandardMaterial;
        if (tint === "cyan") {
          const dark = m.name === "Visor" || m.name === "Gunmetal";
          m.color.setHex(dark ? 0x062f3b : 0x3ae7ff);
          m.emissive.setHex(dark ? 0x02171e : 0x16a4bd);
          m.emissiveIntensity = 0.85;
          m.transparent = true;
          m.opacity = dark ? 0.72 : 0.56;
        } else if (tint === "amber") {
          const dark = m.name === "Visor" || m.name === "Gunmetal";
          m.color.setHex(dark ? 0x3b2406 : 0xffc052);
          m.emissive.setHex(dark ? 0x1a0e02 : 0xc97b14);
          m.emissiveIntensity = 0.8;
          m.transparent = true;
          m.opacity = dark ? 0.72 : 0.56;
        } else if (tint === "worker") {
          if (m.name !== "Visor" && m.name !== "Gunmetal") {
            m.color.setHex(0xe8ad38);
            m.emissive.setHex(0x4f3006);
          }
        }
        if (m.name === "Light") {
          m.emissive.setHex(tint === "amber" || tint === "worker" ? 0xffd06e : 0x6cfbff);
          m.emissiveIntensity = 1.4;
        }
      });
      actor.add(rig);

      const mixer = new T.AnimationMixer(rig);
      const swing = (name: string, a: number) =>
        new T.NumberKeyframeTrack(
          name + ".rotation[x]",
          [0, 0.14, 0.28, 0.42, 0.56],
          [0, a, 0, -a, 0],
        );
      const walk = mixer.clipAction(
        new T.AnimationClip("Stride", 0.56, [
          swing("ArmL", 0.72),
          swing("ArmR", -0.72),
          swing("BootL", -0.82),
          swing("BootR", 0.82),
        ]),
      );
      walk.play();
      const armL = rig.getObjectByName("ArmL");
      const armR = rig.getObjectByName("ArmR");
      const eyes = rig.getObjectByName("Eyes");
      animate = (ms, walking, holding, motion) => {
        walk.weight = motion && walking ? 1 : 0;
        mixer.setTime(ms / 1000);
        if (!walking && armL && armR) {
          if (tint === "worker") {
            const wave = Math.sin(ms * 0.009) * 0.45;
            armL.rotation.x = -2.2 + wave;
            armR.rotation.x = -2.2 - wave;
          } else if (holding) {
            armL.rotation.x = -1.15;
            armR.rotation.x = -1.15;
          } else {
            armL.rotation.x = 0;
            armR.rotation.x = 0;
          }
        }
        if (eyes) {
          eyes.scale.y = motion && ms % 4100 < 100 ? 0.15 : 1;
        }
        actor.position.y = motion
          ? walking
            ? Math.abs(Math.sin((ms * Math.PI) / 280)) * 0.1
            : 0.02 * Math.sin(ms * 0.004)
          : 0;
      };
    })
    .catch(() => {
      const body = new T.Mesh(
        new T.BoxGeometry(0.7, 0.9, 0.55),
        new T.MeshStandardMaterial({
          color: tint === "cyan" ? 0x3ae7ff : tint === "amber" ? 0xffc052 : 0xf2f0e8,
        }),
      );
      body.position.y = 0.55;
      actor.add(body);
    });

  return {
    root,
    update(x, y, z, yaw, walking, holding, ms, motion) {
      root.position.set(x, y, z);
      actor.rotation.y = yaw;
      if (tint === "player") {
        baseRing.scale.setScalar(holding ? 1.25 : 1 + Math.sin(ms * 0.006) * 0.05);
      } else if (tint !== "worker") {
        baseRing.scale.setScalar(1 + Math.sin(ms * 0.01) * 0.1);
      }
      animate?.(ms, walking, holding, motion);
    },
  };
}

function makeFloorConduit(points: [number, number][], mat: T.MeshStandardMaterial) {
  const g = new T.Group();
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const bar = new T.Mesh(new T.BoxGeometry(len, 0.12, 0.28), mat);
    bar.position.set((ax + bx) / 2, 0.06, (az + bz) / 2);
    bar.rotation.y = -Math.atan2(bz - az, bx - ax);
    bar.receiveShadow = true;
    g.add(bar);
  }
  return g;
}

type SteamPuff = {
  mesh: T.Mesh;
  origin: T.Vector3;
  age: number;
  life: number;
  vx: number;
  vz: number;
  valveOnly?: boolean;
};

export class Factory3D {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(40, 16 / 9, 0.2, 160);
  private clockMs = 0;
  private intro = 1;
  private theme: FactoryTheme = "dark";
  private camMode: FactoryCamMode = "follow";
  private resizeObs: ResizeObserver;

  // Theme-sensitive refs
  private hemi!: T.HemisphereLight;
  private sun!: T.DirectionalLight;
  private rim!: T.DirectionalLight;
  private floorMat!: T.MeshStandardMaterial;
  private darkFloorTex!: T.CanvasTexture;
  private brightFloorTex!: T.CanvasTexture;
  private northWallMat!: T.MeshStandardMaterial;
  private darkWallTex!: T.CanvasTexture;
  private brightWallTex!: T.CanvasTexture;
  private sideWallMat!: T.MeshStandardMaterial;
  private darkSideTex!: T.CanvasTexture;
  private brightSideTex!: T.CanvasTexture;
  private windowMat!: T.MeshBasicMaterial;
  private lampLights: T.PointLight[] = [];
  private lampCones: T.MeshBasicMaterial[] = [];
  private dustMat!: T.PointsMaterial;
  private stencilMats: { mat: T.MeshBasicMaterial; darkTex: T.CanvasTexture; brightTex: T.CanvasTexture }[] = [];

  // Actors & moving machinery
  private player: CourierHandle;
  private echoActors: { cyan: CourierHandle; amber: CourierHandle };
  private worker: CourierHandle;
  private crateMeshes: T.Group[] = [];
  private valveWheel!: T.Group;
  private platePad!: T.Mesh;
  private doorLeft!: T.Mesh;
  private doorRight!: T.Mesh;
  private doorLightMat!: T.MeshStandardMaterial;
  private pressHead!: T.Group;
  private pressHead2!: T.Group;
  private pressGlowMat!: T.MeshStandardMaterial;
  private breakerLever!: T.Group;
  private turbineCoils: T.Group[] = [];
  private trussGroup = new T.Group();
  private cageBars!: T.Group;
  private gaugeNeedle!: T.Mesh;
  private boilerFireLight!: T.PointLight;
  private fireboxMat!: T.MeshStandardMaterial;
  private flywheel!: T.Group;
  private pinion!: T.Group;
  private pulleyGear!: T.Group;
  private exhaustFan!: T.Group;
  private craneTrolley!: T.Group;
  private conveyorIngots: T.Mesh[] = [];
  private beacon!: T.Group;
  private recRing!: T.Mesh;
  private steamPipeMat!: T.MeshStandardMaterial;
  private plateConduitMat!: T.MeshStandardMaterial;
  private powerConduitMat!: T.MeshStandardMaterial;
  private coolantWheel!: T.Group;
  private coolantPipeMat!: T.MeshStandardMaterial;
  private energyPulses: { mesh: T.Mesh; path: [number, number][]; speed: number; t: number; kind: "steam" | "plate" | "power" }[] = [];
  private festoonMats: T.MeshBasicMaterial[] = [];
  private steamPuffs: SteamPuff[] = [];
  private sparks: { mesh: T.Mesh; vx: number; vy: number; vz: number; life: number }[] = [];
  private dustPoints!: T.Points;
  private lastPressLow = false;
  private lastBreakerOn = false;
  private camPos = new T.Vector3(-8, 17, 25);
  private camTarget = new T.Vector3(0, 0.7, 0);

  constructor(private host: HTMLElement) {
    this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.className = "factory-canvas";
    this.renderer.domElement.setAttribute("data-rig", "factory3d");
    host.append(this.renderer.domElement);

    this.scene.background = new T.Color(0x131a20);
    this.scene.fog = new T.FogExp2(0x131a20, 0.017);

    this.buildLights();
    this.buildArchitecture();
    this.buildMachinery();
    this.buildMezzanineAndLadders();
    this.buildProps();

    this.player = makeCourierActor("player");
    this.echoActors = {
      cyan: makeCourierActor("cyan"),
      amber: makeCourierActor("amber"),
    };
    this.echoActors.cyan.root.visible = false;
    this.echoActors.amber.root.visible = false;
    this.worker = makeCourierActor("worker");
    this.scene.add(
      this.player.root,
      this.echoActors.cyan.root,
      this.echoActors.amber.root,
      this.worker.root,
    );

    this.recRing = new T.Mesh(
      new T.RingGeometry(0.76, 0.92, 32),
      new T.MeshBasicMaterial({
        color: 0xff4b4b,
        transparent: true,
        opacity: 0.9,
        side: T.DoubleSide,
      }),
    );
    this.recRing.rotation.x = -Math.PI / 2;
    this.recRing.position.y = 0.06;
    this.recRing.visible = false;
    this.scene.add(this.recRing);

    this.beacon = new T.Group();
    const cone = new T.Mesh(
      new T.ConeGeometry(0.36, 0.68, 4),
      new T.MeshStandardMaterial({
        color: 0xffc657,
        emissive: 0xff9b1a,
        emissiveIntensity: 1.1,
        roughness: 0.25,
      }),
    );
    cone.rotation.x = Math.PI;
    this.beacon.add(cone);
    this.scene.add(this.beacon);

    this.setTheme("bright");
    this.resize();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(host);
  }

  setTheme(theme: FactoryTheme) {
    this.theme = theme;
    const bright = theme === "bright";
    const bg = bright ? 0xf2f1eb : 0x131a20;
    this.scene.background = new T.Color(bg);
    this.scene.fog = new T.FogExp2(bg, bright ? 0.01 : 0.017);
    this.renderer.toneMappingExposure = bright ? 1.04 : 1.15;

    this.hemi.color.setHex(bright ? 0xfafaf6 : 0xaad0e6);
    this.hemi.groundColor.setHex(bright ? 0xc2beb5 : 0x3f3126);
    this.hemi.intensity = bright ? 1.7 : 1.45;

    this.sun.color.setHex(bright ? 0xfff8ec : 0xd2ecfa);
    this.sun.intensity = bright ? 2.25 : 1.9;
    this.rim.intensity = bright ? 0.35 : 0.72;

    this.floorMat.map = bright ? this.brightFloorTex : this.darkFloorTex;
    this.floorMat.roughness = bright ? 0.88 : 0.64;
    this.floorMat.metalness = bright ? 0.06 : 0.52;
    this.floorMat.needsUpdate = true;

    this.northWallMat.map = bright ? this.brightWallTex : this.darkWallTex;
    this.northWallMat.needsUpdate = true;
    this.sideWallMat.map = bright ? this.brightSideTex : this.darkSideTex;
    this.sideWallMat.needsUpdate = true;

    this.windowMat.color.setHex(bright ? 0xffffff : 0x5c8b9c);
    this.lampLights.forEach((l) => {
      l.intensity = bright ? 1.5 : 15;
    });
    this.lampCones.forEach((m) => {
      m.opacity = bright ? 0 : 0.024;
    });
    this.dustMat.color.setHex(bright ? 0x45484a : 0xffe4b8);
    this.dustMat.opacity = bright ? 0.18 : 0.45;
    for (const s of this.stencilMats) {
      s.mat.map = bright ? s.brightTex : s.darkTex;
      s.mat.needsUpdate = true;
    }
    for (const m of this.festoonMats) {
      m.color.setHex(bright ? 0xc8a468 : 0xffcc6b);
    }
  }

  setCameraMode(mode: FactoryCamMode) {
    this.camMode = mode;
    this.trussGroup.visible = mode !== "blueprint";
    this.camera.fov = mode === "shoulder" ? 50 : mode === "follow" ? 44 : 38;
    this.camera.updateProjectionMatrix();
  }

  private resize() {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private buildLights() {
    this.hemi = new T.HemisphereLight(0xaad0e6, 0x3f3126, 1.45);
    this.scene.add(this.hemi);

    this.sun = new T.DirectionalLight(0xd2ecfa, 1.9);
    this.sun.position.set(-14, 26, 16);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -20;
    this.sun.shadow.camera.right = 20;
    this.sun.shadow.camera.top = 15;
    this.sun.shadow.camera.bottom = -15;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);

    this.rim = new T.DirectionalLight(0xffcf94, 0.72);
    this.rim.position.set(16, 12, 14);
    this.scene.add(this.rim);

    // Overhead industrial pendant lamps spanning the expanded 32×20m factory
    for (const [lx, lz, color] of [
      [-9.6, 4.4, 0xffc573],
      [-9.2, -5.2, 0xffcf82],
      [-1.0, 4.6, 0xffd185],
      [6.2, 1.6, 0xffbd63],
      [10.2, -5.2, 0x9ef0f0],
    ] as [number, number, number][]) {
      const lamp = new T.PointLight(color, 15, 19, 1.7);
      lamp.position.set(lx, 5.6, lz);
      this.scene.add(lamp);
      this.lampLights.push(lamp);

      const shade = new T.Mesh(
        new T.ConeGeometry(0.68, 0.42, 14, 1, true),
        new T.MeshStandardMaterial({
          color: 0x262e34,
          metalness: 0.7,
          roughness: 0.4,
          side: T.DoubleSide,
        }),
      );
      shade.position.set(lx, 6.2, lz);
      this.scene.add(shade);

      const bulb = new T.Mesh(
        new T.SphereGeometry(0.16, 10, 10),
        new T.MeshBasicMaterial({ color }),
      );
      bulb.position.set(lx, 6.0, lz);
      this.scene.add(bulb);

      const rod = new T.Mesh(
        new T.CylinderGeometry(0.035, 0.035, 2.5, 6),
        new T.MeshStandardMaterial({ color: 0x1e2428 }),
      );
      rod.position.set(lx, 7.4, lz);
      this.scene.add(rod);

      const coneMat = new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.024,
        depthWrite: false,
        side: T.DoubleSide,
      });
      this.lampCones.push(coneMat);
      const cone = new T.Mesh(new T.ConeGeometry(3.1, 5.8, 20, 1, true), coneMat);
      cone.position.set(lx, 3.1, lz);
      this.scene.add(cone);
    }

    this.boilerFireLight = new T.PointLight(0xff6b24, 26, 15, 1.5);
    this.boilerFireLight.position.set(SPOTS.boiler.x, 1.5, SPOTS.boiler.z + 2.0);
    this.scene.add(this.boilerFireLight);
  }

  private buildArchitecture() {
    this.darkFloorTex = makeFloorTexture(false);
    this.brightFloorTex = makeFloorTexture(true);
    this.darkWallTex = makeRivetedMetalTexture("#262f37");
    this.brightWallTex = makeRivetedMetalTexture("#e4e2da");
    this.darkSideTex = makeRivetedMetalTexture("#364048");
    this.brightSideTex = makeRivetedMetalTexture("#ebe9e2");
    const hazardTex = makeHazardTexture(6);

    this.floorMat = new T.MeshStandardMaterial({
      map: this.darkFloorTex,
      roughness: 0.64,
      metalness: 0.52,
    });
    const floor = new T.Mesh(new T.BoxGeometry(40.8, 0.6, 24.0), this.floorMat);
    floor.position.y = -0.3;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Hazard balcony apron
    const apron = new T.Mesh(
      new T.BoxGeometry(41.0, 0.28, 0.44),
      new T.MeshStandardMaterial({ map: hazardTex, roughness: 0.65 }),
    );
    apron.position.set(0, -0.09, 11.8);
    this.scene.add(apron);

    // Low front handrail
    const railMat = new T.MeshStandardMaterial({
      color: 0xc99628,
      roughness: 0.45,
      metalness: 0.45,
    });
    for (let x = -19.5; x <= 19.5; x += 3.25) {
      const post = new T.Mesh(new T.BoxGeometry(0.11, 0.56, 0.11), railMat);
      post.position.set(x, 0.28, 11.6);
      this.scene.add(post);
    }
    const topRail = new T.Mesh(new T.BoxGeometry(39.4, 0.08, 0.08), railMat);
    topRail.position.set(0, 0.52, 11.6);
    this.scene.add(topRail);

    // North wall with tall clerestory skylight windows
    this.northWallMat = new T.MeshStandardMaterial({
      map: this.darkWallTex,
      roughness: 0.72,
      metalness: 0.4,
    });
    const northWall = new T.Mesh(
      new T.BoxGeometry(41.4, 9.6, 0.6),
      this.northWallMat,
    );
    northWall.position.set(0, 4.5, -11.7);
    northWall.receiveShadow = true;
    this.scene.add(northWall);

    this.windowMat = new T.MeshBasicMaterial({ color: 0x5c8b9c });
    const darkSteel = new T.MeshStandardMaterial({
      color: 0x262e34,
      roughness: 0.52,
      metalness: 0.72,
    });
    for (let x = -15.5; x <= 15.5; x += 5.2) {
      const win = new T.Mesh(new T.PlaneGeometry(3.6, 2.5), this.windowMat);
      win.position.set(x, 6.4, -11.37);
      this.scene.add(win);
      const m1 = new T.Mesh(new T.BoxGeometry(0.09, 2.55, 0.12), darkSteel);
      m1.position.set(x, 6.4, -11.34);
      const m2 = new T.Mesh(new T.BoxGeometry(3.65, 0.09, 0.12), darkSteel);
      m2.position.set(x, 6.4, -11.34);
      this.scene.add(m1, m2);
    }

    // West & East walls
    this.sideWallMat = new T.MeshStandardMaterial({
      map: this.darkSideTex,
      roughness: 0.6,
      metalness: 0.5,
    });
    for (const sx of [-20.1, 20.1]) {
      const side = new T.Mesh(
        new T.BoxGeometry(0.6, 6.4, 24.0),
        this.sideWallMat,
      );
      side.position.set(sx, 2.9, 0);
      side.receiveShadow = side.castShadow = true;
      this.scene.add(side);
    }

    // Steel columns & overhead roof truss arches (hidden in Blueprint overview)
    for (const cx of [-19.2, -9.8, -2.0, 6.2, 13.5, 19.2]) {
      const col = new T.Mesh(new T.BoxGeometry(0.54, 9.4, 0.58), darkSteel);
      col.position.set(cx, 4.4, -11.25);
      col.castShadow = true;
      this.scene.add(col);
    }
    this.trussGroup = new T.Group();
    for (const ax of [-11.5, 0.0, 11.5]) {
      const arch = new T.Mesh(new T.BoxGeometry(0.28, 0.32, 22.8), darkSteel);
      arch.position.set(ax, 9.0, -0.1);
      this.trussGroup.add(arch);
    }
    this.scene.add(this.trussGroup);

    // Overhead Gantry Crane spanning entire 41m deck
    for (const gz of [-6.8, -4.2]) {
      const beam = new T.Mesh(new T.BoxGeometry(39.6, 0.38, 0.38), darkSteel);
      beam.position.set(0, 7.2, gz);
      this.scene.add(beam);
    }
    this.craneTrolley = new T.Group();
    const bridge = new T.Mesh(new T.BoxGeometry(0.78, 0.34, 3.0), railMat);
    const hoist = new T.Mesh(new T.BoxGeometry(0.88, 0.48, 0.88), darkSteel);
    hoist.position.y = -0.35;
    const cable = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 3.0, 6), darkSteel);
    cable.position.y = -1.95;
    const hook = new T.Mesh(
      new T.TorusGeometry(0.25, 0.06, 8, 12, Math.PI * 1.4),
      railMat,
    );
    hook.position.y = -3.45;
    this.craneTrolley.add(bridge, hoist, cable, hook);
    this.craneTrolley.position.set(7.5, 7.4, -5.5);
    this.scene.add(this.craneTrolley);

    // Interior walls from FACTORY sim
    const intMat = new T.MeshStandardMaterial({
      map: makeRivetedMetalTexture("#45505a"),
      roughness: 0.55,
      metalness: 0.55,
    });
    for (const w of WALLS) {
      if (w.label === "boiler") continue;
      const width = w.x1 - w.x0;
      const depth = w.z1 - w.z0;
      const cx = (w.x0 + w.x1) / 2;
      const cz = (w.z0 + w.z1) / 2;
      if (w.glass) {
        const frameLow = new T.Mesh(new T.BoxGeometry(width, 0.9, depth), intMat);
        frameLow.position.set(cx, 0.45, cz);
        frameLow.castShadow = true;
        this.scene.add(frameLow);
        const glass = new T.Mesh(
          new T.BoxGeometry(width * 0.42, w.h - 1.1, depth - 0.1),
          new T.MeshStandardMaterial({
            color: 0x7fd6e8,
            transparent: true,
            opacity: 0.24,
            roughness: 0.12,
          }),
        );
        glass.position.set(cx, 0.9 + (w.h - 1.1) / 2, cz);
        this.scene.add(glass);
        const topBar = new T.Mesh(new T.BoxGeometry(width + 0.08, 0.28, depth + 0.08), darkSteel);
        topBar.position.set(cx, w.h, cz);
        this.scene.add(topBar);
      } else {
        const wallMesh = new T.Mesh(new T.BoxGeometry(width, w.h, depth), intMat);
        wallMesh.position.set(cx, w.h / 2, cz);
        wallMesh.castShadow = wallMesh.receiveShadow = true;
        this.scene.add(wallMesh);
      }
    }

    // Colored floor zone pads + diegetic stencil labels
    const markZone = (x: number, z: number, sx: number, sz: number, hex: number) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(sx, sz),
        new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.15 }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.016, z);
      this.scene.add(m);
    };
    markZone(SPOTS.valveA.x, SPOTS.valveA.z, 2.9, 2.9, 0x3ae7ff);
    markZone(SPOTS.plateB.x, SPOTS.plateB.z, 2.7, 2.7, 0xffc04d);
    markZone(SPOTS.breaker.x, SPOTS.breaker.z, 3.1, 2.7, 0xffc04d);
    markZone(SPOTS.press.x, SPOTS.press.z, 3.2, 2.2, 0xff4d3d);
    markZone(SPOTS.gateSwitch.x, SPOTS.gateSwitch.z, 2.7, 2.7, 0x45f2c8);

    const addStencil = (text: string, x: number, z: number, darkColor: string, brightColor: string) => {
      const make = (color: string) =>
        makeCanvasTexture(256, 64, (ctx, w, h) => {
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = color;
          ctx.font = "bold 30px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(text, w / 2, h / 2);
        });
      const darkTex = make(darkColor);
      const brightTex = make(brightColor);
      const mat = new T.MeshBasicMaterial({
        map: darkTex,
        transparent: true,
        depthWrite: false,
      });
      this.stencilMats.push({ mat, darkTex, brightTex });
      const m = new T.Mesh(new T.PlaneGeometry(2.7, 0.68), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.025, z);
      this.scene.add(m);
    };
    addStencil("VALVE A", SPOTS.valveA.x, SPOTS.valveA.z + 2.35, "rgba(110,235,250,0.85)", "rgba(14,116,132,0.92)");
    addStencil("PLATE B", SPOTS.plateB.x, SPOTS.plateB.z + 2.1, "rgba(255,204,102,0.88)", "rgba(140,86,8,0.92)");
    addStencil("BREAKER", SPOTS.breaker.x, SPOTS.breaker.z + 1.9, "rgba(255,204,102,0.88)", "rgba(140,86,8,0.92)");
    addStencil("PRESS", SPOTS.press.x, 10.35, "rgba(255,112,92,0.88)", "rgba(168,32,20,0.92)");
    addStencil("GATE", SPOTS.gateSwitch.x, SPOTS.gateSwitch.z + 1.9, "rgba(95,245,210,0.88)", "rgba(16,120,96,0.92)");

    // Floating dust motes
    const dustCount = 110;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 29;
      dustPos[i * 3 + 1] = Math.random() * 6.4 + 0.3;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const dustGeo = new T.BufferGeometry();
    dustGeo.setAttribute("position", new T.BufferAttribute(dustPos, 3));
    this.dustMat = new T.PointsMaterial({
      color: 0xffe4b8,
      size: 0.08,
      transparent: true,
      opacity: 0.5,
    });
    this.dustPoints = new T.Points(dustGeo, this.dustMat);
    this.scene.add(this.dustPoints);
  }

  private buildMachinery() {
    const ironMat = new T.MeshStandardMaterial({
      map: makeRivetedMetalTexture("#45505a"),
      roughness: 0.5,
      metalness: 0.62,
    });
    const brassMat = new T.MeshStandardMaterial({
      color: 0xc9913b,
      roughness: 0.34,
      metalness: 0.82,
    });
    const copperMat = new T.MeshStandardMaterial({
      color: 0xb86d43,
      roughness: 0.36,
      metalness: 0.78,
    });
    const chromeMat = new T.MeshStandardMaterial({
      color: 0xd0d8de,
      roughness: 0.2,
      metalness: 0.9,
    });
    const hazardMat = new T.MeshStandardMaterial({
      map: makeHazardTexture(2),
      roughness: 0.62,
    });

    // === 1. CENTRAL REACTOR BOILER + AUX TANK ===
    const boiler = new T.Group();
    boiler.position.set(SPOTS.boiler.x, 0, SPOTS.boiler.z);
    const plinth = new T.Mesh(new T.BoxGeometry(4.2, 0.5, 3.5), ironMat);
    plinth.position.y = 0.25;
    plinth.castShadow = plinth.receiveShadow = true;
    boiler.add(plinth);

    const drum = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 3.6, 24), ironMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.y = 2.05;
    drum.castShadow = true;
    boiler.add(drum);

    for (const bx of [-1.3, 0, 1.3]) {
      const band = new T.Mesh(new T.TorusGeometry(1.63, 0.085, 10, 28), brassMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(bx, 2.05, 0);
      boiler.add(band);
    }

    this.fireboxMat = new T.MeshStandardMaterial({
      color: 0xff7020,
      emissive: 0xff4500,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const fire = new T.Mesh(new T.PlaneGeometry(1.7, 1.05), this.fireboxMat);
    fire.position.set(0, 1.48, 1.63);
    boiler.add(fire);
    for (let i = -3; i <= 3; i++) {
      const bar = new T.Mesh(
        new T.BoxGeometry(0.075, 1.1, 0.08),
        new T.MeshStandardMaterial({ color: 0x16181a, metalness: 0.8 }),
      );
      bar.position.set(i * 0.24, 1.48, 1.65);
      boiler.add(bar);
    }

    const gaugeRim = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.14, 24), brassMat);
    gaugeRim.rotation.x = Math.PI / 2;
    gaugeRim.position.set(1.1, 2.55, 1.56);
    boiler.add(gaugeRim);
    const dial = new T.Mesh(
      new T.CircleGeometry(0.42, 24),
      new T.MeshBasicMaterial({ map: makeGaugeTexture() }),
    );
    dial.position.set(1.1, 2.55, 1.64);
    boiler.add(dial);
    this.gaugeNeedle = new T.Mesh(
      new T.BoxGeometry(0.045, 0.36, 0.02),
      new T.MeshBasicMaterial({ color: 0xc92519 }),
    );
    this.gaugeNeedle.position.set(1.1, 2.55, 1.66);
    boiler.add(this.gaugeNeedle);

    // Overhead copper steam header pipe linking Boiler east toward Presses
    const headerPipe = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 15.2, 12), copperMat);
    headerPipe.rotation.z = Math.PI / 2;
    headerPipe.position.set(8.4, 4.6, -0.3);
    boiler.add(headerPipe);

    for (const sx of [-1.05, 1.05]) {
      const stack = new T.Mesh(new T.CylinderGeometry(0.32, 0.4, 3.1, 16), ironMat);
      stack.position.set(sx, 4.4, -0.6);
      stack.castShadow = true;
      boiler.add(stack);
      const collar = new T.Mesh(new T.TorusGeometry(0.34, 0.06, 8, 16), copperMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, 5.9, -0.6);
      boiler.add(collar);
      for (let i = 0; i < 4; i++) {
        this.addSteamPuff(
          new T.Vector3(SPOTS.boiler.x + sx, 6.1, SPOTS.boiler.z - 0.6),
          false,
          i * 0.7,
        );
      }
    }
    this.scene.add(boiler);

    // === 2. GIANT FLYWHEEL + PINION + PULLEY GEAR (North Wall) ===
    this.flywheel = buildGear(3.3, 20, 0.44, ironMat);
    this.flywheel.position.set(-6.8, 3.6, -10.9);
    this.scene.add(this.flywheel);
    this.pinion = buildGear(1.32, 10, 0.46, brassMat);
    this.pinion.position.set(-2.3, 2.2, -10.82);
    this.scene.add(this.pinion);
    this.pulleyGear = buildGear(1.9, 14, 0.38, copperMat);
    this.pulleyGear.position.set(3.2, 4.9, -10.9);
    this.scene.add(this.pulleyGear);

    // === 3. GIANT INDUSTRIAL EXHAUST FAN (East Wall) ===
    const fanRing = new T.Mesh(new T.TorusGeometry(2.6, 0.28, 12, 28), ironMat);
    fanRing.rotation.y = Math.PI / 2;
    fanRing.position.set(19.6, 3.5, 2.6);
    this.scene.add(fanRing);
    this.exhaustFan = new T.Group();
    this.exhaustFan.position.set(19.5, 3.5, 2.6);
    const hub = new T.Mesh(new T.CylinderGeometry(0.48, 0.48, 0.38, 14), brassMat);
    hub.rotation.z = Math.PI / 2;
    this.exhaustFan.add(hub);
    for (let i = 0; i < 6; i++) {
      const blade = new T.Mesh(new T.BoxGeometry(0.08, 2.15, 0.56), ironMat);
      const a = (i / 6) * Math.PI * 2;
      blade.position.set(0, Math.sin(a) * 1.25, Math.cos(a) * 1.25);
      blade.rotation.x = a;
      this.exhaustFan.add(blade);
    }
    this.scene.add(this.exhaustFan);

    // === 4. ANIMATED WEST CONVEYOR BELT ===
    const beltLen = 11.4;
    const beltFrame = new T.Mesh(new T.BoxGeometry(1.6, 0.52, beltLen), ironMat);
    beltFrame.position.set(-18.2, 0.26, 1.2);
    beltFrame.castShadow = beltFrame.receiveShadow = true;
    this.scene.add(beltFrame);
    const beltTop = new T.Mesh(
      new T.BoxGeometry(1.24, 0.08, beltLen - 0.2),
      new T.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.9 }),
    );
    beltTop.position.set(-18.2, 0.55, 1.2);
    this.scene.add(beltTop);
    const ingotGeo = new T.BoxGeometry(0.8, 0.34, 1.0);
    const ingotMat = new T.MeshStandardMaterial({
      color: 0xc26e3a,
      emissive: 0x4f1e06,
      emissiveIntensity: 0.4,
      roughness: 0.42,
      metalness: 0.68,
    });
    for (let i = 0; i < 5; i++) {
      const ing = new T.Mesh(ingotGeo, ingotMat);
      ing.position.set(-18.2, 0.75, -3.4 + i * 2.25);
      ing.castShadow = true;
      this.scene.add(ing);
      this.conveyorIngots.push(ing);
    }

    // === 5. CAUSAL FLOOR CONDUITS ===
    this.steamPipeMat = new T.MeshStandardMaterial({
      color: 0xc24c2f,
      emissive: 0x5c1a0e,
      emissiveIntensity: 0.65,
      roughness: 0.38,
      metalness: 0.55,
    });
    this.scene.add(
      makeFloorConduit(
        [
          [SPOTS.valveA.x, SPOTS.valveA.z],
          [-11.8, 9.2],
          [8.6, 9.2],
          [SPOTS.press.x, SPOTS.press.z + 1.0],
          [SPOTS.press2.x, SPOTS.press.z + 1.0],
        ],
        this.steamPipeMat,
      ),
    );

    this.plateConduitMat = new T.MeshStandardMaterial({
      color: 0xc98f24,
      emissive: 0x4f3506,
      emissiveIntensity: 0.45,
      roughness: 0.38,
      metalness: 0.55,
    });
    this.scene.add(
      makeFloorConduit(
        [
          [SPOTS.plateB.x, SPOTS.plateB.z],
          [4.2, 7.6],
          [4.2, -2.6],
          [SPOTS.door.x - 1.7, SPOTS.door.z],
        ],
        this.plateConduitMat,
      ),
    );

    this.powerConduitMat = new T.MeshStandardMaterial({
      color: 0x525d66,
      emissive: 0x0a0d0f,
      emissiveIntensity: 0.35,
      roughness: 0.42,
      metalness: 0.62,
    });
    this.scene.add(
      makeFloorConduit(
        [
          [SPOTS.breaker.x, SPOTS.breaker.z],
          [-12.6, -9.8],
          [8.6, -9.8],
          [SPOTS.gateSwitch.x, SPOTS.gateSwitch.z],
        ],
        this.powerConduitMat,
      ),
    );

    // Moving luminous energy pulses along all 3 causal floor conduits!
    const addPulses = (
      path: [number, number][],
      color: number,
      kind: "steam" | "plate" | "power",
      count: number,
    ) => {
      const geo = new T.SphereGeometry(0.19, 10, 10);
      const mat = new T.MeshBasicMaterial({ color });
      for (let i = 0; i < count; i++) {
        const mesh = new T.Mesh(geo, mat);
        mesh.position.y = 0.24;
        this.scene.add(mesh);
        this.energyPulses.push({ mesh, path, speed: 0.24, t: i / count, kind });
      }
    };
    addPulses(
      [
        [SPOTS.valveA.x, SPOTS.valveA.z],
        [-11.8, 9.2],
        [8.6, 9.2],
        [SPOTS.press.x, SPOTS.press.z + 1.0],
        [SPOTS.press2.x, SPOTS.press.z + 1.0],
      ],
      0x4ceaff,
      "steam",
      3,
    );
    addPulses(
      [
        [SPOTS.plateB.x, SPOTS.plateB.z],
        [4.2, 7.6],
        [4.2, -2.6],
        [SPOTS.door.x - 1.7, SPOTS.door.z],
      ],
      0x45f2c8,
      "plate",
      2,
    );
    addPulses(
      [
        [SPOTS.breaker.x, SPOTS.breaker.z],
        [-12.6, -9.8],
        [8.6, -9.8],
        [SPOTS.gateSwitch.x, SPOTS.gateSwitch.z],
      ],
      0xffd05c,
      "power",
      3,
    );

    // === 6. STEAM VALVE A (SW) ===
    const valve = new T.Group();
    valve.position.set(SPOTS.valveA.x, 0, SPOTS.valveA.z);
    const vPed = new T.Mesh(new T.CylinderGeometry(0.45, 0.62, 1.1, 14), brassMat);
    vPed.position.y = 0.55;
    vPed.castShadow = true;
    valve.add(vPed);
    this.valveWheel = new T.Group();
    this.valveWheel.position.y = 1.22;
    const redMat = new T.MeshStandardMaterial({
      color: 0xe04838,
      roughness: 0.32,
      metalness: 0.45,
    });
    const wRim = new T.Mesh(new T.TorusGeometry(0.6, 0.09, 10, 22), redMat);
    wRim.rotation.x = Math.PI / 2;
    this.valveWheel.add(wRim);
    for (let i = 0; i < 4; i++) {
      const s = new T.Mesh(new T.BoxGeometry(1.12, 0.075, 0.095), redMat);
      s.rotation.y = (i * Math.PI) / 4;
      this.valveWheel.add(s);
    }
    valve.add(this.valveWheel);
    this.scene.add(valve);
    for (let i = 0; i < 4; i++) {
      this.addSteamPuff(new T.Vector3(SPOTS.valveA.x, 1.5, SPOTS.valveA.z), true, i * 0.45);
    }

    // === 7. FLOOR PRESSURE PLATE B ===
    const plateFrame = new T.Mesh(new T.BoxGeometry(2.3, 0.14, 2.3), ironMat);
    plateFrame.position.set(SPOTS.plateB.x, 0.07, SPOTS.plateB.z);
    plateFrame.receiveShadow = true;
    this.scene.add(plateFrame);
    this.platePad = new T.Mesh(
      new T.BoxGeometry(1.88, 0.2, 1.88),
      new T.MeshStandardMaterial({
        color: 0xffb847,
        emissive: 0x6b4506,
        emissiveIntensity: 0.45,
        roughness: 0.42,
        metalness: 0.45,
      }),
    );
    this.platePad.position.set(SPOTS.plateB.x, 0.18, SPOTS.plateB.z);
    this.platePad.receiveShadow = true;
    this.scene.add(this.platePad);

    // === 8. PUSHABLE STEEL CRATES (4) ===
    const crateColors = ["#49535c", "#5b564e", "#435453", "#505052"];
    for (let i = 0; i < 4; i++) {
      const crate = new T.Group();
      const box = new T.Mesh(
        new T.BoxGeometry(CRATE_HALF * 2, CRATE_HALF * 1.95, CRATE_HALF * 2),
        new T.MeshStandardMaterial({
          map: makeRivetedMetalTexture(crateColors[i]),
          roughness: 0.56,
          metalness: 0.52,
        }),
      );
      box.position.y = CRATE_HALF * 0.98;
      box.castShadow = box.receiveShadow = true;
      crate.add(box);
      const stripe = new T.Mesh(
        new T.BoxGeometry(CRATE_HALF * 2.04, 0.18, CRATE_HALF * 2.04),
        new T.MeshStandardMaterial({ color: 0xf2b53b, roughness: 0.4, metalness: 0.35 }),
      );
      stripe.position.y = CRATE_HALF * 1.25;
      crate.add(stripe);
      this.scene.add(crate);
      this.crateMeshes.push(crate);
    }

    // === 9. TWIN HYDRAULIC STAMPING PRESSES (East Alley) ===
    this.pressGlowMat = new T.MeshStandardMaterial({
      color: 0xff5a42,
      emissive: 0xff2f1a,
      emissiveIntensity: 1.0,
    });
    const buildPress = (px: number, pz: number) => {
      const pf = new T.Group();
      pf.position.set(px, 0, pz);
      for (const ox of [-1.62, 1.62]) {
        const col = new T.Mesh(new T.BoxGeometry(0.42, 5.0, 0.72), ironMat);
        col.position.set(ox, 2.5, 0);
        col.castShadow = true;
        pf.add(col);
      }
      const header = new T.Mesh(new T.BoxGeometry(3.85, 0.74, 1.35), ironMat);
      header.position.y = 5.0;
      header.castShadow = true;
      pf.add(header);
      const anvil = new T.Mesh(new T.BoxGeometry(3.0, 0.08, 2.0), hazardMat);
      anvil.position.y = 0.04;
      anvil.receiveShadow = true;
      pf.add(anvil);

      const head = new T.Group();
      const ram = new T.Mesh(new T.BoxGeometry(2.85, 0.96, 1.65), ironMat);
      ram.castShadow = true;
      head.add(ram);
      const trim = new T.Mesh(new T.BoxGeometry(2.9, 0.28, 1.69), hazardMat);
      trim.position.y = -0.34;
      head.add(trim);
      const strip = new T.Mesh(new T.BoxGeometry(2.5, 0.12, 1.71), this.pressGlowMat);
      strip.position.y = 0.14;
      head.add(strip);
      for (const ox of [-0.78, 0.78]) {
        const piston = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 3.2, 14), chromeMat);
        piston.position.set(ox, 1.9, 0);
        head.add(piston);
      }
      head.position.y = 3.0;
      pf.add(head);
      this.scene.add(pf);
      return head;
    };
    this.pressHead = buildPress(SPOTS.press.x, SPOTS.press.z);
    this.pressHead2 = buildPress(SPOTS.press2.x, SPOTS.press2.z);

    // === 10. SLIDING BLAST DOOR ===
    const doorFrame = new T.Group();
    doorFrame.position.set(SPOTS.door.x, 0, SPOTS.door.z);
    const lintel = new T.Mesh(new T.BoxGeometry(4.0, 0.65, 0.8), ironMat);
    lintel.position.y = 3.1;
    doorFrame.add(lintel);
    this.doorLightMat = new T.MeshStandardMaterial({
      color: 0xff4538,
      emissive: 0xff2a1d,
      emissiveIntensity: 1.4,
    });
    const doorLamp = new T.Mesh(new T.BoxGeometry(1.5, 0.18, 0.86), this.doorLightMat);
    doorLamp.position.y = 3.1;
    doorFrame.add(doorLamp);
    this.doorLeft = new T.Mesh(new T.BoxGeometry(1.7, 2.75, 0.42), ironMat);
    this.doorRight = new T.Mesh(new T.BoxGeometry(1.7, 2.75, 0.42), ironMat);
    this.doorLeft.castShadow = this.doorRight.castShadow = true;
    const chevL = new T.Mesh(new T.BoxGeometry(1.66, 0.55, 0.46), hazardMat);
    chevL.position.y = -0.3;
    const chevR = chevL.clone();
    this.doorLeft.add(chevL);
    this.doorRight.add(chevR);
    this.doorLeft.position.set(-0.85, 1.375, 0);
    this.doorRight.position.set(0.85, 1.375, 0);
    doorFrame.add(this.doorLeft, this.doorRight);
    this.scene.add(doorFrame);

    // === 11. POWER BREAKER CONSOLE + TWIN COPPER TURBINE COILS (NW Bay) ===
    const brk = new T.Group();
    brk.position.set(SPOTS.breaker.x, 0, SPOTS.breaker.z);
    const cab = new T.Mesh(new T.BoxGeometry(1.45, 1.9, 0.92), ironMat);
    cab.position.y = 0.95;
    cab.castShadow = true;
    brk.add(cab);
    const panel = new T.Mesh(
      new T.BoxGeometry(1.0, 0.68, 0.1),
      new T.MeshStandardMaterial({
        color: 0xffc04d,
        emissive: 0x7a4e08,
        emissiveIntensity: 0.7,
      }),
    );
    panel.position.set(0, 1.3, 0.47);
    brk.add(panel);
    this.breakerLever = new T.Group();
    this.breakerLever.position.set(0, 1.0, 0.49);
    const arm = new T.Mesh(new T.BoxGeometry(0.12, 0.88, 0.12), chromeMat);
    arm.position.y = 0.44;
    const grip = new T.Mesh(
      new T.BoxGeometry(0.45, 0.16, 0.16),
      new T.MeshStandardMaterial({ color: 0xff553b, roughness: 0.35 }),
    );
    grip.position.y = 0.86;
    this.breakerLever.add(arm, grip);
    this.breakerLever.rotation.x = -0.65;
    brk.add(this.breakerLever);
    this.scene.add(brk);

    for (const tx of [-15.8, -8.8]) {
      const coil = new T.Group();
      coil.position.set(tx, 0, -8.6);
      const base = new T.Mesh(new T.CylinderGeometry(0.75, 0.9, 0.6, 14), ironMat);
      base.position.y = 0.3;
      coil.add(base);
      const stack = new T.Group();
      stack.position.y = 1.6;
      for (let r = 0; r < 5; r++) {
        const ring = new T.Mesh(new T.TorusGeometry(0.55, 0.11, 8, 18), copperMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.8 + r * 0.4;
        stack.add(ring);
      }
      const core = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 2.2, 12), chromeMat);
      stack.add(core);
      coil.add(stack);
      this.turbineCoils.push(stack);
      this.scene.add(coil);
    }

    // === 12. GANTRY RELEASE SWITCH & WORKER CAGE (NE Bay) ===
    const gs = new T.Group();
    gs.position.set(SPOTS.gateSwitch.x, 0, SPOTS.gateSwitch.z);
    const gBase = new T.Mesh(new T.BoxGeometry(1.0, 1.3, 1.0), ironMat);
    gBase.position.y = 0.65;
    gBase.castShadow = true;
    gs.add(gBase);
    const gBtn = new T.Mesh(
      new T.CylinderGeometry(0.34, 0.38, 0.24, 16),
      new T.MeshStandardMaterial({
        color: 0x45f2c8,
        emissive: 0x169c7e,
        emissiveIntensity: 1.0,
      }),
    );
    gBtn.position.y = 1.36;
    gs.add(gBtn);
    this.scene.add(gs);

    const cage = new T.Group();
    cage.position.set(SPOTS.worker.x, 0, SPOTS.worker.z);
    const cFloor = new T.Mesh(new T.BoxGeometry(2.8, 0.16, 2.8), hazardMat);
    cFloor.position.y = 0.08;
    cage.add(cFloor);
    this.cageBars = new T.Group();
    const barMat = new T.MeshStandardMaterial({
      color: 0x2a333a,
      metalness: 0.78,
      roughness: 0.35,
    });
    for (let i = -1.2; i <= 1.2; i += 0.6) {
      const b1 = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 2.9, 8), barMat);
      b1.position.set(i, 1.45, 1.2);
      const b2 = b1.clone();
      b2.position.set(-1.2, 1.45, i);
      this.cageBars.add(b1, b2);
    }
    const cCap = new T.Mesh(new T.BoxGeometry(2.8, 0.22, 2.8), barMat);
    cCap.position.y = 2.9;
    this.cageBars.add(cCap);
    cage.add(this.cageBars);
    this.scene.add(cage);
  }

  private buildMezzanineAndLadders() {
    const steelMat = new T.MeshStandardMaterial({
      map: makeRivetedMetalTexture("#4d5963"),
      roughness: 0.5,
      metalness: 0.58,
    });
    const yellowMat = new T.MeshStandardMaterial({
      color: 0xf2b42c,
      roughness: 0.36,
      metalness: 0.35,
    });
    const hazardMat = new T.MeshStandardMaterial({
      map: makeHazardTexture(5),
      roughness: 0.6,
    });
    const deckW = MEZZANINE.x1 - MEZZANINE.x0;
    const deckD = MEZZANINE.z1 - MEZZANINE.z0;
    const cx = (MEZZANINE.x0 + MEZZANINE.x1) / 2;
    const cz = (MEZZANINE.z0 + MEZZANINE.z1) / 2;

    // Chunky Lego-style modular steel-grated upper catwalk slab
    const deck = new T.Mesh(
      new T.BoxGeometry(deckW, 0.28, deckD),
      steelMat,
    );
    deck.position.set(cx, MEZZANINE.y - 0.14, cz);
    deck.castShadow = deck.receiveShadow = true;
    this.scene.add(deck);

    // Front hazard trim strip
    const trim = new T.Mesh(
      new T.BoxGeometry(deckW + 0.08, 0.22, 0.16),
      hazardMat,
    );
    trim.position.set(cx, MEZZANINE.y - 0.12, MEZZANINE.z1 + 0.04);
    this.scene.add(trim);

    // Chunky bolted support pillars at corners
    for (const px of [MEZZANINE.x0 + 0.28, -2.2, 2.2, MEZZANINE.x1 - 0.28]) {
      const col = new T.Mesh(
        new T.BoxGeometry(0.32, MEZZANINE.y - 0.2, 0.32),
        steelMat,
      );
      col.position.set(px, (MEZZANINE.y - 0.2) / 2, MEZZANINE.z0 + 0.25);
      col.castShadow = true;
      this.scene.add(col);
    }

    // Yellow industrial safety handrail along north edge & broken south edge (openings for ladders)
    const addRail = (x0: number, x1: number, z: number) => {
      const len = x1 - x0;
      const bar = new T.Mesh(new T.BoxGeometry(len, 0.08, 0.08), yellowMat);
      bar.position.set((x0 + x1) / 2, MEZZANINE.y + 0.72, z);
      const mid = new T.Mesh(new T.BoxGeometry(len, 0.06, 0.06), yellowMat);
      mid.position.set((x0 + x1) / 2, MEZZANINE.y + 0.38, z);
      this.scene.add(bar, mid);
      for (const px of [x0, (x0 + x1) / 2, x1]) {
        const post = new T.Mesh(new T.BoxGeometry(0.09, 0.78, 0.09), yellowMat);
        post.position.set(px, MEZZANINE.y + 0.39, z);
        this.scene.add(post);
      }
    };
    addRail(MEZZANINE.x0 + 0.1, MEZZANINE.x1 - 0.1, MEZZANINE.z0 + 0.1);
    addRail(-4.1, 1.9, MEZZANINE.z1 - 0.08);

    // TWO Chunky Yellow Climbable Industrial Ladders (West & East)
    const buildLadder = (lx: number, lz: number) => {
      const l = new T.Group();
      l.position.set(lx, 0, lz);
      const h = MEZZANINE.y + 0.55;
      for (const sx of [-0.42, 0.42]) {
        const rail = new T.Mesh(new T.BoxGeometry(0.11, h, 0.12), yellowMat);
        rail.position.set(sx, h / 2, 0.16);
        rail.castShadow = true;
        l.add(rail);
      }
      for (let ry = 0.32; ry < h - 0.2; ry += 0.36) {
        const rung = new T.Mesh(new T.BoxGeometry(0.84, 0.07, 0.09), yellowMat);
        rung.position.set(0, ry, 0.16);
        l.add(rung);
      }
      // Glowing floor landing ring so ladders read instantaneously!
      const pad = new T.Mesh(
        new T.RingGeometry(0.55, 0.78, 24),
        new T.MeshBasicMaterial({
          color: 0xffcf4d,
          transparent: true,
          opacity: 0.55,
          side: T.DoubleSide,
        }),
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(0, 0.03, 0.45);
      l.add(pad);
      this.scene.add(l);
    };
    buildLadder(SPOTS.ladderW.x, MEZZANINE.z1 + 0.05);
    buildLadder(SPOTS.ladderE.x, MEZZANINE.z1 + 0.05);

    // Overhead Coolant Relief Wheel on the Mezzanine Catwalk
    const cv = new T.Group();
    cv.position.set(SPOTS.coolant.x, MEZZANINE.y, SPOTS.coolant.z);
    const cPed = new T.Mesh(new T.CylinderGeometry(0.32, 0.42, 0.92, 12), steelMat);
    cPed.position.y = 0.46;
    cv.add(cPed);
    this.coolantWheel = new T.Group();
    this.coolantWheel.position.y = 1.05;
    const blueMat = new T.MeshStandardMaterial({
      color: 0x35c9f0,
      emissive: 0x0c5b75,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.45,
    });
    const rim = new T.Mesh(new T.TorusGeometry(0.48, 0.08, 10, 20), blueMat);
    rim.rotation.x = Math.PI / 2;
    this.coolantWheel.add(rim);
    for (let i = 0; i < 4; i++) {
      const s = new T.Mesh(new T.BoxGeometry(0.92, 0.07, 0.09), blueMat);
      s.rotation.y = (i * Math.PI) / 4;
      this.coolantWheel.add(s);
    }
    cv.add(this.coolantWheel);
    this.scene.add(cv);

    // Vertical Coolant Pipe dropping straight from Mezzanine into Reactor Boiler
    this.coolantPipeMat = new T.MeshStandardMaterial({
      color: 0x4b7485,
      emissive: 0x0b2530,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.65,
    });
    const cPipe = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 2.2, 12), this.coolantPipeMat);
    cPipe.position.set(SPOTS.coolant.x, 1.5, SPOTS.coolant.z + 1.85);
    cPipe.rotation.x = 0.62;
    this.scene.add(cPipe);

    // Warm Edison Festoon String Lights kept high along north rafters (never blocks Follow camera!)
    const wireMat = new T.MeshBasicMaterial({ color: 0x20252a });
    const bulbGeo = new T.SphereGeometry(0.14, 10, 10);
    for (const [zStart, yTop] of [[-9.6, 7.6], [-2.8, 8.2]] as [number, number][]) {
      const pts: T.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const x = -18.8 + u * 37.6;
        const sag = Math.sin(u * Math.PI) * 0.72;
        pts.push(new T.Vector3(x, yTop - sag, zStart));
      }
      const curve = new T.CatmullRomCurve3(pts);
      this.scene.add(new T.Mesh(new T.TubeGeometry(curve, 28, 0.025, 4, false), wireMat));
      for (let i = 1; i < 14; i++) {
        const bMat = new T.MeshBasicMaterial({ color: 0xffcc6b });
        this.festoonMats.push(bMat);
        const bulb = new T.Mesh(bulbGeo, bMat);
        bulb.position.copy(pts[i]);
        bulb.position.y -= 0.16;
        this.scene.add(bulb);
      }
    }
  }

  private buildProps() {
    // Authentic monochrome foundry props: riveted cable spools, iron gear racks & pallets
    const ironMat = new T.MeshStandardMaterial({
      color: 0x353a3e,
      roughness: 0.58,
      metalness: 0.62,
    });
    const cableMat = new T.MeshStandardMaterial({
      color: 0x202326,
      roughness: 0.78,
      metalness: 0.3,
    });
    const rimMat = new T.MeshStandardMaterial({
      color: 0x8b867b,
      roughness: 0.65,
      metalness: 0.28,
    });
    // Heavy cable spools (SW & SE corners)
    for (const [sx, sz, s] of [
      [-16.4, 9.6, 1.0],
      [-14.8, 10.1, 0.74],
      [17.2, 9.4, 0.95],
    ] as [number, number, number][]) {
      const sp = new T.Group();
      sp.position.set(sx, 0, sz);
      const flangeBot = new T.Mesh(new T.CylinderGeometry(0.68 * s, 0.68 * s, 0.1 * s, 18), rimMat);
      flangeBot.position.y = 0.05 * s;
      const core = new T.Mesh(new T.CylinderGeometry(0.42 * s, 0.42 * s, 0.85 * s, 16), cableMat);
      core.position.y = 0.5 * s;
      const flangeTop = flangeBot.clone();
      flangeTop.position.y = 0.95 * s;
      flangeBot.castShadow = core.castShadow = flangeTop.castShadow = true;
      sp.add(flangeBot, core, flangeTop);
      this.scene.add(sp);
    }

    // Iron gear rack standing near east wall
    const rack = new T.Group();
    rack.position.set(17.6, 0, 6.2);
    const rBase = new T.Mesh(new T.BoxGeometry(0.85, 0.16, 2.2), ironMat);
    rBase.position.y = 0.08;
    rack.add(rBase);
    for (let i = -0.7; i <= 0.7; i += 0.7) {
      const spare = buildGear(0.55, 10, 0.16, i === 0 ? rimMat : ironMat);
      spare.rotation.y = Math.PI / 2;
      spare.position.set(0, 0.72, i);
      rack.add(spare);
    }
    this.scene.add(rack);

    // Subtle charcoal safety bollards along Conveyor
    for (const bz of [-3.4, -0.8, 1.8, 4.4]) {
      const b = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.62, 10), ironMat);
      b.position.set(-16.9, 0.31, bz);
      b.castShadow = true;
      this.scene.add(b);
    }
  }

  private addSteamPuff(origin: T.Vector3, valveOnly: boolean, phase = 0) {
    const mesh = new T.Mesh(
      new T.SphereGeometry(0.34, 8, 8),
      new T.MeshBasicMaterial({
        color: valveOnly ? 0xbef8ff : 0xe4edf2,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.steamPuffs.push({
      mesh,
      origin: origin.clone(),
      age: phase,
      life: valveOnly ? 1.5 : 2.6,
      vx: (Math.random() - 0.5) * 0.45,
      vz: (Math.random() - 0.5) * 0.45,
      valveOnly,
    });
  }

  private spawnSparks(x: number, y: number, z: number, color: number, count: number) {
    const geo = new T.BoxGeometry(0.095, 0.095, 0.095);
    const mat = new T.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.sparks.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 2.0 + Math.random() * 3.8,
        vz: Math.sin(a) * spd,
        life: 0.55 + Math.random() * 0.35,
      });
    }
  }

  render(snap: FactorySnapshot, dtMs: number, motion: boolean) {
    const dt = Math.min(0.05, dtMs / 1000);
    this.clockMs += dtMs;
    this.intro = Math.max(0, this.intro - dt * 0.55);

    this.player.update(
      snap.x,
      snap.y,
      snap.z,
      snap.yaw,
      snap.walking,
      snap.holding,
      this.clockMs,
      motion,
    );
    this.recRing.visible = snap.recording;
    if (snap.recording) {
      this.recRing.position.set(snap.x, snap.y + 0.06, snap.z);
      this.recRing.scale.setScalar(1 + Math.sin(this.clockMs * 0.012) * 0.14);
    }

    this.echoActors.cyan.root.visible = false;
    this.echoActors.amber.root.visible = false;
    for (const track of snap.echoes) {
      const frame = sampleEcho(track, snap.time);
      if (!frame) continue;
      const actor = this.echoActors[track.color];
      actor.root.visible = true;
      actor.update(frame.x, 0, frame.z, frame.yaw, frame.walking, frame.holding, this.clockMs, motion);
    }

    const wp = snap.workerProgress;
    this.worker.update(
      SPOTS.worker.x - wp * 4.4,
      0,
      SPOTS.worker.z + wp * 1.0,
      -Math.PI / 2,
      wp > 0.01 && wp < 0.99,
      false,
      this.clockMs,
      motion,
    );
    this.cageBars.position.y = snap.gateOpen
      ? Math.min(3.4, this.cageBars.position.y + dt * 3.8)
      : 0;

    snap.crates.forEach((c, idx) => {
      const mesh = this.crateMeshes[idx];
      if (mesh) mesh.position.set(c.x, 0, c.z);
    });

    if (snap.valveOpen) {
      this.valveWheel.rotation.y += dt * (snap.direction < 0 ? -4.5 : 4.5);
      this.steamPipeMat.color.setHex(0x3adcf2);
      this.steamPipeMat.emissive.setHex(0x0c7080);
    } else {
      this.steamPipeMat.color.setHex(0xd94f3a);
      this.steamPipeMat.emissive.setHex(0x701a10);
    }

    this.platePad.position.y = snap.plateActive ? 0.08 : 0.19;
    const plateMat = this.platePad.material as T.MeshStandardMaterial;
    if (snap.plateActive) {
      plateMat.color.setHex(0x45f2c8);
      plateMat.emissive.setHex(0x0e6e58);
      this.plateConduitMat.color.setHex(0x45f2c8);
      this.plateConduitMat.emissive.setHex(0x117d63);
    } else {
      plateMat.color.setHex(0xffb847);
      plateMat.emissive.setHex(0x6b4506);
      this.plateConduitMat.color.setHex(0xd99b26);
      this.plateConduitMat.emissive.setHex(0x573b08);
    }

    this.doorLeft.position.x = -0.85 - snap.doorOpen * 1.56;
    this.doorRight.position.x = 0.85 + snap.doorOpen * 1.56;
    if (snap.doorOpen > 0.7) {
      this.doorLightMat.color.setHex(0x45f2c8);
      this.doorLightMat.emissive.setHex(0x16a885);
    } else {
      this.doorLightMat.color.setHex(0xff4538);
      this.doorLightMat.emissive.setHex(0xff2a1d);
    }

    // Twin Presses (Press 2 runs slightly offset for lively industrial rhythm!)
    this.pressHead.position.y = 0.56 + snap.pressHeight * 2.55;
    const p2H = snap.valveOpen ? 1 : 0.5 + 0.5 * Math.sin(snap.time * 2.1 + 1.4);
    this.pressHead2.position.y = 0.56 + p2H * 2.55;
    if (snap.valveOpen) {
      this.pressGlowMat.color.setHex(0x45ebff);
      this.pressGlowMat.emissive.setHex(0x0f91a3);
    } else {
      this.pressGlowMat.color.setHex(0xff5a42);
      this.pressGlowMat.emissive.setHex(0xff2a14);
    }
    const isPressLow = snap.pressHeight < 0.14;
    if (isPressLow && !this.lastPressLow && !snap.valveOpen) {
      this.spawnSparks(SPOTS.press.x, 0.2, SPOTS.press.z, 0xffd06e, 14);
    }
    this.lastPressLow = isPressLow;

    // Breaker, power conduit, spinning turbine coils
    const targetRot = snap.breakerOn ? 0.75 : -0.65;
    this.breakerLever.rotation.x += (targetRot - this.breakerLever.rotation.x) * Math.min(1, dt * 10);
    if (snap.breakerOn && !this.lastBreakerOn) {
      this.spawnSparks(SPOTS.breaker.x, 1.35, SPOTS.breaker.z + 0.5, 0xffcf5a, 18);
    }
    this.lastBreakerOn = snap.breakerOn;
    if (snap.breakerOn) {
      this.powerConduitMat.color.setHex(0xffca57);
      this.powerConduitMat.emissive.setHex(0xb86d0c);
      this.powerConduitMat.emissiveIntensity = 1.0;
    } else {
      this.powerConduitMat.color.setHex(0x525d66);
      this.powerConduitMat.emissive.setHex(0x0a0d0f);
      this.powerConduitMat.emissiveIntensity = 0.35;
    }

    const heat = snap.boilerHeat;
    const flicker = 1 + Math.sin(this.clockMs * 0.018) * 0.14 + Math.cos(this.clockMs * 0.031) * 0.08;
    this.boilerFireLight.intensity = (this.theme === "bright" ? 12 : 24 + heat * 24) * flicker;
    this.fireboxMat.emissiveIntensity = (1.5 + heat * 2.2) * flicker;
    this.gaugeNeedle.rotation.z = 2.0 - heat * 3.7;

    // Coolant Relief Wheel & icy blue pipe when cooled on Mezzanine!
    if (snap.cooled) {
      this.coolantWheel.rotation.y += dt * (snap.direction < 0 ? -4 : 4);
      this.coolantPipeMat.color.setHex(0x4cf0ff);
      this.coolantPipeMat.emissive.setHex(0x168da8);
      this.coolantPipeMat.emissiveIntensity = 1.1;
    } else {
      this.coolantPipeMat.color.setHex(0x4b7485);
      this.coolantPipeMat.emissive.setHex(0x0b2530);
      this.coolantPipeMat.emissiveIntensity = 0.45;
    }

    // Animate glowing energy pulses traveling along active conduits!
    for (const ep of this.energyPulses) {
      const on =
        ep.kind === "steam"
          ? snap.valveOpen
          : ep.kind === "plate"
            ? snap.plateActive
            : snap.breakerOn;
      ep.mesh.visible = on;
      if (!on) continue;
      ep.t = (ep.t + dt * ep.speed * (snap.direction < 0 ? -1 : 1) + 1) % 1;
      const segs = ep.path.length - 1;
      const f = ep.t * segs;
      const idx = Math.min(segs - 1, Math.floor(f));
      const u = f - idx;
      const [ax, az] = ep.path[idx];
      const [bx, bz] = ep.path[idx + 1];
      ep.mesh.position.set(ax + (bx - ax) * u, 0.24, az + (bz - az) * u);
    }

    const spinDir = snap.direction < 0 ? -1.9 : snap.direction === 0 ? 0 : 1 + heat * 1.4;
    this.flywheel.rotation.z -= dt * 0.85 * spinDir;
    this.pinion.rotation.z += dt * 2.1 * spinDir;
    this.pulleyGear.rotation.z -= dt * 1.3 * spinDir;
    this.exhaustFan.rotation.x += dt * 2.4 * spinDir;
    this.turbineCoils.forEach((c, idx) => {
      c.rotation.y += dt * (snap.breakerOn ? 3.2 : 0.7) * (idx === 0 ? 1 : -1) * spinDir;
    });
    this.craneTrolley.position.x = 5.0 + Math.sin(snap.time * 0.28) * 5.2;

    // Animated Conveyor Belt ingots (reverse when rewinding!)
    const beltSpeed = 1.4 * (snap.direction < 0 ? -1.6 : snap.direction === 0 ? 0 : 1);
    for (const ing of this.conveyorIngots) {
      ing.position.z += dt * beltSpeed;
      if (ing.position.z > 6.8) ing.position.z -= 11.4;
      if (ing.position.z < -4.6) ing.position.z += 11.4;
    }

    if (snap.hintTarget && !snap.rescued) {
      this.beacon.visible = true;
      this.beacon.position.set(
        snap.hintTarget.x,
        3.3 + Math.sin(this.clockMs * 0.005) * 0.25,
        snap.hintTarget.z,
      );
      this.beacon.rotation.y += dt * 2.1;
    } else {
      this.beacon.visible = false;
    }

    for (const p of this.steamPuffs) {
      p.mesh.visible = !p.valveOnly || snap.valveOpen;
      if (!p.mesh.visible) continue;
      p.age += dt * (snap.direction < 0 ? -1.4 : 1);
      if (p.age > p.life) p.age = 0;
      if (p.age < 0) p.age = p.life;
      const u = p.age / p.life;
      p.mesh.position.set(
        p.origin.x + p.vx * p.age,
        p.origin.y + u * (p.valveOnly ? 2.4 : 3.8),
        p.origin.z + p.vz * p.age,
      );
      p.mesh.scale.setScalar(0.55 + u * 2.0);
      (p.mesh.material as T.MeshBasicMaterial).opacity = (1 - u) * 0.36;
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
        continue;
      }
      s.vy -= 11 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
    }

    if (motion) {
      this.dustPoints.rotation.y += dt * 0.02 * (snap.direction < 0 ? -1 : 1);
    }

    // Dynamic game camera: Follow (low 3/4 action) / Shoulder (hero close) / Blueprint (wide overview)
    const lookX = snap.walking ? Math.sin(snap.yaw) * 1.9 : 0;
    const lookZ = snap.walking ? Math.cos(snap.yaw) * 1.1 : 0;
    let desiredTarget: T.Vector3;
    let desiredPos: T.Vector3;
    if (snap.rescued) {
      desiredTarget = new T.Vector3(SPOTS.worker.x - 2.6, 1.2, SPOTS.worker.z + 0.6);
      desiredPos = new T.Vector3(SPOTS.worker.x - 2.2, 6.4, SPOTS.worker.z + 9.2);
    } else if (this.camMode === "shoulder") {
      desiredTarget = new T.Vector3(snap.x + lookX, snap.y + 1.45, snap.z - 1.4 + lookZ);
      desiredPos = new T.Vector3(snap.x + lookX * 0.35, snap.y + 4.0, snap.z + 7.2);
    } else if (this.camMode === "blueprint") {
      desiredTarget = new T.Vector3(0, 0.7, 0);
      desiredPos = new T.Vector3(0, 22.0, 29.0);
    } else {
      const introEase = this.intro * this.intro;
      desiredTarget = new T.Vector3(snap.x * 0.85 + lookX, snap.y + 1.35, snap.z * 0.65 - 0.8);
      desiredPos = new T.Vector3(
        snap.x * 0.85 + lookX * 0.5 - introEase * 4.0,
        snap.y + 6.8 + introEase * 6.0,
        snap.z * 0.72 + 11.8 + introEase * 8.0,
      );
    }
    const lerp = Math.min(1, dt * (this.camMode === "shoulder" ? 6.0 : 4.2));
    this.camPos.lerp(desiredPos, lerp);
    this.camTarget.lerp(desiredTarget, lerp);

    const sx = (Math.random() - 0.5) * snap.shake * 0.55;
    const sy = (Math.random() - 0.5) * snap.shake * 0.42;
    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camTarget);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.resizeObs.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

export function drawFactoryMinimap(
  canvas: HTMLCanvasElement,
  snap: FactorySnapshot,
  theme: FactoryTheme = "dark",
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const bright = theme === "bright";
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = bright ? "rgba(246, 249, 251, 0.92)" : "rgba(12, 19, 25, 0.88)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = bright ? "rgba(26, 54, 72, 0.35)" : "rgba(122, 224, 240, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  const mapX = (x: number) =>
    ((x + FACTORY_BOUNDS.x + 1.2) / ((FACTORY_BOUNDS.x + 1.2) * 2)) * (w - 14) + 7;
  const mapZ = (z: number) =>
    ((z + FACTORY_BOUNDS.z + 1.0) / ((FACTORY_BOUNDS.z + 1.0) * 2)) * (h - 14) + 7;

  const line = (pts: [number, number][], color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach(([px, pz], i) => {
      if (i === 0) ctx.moveTo(mapX(px), mapZ(pz));
      else ctx.lineTo(mapX(px), mapZ(pz));
    });
    ctx.stroke();
  };

  line(
    [
      [SPOTS.valveA.x, SPOTS.valveA.z],
      [-11.8, 9.2],
      [8.6, 9.2],
      [SPOTS.press.x, SPOTS.press.z],
      [SPOTS.press2.x, SPOTS.press.z],
    ],
    snap.valveOpen ? "#1db8cc" : "#d14132",
  );
  line(
    [
      [SPOTS.plateB.x, SPOTS.plateB.z],
      [4.2, 7.6],
      [4.2, -2.6],
      [SPOTS.door.x, SPOTS.door.z],
    ],
    snap.plateActive ? "#1ca885" : "#c78b18",
  );
  line(
    [
      [SPOTS.breaker.x, SPOTS.breaker.z],
      [-12.6, -9.8],
      [8.6, -9.8],
      [SPOTS.gateSwitch.x, SPOTS.gateSwitch.z],
    ],
    snap.breakerOn ? "#e09c14" : bright ? "#8b98a3" : "#445059",
  );

  // Conveyor belt
  ctx.fillStyle = bright ? "#909ea8" : "#2f3840";
  ctx.fillRect(mapX(-19.0), mapZ(-4.5), 7, mapZ(6.8) - mapZ(-4.5));

  // Overhead Mezzanine Catwalk + Ladders
  ctx.fillStyle = bright ? "rgba(70,92,108,0.22)" : "rgba(180,210,226,0.16)";
  ctx.strokeStyle = "#f2b42c";
  ctx.lineWidth = 1;
  ctx.fillRect(
    mapX(MEZZANINE.x0),
    mapZ(MEZZANINE.z0),
    mapX(MEZZANINE.x1) - mapX(MEZZANINE.x0),
    mapZ(MEZZANINE.z1) - mapZ(MEZZANINE.z0),
  );
  ctx.strokeRect(
    mapX(MEZZANINE.x0),
    mapZ(MEZZANINE.z0),
    mapX(MEZZANINE.x1) - mapX(MEZZANINE.x0),
    mapZ(MEZZANINE.z1) - mapZ(MEZZANINE.z0),
  );

  for (const wall of WALLS) {
    ctx.fillStyle = wall.glass
      ? "rgba(80,190,220,0.48)"
      : wall.label === "boiler"
        ? "#c45a28"
        : bright
          ? "#556470"
          : "#4d5963";
    const x0 = mapX(wall.x0),
      z0 = mapZ(wall.z0);
    ctx.fillRect(x0, z0, Math.max(2, mapX(wall.x1) - x0), Math.max(2, mapZ(wall.z1) - z0));
  }

  ctx.fillStyle = snap.doorOpen > 0.7 ? "#2bc49f" : "#ff4b3d";
  ctx.fillRect(
    mapX(SPOTS.door.x - 1.6),
    mapZ(SPOTS.door.z) - 2,
    mapX(SPOTS.door.x + 1.6) - mapX(SPOTS.door.x - 1.6),
    4,
  );

  ctx.fillStyle = snap.valveOpen ? "rgba(29,184,204,0.38)" : "rgba(235,70,50,0.52)";
  ctx.fillRect(mapX(SPOTS.press.x - 1.4), mapZ(SPOTS.press.z - 0.9), 15, 11);
  ctx.fillRect(mapX(SPOTS.press2.x - 1.4), mapZ(SPOTS.press2.z - 0.9), 15, 11);

  ctx.fillStyle = bright ? "#8b6d34" : "#b8a06a";
  for (const c of snap.crates) ctx.fillRect(mapX(c.x) - 3, mapZ(c.z) - 3, 6, 6);

  const dot = (x: number, z: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mapX(x), mapZ(z), r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(SPOTS.valveA.x, SPOTS.valveA.z, 3.5, snap.valveOpen ? "#1db8cc" : "#e04838");
  dot(SPOTS.plateB.x, SPOTS.plateB.z, 3.5, snap.plateActive ? "#1ca885" : "#e09c14");
  dot(SPOTS.breaker.x, SPOTS.breaker.z, 3.5, snap.breakerOn ? "#e09c14" : "#808c96");
  dot(SPOTS.gateSwitch.x, SPOTS.gateSwitch.z, 3.5, "#1ca885");
  dot(SPOTS.worker.x, SPOTS.worker.z, 4, "#e6a419");
  dot(SPOTS.coolant.x, SPOTS.coolant.z, 3, snap.cooled ? "#4cf0ff" : "#5a8ca3");

  if (snap.hintTarget && !snap.rescued) {
    ctx.strokeStyle = bright ? "#b87400" : "#ffd166";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(
      mapX(snap.hintTarget.x),
      mapZ(snap.hintTarget.z),
      6 + Math.sin(Date.now() * 0.008) * 2,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }

  for (const tr of snap.echoes) {
    const f = sampleEcho(tr, snap.time);
    if (f) dot(f.x, f.z, 3.5, tr.color === "cyan" ? "#10c8e8" : "#f09e18");
  }

  const px = mapX(snap.x),
    pz = mapZ(snap.z);
  ctx.save();
  ctx.translate(px, pz);
  ctx.rotate(Math.PI - snap.yaw);
  ctx.fillStyle = bright ? "#172129" : "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(4, 4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = bright ? "rgba(25,40,52,0.82)" : "rgba(220,240,246,0.78)";
  ctx.font = "9px monospace";
  ctx.fillText("DECK 04 MAP", 6, 11);
  ctx.fillText(`${(LOOP_SECONDS - snap.time).toFixed(1)}s`, w - 31, 11);
}
