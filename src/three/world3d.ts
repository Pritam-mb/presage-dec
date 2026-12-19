import { works } from "./works.ts";
import { courier } from "./courier.ts";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { pose } from "../game.ts";
import { stations, machines } from "../adventure.ts";
import type { EchoPoint } from "../adventure.ts";

const WORLD_SCALE = 1 / 46;
const to3dX = (simX: number) => (simX - 520) * WORLD_SCALE;

function makeGear(
  radius: number,
  thickness: number,
  teeth: number,
  mat: THREE.Material,
) {
  const g = new THREE.Group();
  g.add(
    new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.87, radius * 0.12, 8, 40),
      mat,
    ),
  );
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, thickness, 24),
    mat,
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  const pieces = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    mat,
    teeth + 6,
  );
  const obj = new THREE.Object3D();
  for (let i = 0; i < teeth + 6; i++) {
    const spoke = i >= teeth;
    const a = spoke ? ((i - teeth) * Math.PI) / 3 : (i * Math.PI * 2) / teeth;
    obj.rotation.z = a;
    obj.scale.set(
      radius * (spoke ? 0.72 : 0.21),
      radius * (spoke ? 0.118 : 0.19),
      thickness * 0.87,
    );
    obj.position
      .set(Math.cos(a), Math.sin(a), 0)
      .multiplyScalar(radius * (spoke ? 0.52 : 1.02));
    obj.updateMatrix();
    pieces.setMatrixAt(i, obj.matrix);
  }
  g.add(pieces);
  return g;
}

export type WorldFrameInput = {
  hallWheel?: number;
  local: boolean;
  lift: number;
  press: number;
  low: boolean;
  mode: "title" | "intro" | "play" | "finale";
  act: number;
  time: number;
  direction: number;
  robotX: number;
  raised: boolean;
  jumpY: number;
  walking: boolean;
  facing: number;
  reaction: string;
  closest?: number;
  available: number[];
  repair: number;
  route: string;
  safeRoute: string;
  gate: boolean;
  synced: boolean;
  valve: boolean;
  component: boolean;
  echo?: EchoPoint;
  showEcho: boolean;
  lens: boolean;
  motion: boolean;
  inspectingStation?: number;
  ms: number;
  dt: number;
};

export class FoundryWorld3D {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  private echoCamera = new THREE.PerspectiveCamera(37, 1.6, 0.2, 90);
  readonly camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 120);
  private readonly container: HTMLElement;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();

  private readonly updateWorks = works(this.scene);
  private readonly player = courier(false);
  private readonly echoBot = courier(true);
  private readonly workerGroup = new THREE.Group();
  private readonly gears: { mesh: THREE.Object3D; speed: number }[] = [];
  private readonly stationGroups: THREE.Group[] = [];
  private readonly hitMeshes: THREE.Mesh[] = [];
  private readonly ringMeshes: THREE.Mesh[] = [];

  private readonly leftBridge = new THREE.Group();
  private readonly rightBridge = new THREE.Group();
  private readonly counterweight = new THREE.Group();
  private readonly ghostWeight: THREE.Mesh;
  private readonly retainingPin: THREE.Mesh;
  private readonly valveWheel: THREE.Object3D;
  private readonly latchHandle: THREE.Mesh;
  private readonly gateBar: THREE.Mesh;
  private readonly surgePipeMat: THREE.MeshStandardMaterial;
  private readonly reliefPipeMat: THREE.MeshStandardMaterial;
  private readonly lensCurve: THREE.Line;
  private readonly accentLight: THREE.PointLight;
  private readonly particles: THREE.Points;
  private readonly particlePositions: Float32Array;
  private readonly particleVel: Float32Array;
  private readonly particleMat: THREE.PointsMaterial;

  private camX = 0;
  private camY = 2.6;
  private camZ = 14.5;
  private disposed = false;

  constructor(container: HTMLElement, onStationClick: (index: number) => void) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.domElement.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;display:block;";
    container.prepend(this.renderer.domElement);

    // Image-based lighting. PBR metal materials need an environment to
    // reflect; without it they read as near-black even under strong lights.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    this.scene.environmentIntensity = 1.05;
    pmrem.dispose();

    this.scene.background = new THREE.Color(0x1c2125);
    this.scene.fog = new THREE.FogExp2(0x1c2125, 0.026);

    // Lighting: hemisphere + key directional + dynamic cyan/amber temporal light
    const hemi = new THREE.HemisphereLight(0xeef1ee, 0x222629, 1.15);
    const key = new THREE.DirectionalLight(0xfffcf5, 1.55);
    key.position.set(8, 16, 12);
    const rim = new THREE.DirectionalLight(0x6ecad4, 0.45);
    rim.position.set(-10, 6, -8);
    this.accentLight = new THREE.PointLight(0x45c4cf, 1.4, 18);
    this.accentLight.position.set(0, 4.2, 2.5);
    this.scene.add(hemi, key, rim, this.accentLight);

    // Materials
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x2a2f33,
      roughness: 0.62,
      metalness: 0.7,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x454b50,
      roughness: 0.5,
      metalness: 0.78,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x16191b,
      roughness: 0.72,
      metalness: 0.55,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd49a45,
      roughness: 0.35,
      metalness: 0.78,
    });
    const cyanMat = new THREE.MeshStandardMaterial({
      color: 0x45c4cf,
      emissive: 0x228994,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.4,
    });

    const lantern = new THREE.PointLight(0xffaa53, 66, 14);
    lantern.position.set(-7.3, 3.7, 1.1);
    const backlight = new THREE.PointLight(0x4fe6fb, 88, 16);
    backlight.position.set(4, 4, 1.8);
    this.scene.add(lantern, backlight);
    // Distant clockwork skyline & foundry girders
    for (let i = 0; i < 16; i++) {
      const h = 4 + ((i * 3.7) % 8);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.7, h, 1.5), darkMat);
      tower.position.set(-16 + i * 2.3, h / 2 - 4, -9 - (i % 3) * 2.5);
      this.scene.add(tower);
    }

    // Giant background rotating gears
    const bgGears: [number, number, number, number, number][] = [
      [-8.5, 2.4, -5.2, 2.8, 0.8],
      [-4.2, 4.6, -6.5, 1.6, -1.3],
      [4.5, 3.2, -5.8, 2.4, 0.9],
      [10.2, 4.1, -6.2, 3.1, -0.6],
    ];
    for (const [x, y, z, r, spd] of bgGears) {
      const g = makeGear(r, 0.45, 14, ironMat);
      g.position.set(x, y, z);
      this.scene.add(g);
      this.gears.push({ mesh: g, speed: spd });
    }

    // Overhead steel gantry beam
    const gantry = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.65, 1.6),
      ironMat,
    );
    gantry.position.set(0, 6.9, 0);
    this.scene.add(gantry);

    // Left & right floor abutments flanking the central bridge chasm
    const leftFloor = new THREE.Mesh(
      new THREE.BoxGeometry(14, 4, 4.6),
      ironMat,
    );
    leftFloor.position.set(-10.5, -2.0, 0);
    const rightFloor = new THREE.Mesh(
      new THREE.BoxGeometry(16, 4, 4.6),
      ironMat,
    );
    rightFloor.position.set(11.5, -2.0, 0);
    this.scene.add(leftFloor, rightFloor);

    // Zone A: Hinged 3D Bridge Decks (gap between x = -3.5 and x = +3.5)
    this.leftBridge.position.set(-3.5, 0, 0);
    const leftDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.34, 2.6),
      steelMat,
    );
    leftDeck.position.set(1.75, -0.17, 0);
    const leftRail = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.12, 0.12),
      brassMat,
    );
    leftRail.position.set(1.75, 0.45, 1.2);
    for (const [leaf, side] of [
      [this.leftBridge, 1],
      [this.rightBridge, -1],
    ] as const) {
      for (let i = 0; i < 6; i++) {
        const brace = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.095, 0.12),
          brassMat,
        );
        brace.rotation.z = (i % 2 ? 1 : -1) * 0.8;
        brace.position.set((side * (i + 0.5) * 3.5) / 6, -0.56, 1.25);
        leaf.add(brace);
      }
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 0.12, 0.12),
        ironMat,
      );
      beam.position.set(side * 1.75, -0.88, 1.25);
      leaf.add(beam);
    }
    this.leftBridge.add(leftDeck, leftRail);
    this.scene.add(this.leftBridge);

    this.rightBridge.position.set(3.5, 0, 0);
    const rightDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.34, 2.6),
      steelMat,
    );
    rightDeck.position.set(-1.75, -0.17, 0);
    const rightRail = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.12, 0.12),
      brassMat,
    );
    rightRail.position.set(-1.75, 0.45, 1.2);
    this.rightBridge.add(rightDeck, rightRail);
    this.scene.add(this.rightBridge);

    // Counterweight + Ghost + Retaining Pin above bridge center
    const cwBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.45, 1.5),
      steelMat,
    );
    const cwBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.24, 1.55),
      brassMat,
    );
    cwBand.position.y = -0.45;
    const cwCable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 4.2, 8),
      ironMat,
    );
    cwCable.position.y = 2.4;
    this.counterweight.add(cwBody, cwBand, cwCable);
    this.counterweight.position.set(0, 4.4, 0);
    this.scene.add(this.counterweight);

    this.ghostWeight = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 1.4, 1.45),
      new THREE.MeshBasicMaterial({
        color: 0x45c4cf,
        transparent: true,
        opacity: 0.2,
        wireframe: true,
      }),
    );
    this.ghostWeight.visible = false;
    this.scene.add(this.ghostWeight);

    this.retainingPin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.4, 12),
      cyanMat,
    );
    this.retainingPin.rotation.z = Math.PI / 2;
    this.retainingPin.position.set(-0.3, 5.45, 0.2);
    this.scene.add(this.retainingPin);

    // Upper platform & ladder near Release Gate (station 7)
    const upperDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.25, 2.4),
      steelMat,
    );
    upperDeck.position.set(to3dX(940), 1.65, -0.3);
    this.scene.add(upperDeck);
    upperDeck.name = "upper";

    // Gantry worker figure on upper platform
    const wTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.7, 0.35),
      brassMat,
    );
    wTorso.position.y = 0.55;
    const wHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe9ebe6, roughness: 0.5 }),
    );
    wHead.position.y = 1.1;
    this.workerGroup.add(wTorso, wHead);
    this.workerGroup.position.set(to3dX(980), 1.78, -0.4);
    this.scene.add(this.workerGroup);

    // Energy routing conduits (Zone B & C)
    this.surgePipeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4044,
      emissive: 0xc96249,
      emissiveIntensity: 0.5,
      roughness: 0.4,
      metalness: 0.6,
    });
    this.reliefPipeMat = new THREE.MeshStandardMaterial({
      color: 0x3b4044,
      emissive: 0x45c4cf,
      emissiveIntensity: 0.15,
      roughness: 0.4,
      metalness: 0.6,
    });
    const mainBus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 12, 8),
      this.surgePipeMat,
    );
    mainBus.rotation.z = Math.PI / 2;
    mainBus.position.set(to3dX(600), 2.7, -1.2);
    const reliefBus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 8, 8),
      this.reliefPipeMat,
    );
    reliefBus.rotation.z = Math.PI / 2;
    reliefBus.position.set(to3dX(520), 3.3, -1.4);
    this.scene.add(mainBus, reliefBus);
    mainBus.name = "main";
    reliefBus.name = "relief";

    // Valve, latch, and gate dynamic meshes
    this.valveWheel = makeGear(0.5, 0.14, 8, brassMat);
    this.latchHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.95, 0.14),
      brassMat,
    );
    this.gateBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.18, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0xc96249,
        emissive: 0x702617,
        emissiveIntensity: 0.5,
      }),
    );

    // Stations 0..7 in 3D space
    for (let i = 0; i < stations.length; i++) {
      const grp = new THREE.Group();
      grp.position.set(to3dX(stations[i]), 0, -0.75);

      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.3, 0.9),
        ironMat,
      );
      pedestal.position.y = 0.65;
      grp.add(pedestal);

      if (i === 0) {
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.25, 0.7),
          brassMat,
        );
        cap.position.y = 1.42;
        grp.add(cap);
      } else if (i === 1) {
        const g1 = makeGear(0.45, 0.2, 10, brassMat);
        g1.position.set(-0.18, 1.5, 0.1);
        grp.add(g1);
        this.gears.push({ mesh: g1, speed: 1.8 });
      } else if (i === 2) {
        const pylon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.18, 1.6, 8),
          steelMat,
        );
        pylon.position.y = 1.4;
        grp.add(pylon);
      } else if (i === 3) {
        const door = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.85, 0.1),
          brassMat,
        );
        door.position.set(0, 0.7, 0.48);
        grp.add(door);
      } else if (i === 4) {
        this.valveWheel.position.set(0, 1.45, 0.35);
        grp.add(this.valveWheel);
      } else if (i === 5) {
        this.latchHandle.position.set(0, 1.5, 0.2);
        grp.add(this.latchHandle);
      } else if (i === 6) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 1.8, 0.9),
          steelMat,
        );
        box.position.y = 0.9;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.16, 0.1),
          cyanMat,
        );
        bar.position.set(0, 1.2, 0.48);
        grp.add(box, bar);
      } else if (i === 7) {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 2.1, 0.2),
          steelMat,
        );
        frame.position.y = 2.65;
        this.gateBar.position.set(0, 2.4, 0.15);
        grp.add(frame, this.gateBar);
      }

      const trim = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.21, 0.09, 1),
        steelMat,
        3,
      );
      [0.12, 0.98, 1.28].forEach((y, j) =>
        trim.setMatrixAt(j, new THREE.Matrix4().makeTranslation(0, y, 0)),
      );
      grp.add(trim);
      const grate = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.64, 0.048, 0.08),
        darkMat,
        6,
      );
      for (let j = 0; j < 6; j++)
        grate.setMatrixAt(
          j,
          new THREE.Matrix4().makeTranslation(0, 0.29 + j * 0.1, 0.46),
        );
      grp.add(grate);
      if (i === 0) {
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 1.7, 16),
          cyanMat,
        );
        rod.rotation.z = 1.57;
        rod.position.set(-0.1, 1.62, 0);
        grp.add(rod);
        for (const x of [-0.36, 0.36]) {
          const guide = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.6, 0.4),
            steelMat,
          );
          guide.position.set(x, 1.61, 0);
          grp.add(guide);
        }
      }
      if (i === 2) {
        for (let j = 0; j < 3; j++) {
          const cable = new THREE.Mesh(
            new THREE.CylinderGeometry(0.036, 0.036, 4.9, 8),
            brassMat,
          );
          cable.position.set(0.3 + j * 0.14, 3.63, 0);
          cable.rotation.z = -0.21;
          grp.add(cable);
        }
      }
      // Ground highlight ring
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.82, 24),
        new THREE.MeshBasicMaterial({
          color: 0x45c4cf,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.04, 0.65);
      grp.add(ring);
      this.ringMeshes.push(ring);

      // Raycaster invisible click volume
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 2.4, 1.5),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hit.position.y = 1.2;
      hit.userData.stationIndex = i;
      grp.add(hit);
      this.hitMeshes.push(hit);

      this.stationGroups.push(grp);
      this.scene.add(grp);
    }

    // Causality Lens 3D trajectory line
    const pts = [
      new THREE.Vector3(to3dX(200), 1.6, -0.3),
      new THREE.Vector3(0, 5.2, 0.2),
      new THREE.Vector3(0, 1.2, 0.2),
      new THREE.Vector3(to3dX(760), 1.6, -0.3),
    ];
    this.lensCurve = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: 0x45c4cf,
        transparent: true,
        opacity: 0,
      }),
    );
    this.scene.add(this.lensCurve);

    // 3D Particles (dust / cyan rewind / amber sparks)
    const count = 140;
    this.particlePositions = new Float32Array(count * 3);
    this.particleVel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.particlePositions[i * 3] = ((i * 73) % 28) - 14;
      this.particlePositions[i * 3 + 1] = ((i * 29) % 10) - 2;
      this.particlePositions[i * 3 + 2] = ((i * 19) % 10) - 5;
      this.particleVel[i * 3] = ((i % 5) - 2) * 0.25;
      this.particleVel[i * 3 + 1] = 0.2 + (i % 4) * 0.15;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.particlePositions, 3),
    );
    this.particleMat = new THREE.PointsMaterial({
      color: 0xd8dcd8,
      size: 0.09,
      transparent: true,
      opacity: 0.5,
    });
    this.particles = new THREE.Points(pGeo, this.particleMat);
    this.scene.add(this.particles);

    const shade = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 32),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.name = "contact";
    shade.scale.y = 0.55;
    this.scene.add(shade);
    // Player & Temporal Echo 3D Rigs

    this.echoBot.root.visible = false;
    this.scene.add(this.player.root, this.echoBot.root);

    // Pointer click raycasting on 3D stations
    this.renderer.domElement.addEventListener("pointerdown", (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const visibleHits = this.hitMeshes.filter((m) => m.parent?.visible);
      const hits = this.raycaster.intersectObjects(visibleHits, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.stationIndex;
        if (typeof idx === "number") onStationClick(idx);
      }
    });
  }

  private ensureSize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    if (
      this.renderer.domElement.width !==
        Math.floor(w * this.renderer.getPixelRatio()) ||
      this.renderer.domElement.height !==
        Math.floor(h * this.renderer.getPixelRatio())
    ) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    return { w, h };
  }

  projectStation(index: number) {
    const grp = this.stationGroups[index];
    if (!grp || !grp.visible) return null;
    const v = grp.position.clone().add(new THREE.Vector3(0, 2.35, 0));
    v.project(this.camera);
    const { w, h } = this.ensureSize();
    if (v.z > 1) return null;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      label: machines[index],
    };
  }

  render(input: WorldFrameInput) {
    if (this.disposed) return;
    const ratio = input.low ? 1 : Math.min(window.devicePixelRatio, 1.5);
    if (this.renderer.getPixelRatio() !== ratio)
      this.renderer.setPixelRatio(ratio);
    this.ensureSize();
    this.updateWorks(input);
    this.scene.getObjectByName("upper")!.visible = input.act === 3;
    this.renderer.domElement.classList.toggle("graded", !input.low);
    this.stationGroups[3].children[1].rotation.y = input.component ? 1.15 : 0;
    for (const name of ["main", "relief"])
      this.scene.getObjectByName(name)!.visible = input.act > 1;
    if (!this.container.dataset.rig && this.player.root.children.length)
      this.container.dataset.rig = "loaded";
    this.counterweight.visible = this.retainingPin.visible = input.act === 1;
    this.workerGroup.visible = input.act === 3;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(
      input.act === 1 ? 0x34505c : input.act === 2 ? 0x143645 : 0x442f25,
    );
    fog.density = 0.037;
    (this.scene.background as THREE.Color).copy(fog.color);

    const fixed =
      input.mode === "intro" || input.mode === "title"
        ? false
        : input.repair === 0 || input.act > 1;
    const p = pose(input.time, fixed);
    const brokenPose = pose(input.time, false);

    // Bridge & counterweight driven deterministically by pose(t, locked)
    const angRad = (p.angle * Math.PI) / 180;
    this.leftBridge.rotation.z = -angRad;
    this.rightBridge.rotation.z = angRad;
    this.counterweight.position.y = 4.4 - p.drop * 0.018;
    this.retainingPin.position.x = -0.3 + p.pin * 0.015;
    this.ghostWeight.visible = fixed && input.act === 1;
    this.ghostWeight.position.set(0, 4.4 - brokenPose.drop * 0.018, -0.15);

    // Background & machine gears driven by world time
    for (const g of this.gears) {
      g.mesh.rotation.z = input.time * 4.5 * g.speed;
    }

    // Station visibility & interactive states
    for (let i = 0; i < this.stationGroups.length; i++) {
      const vis = input.mode === "play" && input.available.includes(i);
      this.stationGroups[i].visible = vis;
      const ringMat = this.ringMeshes[i].material as THREE.MeshBasicMaterial;
      const isClose = input.closest === i;
      ringMat.color.setHex(isClose ? 0xd49a45 : 0x45c4cf);
      ringMat.opacity = isClose ? 0.95 : 0.35;
    }

    // Dynamic Act II / III mechanisms
    this.valveWheel.rotation.z = input.valve ? Math.PI * 0.8 : 0;
    this.latchHandle.rotation.z = input.synced ? -0.6 : 0.35;
    this.gateBar.position.y = input.gate ? 3.3 : 2.35;
    (this.gateBar.material as THREE.MeshStandardMaterial).emissive.setHex(
      input.gate ? 0x3b8c52 : 0x702617,
    );

    this.workerGroup.position.x =
      input.act === 3 && input.gate && input.route === input.safeRoute
        ? to3dX(980 + input.time * 120)
        : to3dX(980);

    // Conduit emissive colors
    const safeRouted = input.route === input.safeRoute;
    this.surgePipeMat.emissiveIntensity =
      input.act >= 2 && !safeRouted ? 0.9 : 0.15;
    this.reliefPipeMat.emissiveIntensity =
      input.act >= 2 && safeRouted ? 0.95 : 0.15;
    (this.lensCurve.material as THREE.LineBasicMaterial).opacity =
      input.lens && input.act === 1 ? 0.9 : 0;

    // Robot & Echo updates
    if (input.mode === "intro" || input.mode === "title") {
      const rx = to3dX(p.x);
      this.player.update(
        input.ms,
        {
          x: rx,
          y: 0,
          walking: input.mode === "intro" && input.time < 0.42,
          facing: 1,
          reaction: input.time > 0.44 ? "alarm" : "idle",
        },
        input.motion,
      );
      this.echoBot.root.visible = false;
    } else {
      const rx = to3dX(input.robotX);
      const ry = input.local ? input.lift * 2.45 : input.raised ? 1.65 : 0;
      const shadow = this.scene.getObjectByName("contact")!;
      shadow.position.set(rx, ry + 0.016, 2.25);
      shadow.visible = !input.raised || input.act === 3;
      const nearEcho =
        input.showEcho &&
        input.echo &&
        Math.abs(input.robotX - input.echo.x) < 85;
      this.player.update(
        input.ms,
        {
          x: rx,
          y: ry,
          jumpY: input.jumpY * 0.012,
          walking: input.walking,
          facing: input.facing,
          reaction: input.reaction,
          nearEcho: Boolean(nearEcho),
          nearInteractable: input.closest !== undefined,
          inspecting: input.inspectingStation !== undefined,
        },
        input.motion,
      );

      if (input.showEcho && input.echo) {
        this.echoBot.root.visible = true;
        this.echoBot.update(
          input.time * 6000,
          {
            x: to3dX(input.echo.x),
            y: input.echo.raised ? 1.65 : 0,
            walking: !input.echo.open,
            inspecting: input.echo.open,
            facing: 1,
            reaction: "idle",
          },
          input.motion,
        );
      } else {
        this.echoBot.root.visible = false;
      }
    }

    // Temporal lighting & particles
    if (input.direction < 0) {
      this.accentLight.color.setHex(0x45c4cf);
      this.accentLight.intensity = 72;
      this.particleMat.color.setHex(0x69e2ed);
    } else if (fixed && input.act === 1) {
      this.accentLight.color.setHex(0xd49a45);
      this.accentLight.intensity = 90;
      this.particleMat.color.setHex(0xf2b557);
    } else {
      this.accentLight.color.setHex(0x9ab0b8);
      this.accentLight.intensity = 1.1;
      this.particleMat.color.setHex(0xd8dcd8);
    }

    if (input.motion) {
      for (let i = 0; i < this.particlePositions.length; i += 3) {
        const j = i / 3;
        this.particlePositions[i] =
          ((j * 73) % 28) - 14 + this.particleVel[i] * input.time * 6;
        this.particlePositions[i + 1] =
          ((j * 29 + this.particleVel[i + 1] * input.time * 6) % 10) - 2;
      }
      this.particles.geometry.attributes.position.needsUpdate = true;
    }

    // Smooth 3D cinematic camera controller
    let targetX = 0,
      targetY = 2.4,
      targetZ = 14.5;
    if (input.mode === "title") {
      targetX = -1.2;
      targetY = 2.6;
      targetZ = 13.5;
    } else if (input.mode === "intro") {
      targetX = to3dX(p.x) * 0.45;
      targetY = input.time > 0.44 ? 1.9 : 2.5;
      targetZ = input.time > 0.44 ? 11.8 : 14.2;
    } else if (input.inspectingStation !== undefined) {
      targetX = to3dX(stations[input.inspectingStation]);
      targetY = 1.8;
      targetZ = 7.5;
    } else {
      targetX = input.local ? to3dX(780) : to3dX(input.robotX) * 0.61;
      targetY = input.local ? 3.15 : input.raised ? 3.2 : 2.42;
      targetZ = input.local ? 11.6 : Math.max(14.2, 20 / this.camera.aspect);
    }
    const lerpAmt = input.motion ? Math.min(1, input.dt / 220) : 1;
    this.camX += (targetX - this.camX) * lerpAmt;
    this.camY += (targetY - this.camY) * lerpAmt;
    this.camZ += (targetZ - this.camZ) * lerpAmt;
    this.camera.position.set(this.camX + 2.3, this.camY + 2.3, this.camZ);
    this.camera.lookAt(this.camX, this.camY - 0.85, 0);

    if(input.hallWheel!==undefined){
      this.valveWheel.rotation.z=input.hallWheel*Math.PI*1.6;
      this.workerGroup.visible=true;
      this.workerGroup.position.set(to3dX(795+(input.gate?60:0)),.1+input.lift*2.45,1);
      this.camera.position.set(1,4.2,Math.max(14,22/this.camera.aspect));
      this.camera.lookAt(0,2,0);
    }
    this.renderer.render(this.scene, this.camera);
    // Same scene and clock, different vantage point. The distant valve never
    // needs to be guessed from a progress bar while operating the lift.
    if (input.local && input.showEcho && input.hallWheel===undefined) {
      const w = this.container.clientWidth,
        h = this.container.clientHeight;
      const width = Math.round(w * 0.21),
        height = Math.round(width / 1.6);
      const eye = to3dX(stations[4]);
      this.echoCamera.position.set(eye - 1.8, 2.3, 4.25);
      this.echoCamera.lookAt(eye + 0.25, 1.1, 0);
      const x = w - width - Math.round(w * 0.03),
        y = h - height - 94;
      this.renderer.setScissorTest(true);
      this.renderer.setScissor(x, y, width, height);
      this.renderer.setViewport(x, y, width, height);
      this.renderer.render(this.scene, this.echoCamera);
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
    }
  }

  debugInfo() {
    const info = this.renderer.info;
    let meshes = 0;
    let visible = 0;
    this.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        meshes++;
        if (o.visible) visible++;
      }
    });
    return {
      calls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      meshes,
      visible,
      cam: this.camera.position.toArray(),
      sceneChildren: this.scene.children.length,
    };
  }

  dispose() {
    this.disposed = true;
    this.scene.traverse((o) => {
      if (o instanceof THREE.Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
      if (
        o instanceof THREE.Mesh ||
        o instanceof THREE.Points ||
        o instanceof THREE.Line
      ) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) m.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

type FinaleCache = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  leftB: THREE.Group;
  rightB: THREE.Group;
  weight: THREE.Mesh;
  botMesh: ReturnType<typeof courier>;
  gate: THREE.Mesh;
  worker: THREE.Group;
  hazard: THREE.MeshStandardMaterial;
  safeMat: THREE.MeshStandardMaterial;
};

export function renderThreeHistories3D(
  canvas: HTMLCanvasElement,
  endTime: number,
  rescued: boolean,
) {
  const host = canvas as HTMLCanvasElement & { __finale?: FinaleCache };
  const w = Math.max(300, canvas.clientWidth || 960);
  const h = Math.max(180, canvas.clientHeight || 260);
  if (!host.__finale) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();
    scene.add(new THREE.HemisphereLight(0xf2f2ec, 0x222629, 1.1));
    const dir = new THREE.DirectionalLight(0xffffff, 1.3);
    dir.position.set(5, 10, 8);
    scene.add(dir);

    const cam = new THREE.PerspectiveCamera(40, w / 3 / h, 0.2, 60);
    cam.position.set(0, 2.2, 11.5);
    cam.lookAt(0, 0.9, 0);

    const steel = new THREE.MeshStandardMaterial({
      color: 0x454b50,
      metalness: 0.7,
      roughness: 0.45,
    });
    const amber = new THREE.MeshStandardMaterial({
      color: 0xd49a45,
      metalness: 0.75,
      roughness: 0.35,
    });
    const hazard = new THREE.MeshStandardMaterial({
      color: 0xc96249,
      emissive: 0x6b2416,
    });
    const safeMat = new THREE.MeshStandardMaterial({
      color: 0x45c4cf,
      emissive: 0x1b6d75,
    });

    const leftB = new THREE.Group();
    leftB.position.set(-2.6, 0, 0);
    const ld = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 1.8), steel);
    ld.position.set(1.3, 0, 0);
    leftB.add(ld);
    const rightB = new THREE.Group();
    rightB.position.set(2.6, 0, 0);
    const rd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 1.8), steel);
    rd.position.set(-1.3, 0, 0);
    rightB.add(rd);
    const weight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.0), amber);
    const botMesh = courier(false);
    botMesh.root.scale.setScalar(0.77);
    for (const dir of [-1, 1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 2.8), steel);
      bank.position.set(4.6 * dir, -1.86, 0);
      scene.add(bank);
      const cog = makeGear(2.45, 0.45, 18, steel);
      cog.position.set(dir * 4.5, 1.25, -3);
      scene.add(cog);
      const support = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 6, 0.32),
        amber,
      );
      support.position.set(dir * 5.3, 2, -1.4);
      scene.add(support);
      for (let j = 0; j < 5; j++) {
        const truss = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.092, 0.12),
          amber,
        );
        truss.rotation.z = (j % 2 ? 1 : -1) * 0.84;
        truss.position.set(-dir * (j + 0.5) * 0.52, -0.38, 0.76);
        (dir === 1 ? rightB : leftB).add(truss);
      }
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.42, 1), steel);
    beam.position.y = 4.85;
    scene.add(beam);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5, 0.1), steel);
    cable.position.y = 2.5;
    weight.add(cable);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.16, 1.08),
      steel,
    );
    stripe.position.y = -0.19;
    weight.add(stripe);
    const gate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.3), hazard);
    gate.position.set(3.4, 1.2, -0.5);
    const worker = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.52), amber);
    torso.position.y = 0.62;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.245), safeMat);
    head.position.y = 1.28;
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.12),
      amber,
    );
    hat.position.y = 1.4;
    worker.add(torso, head, hat);
    worker.position.set(3.9, 0.15, -0.2);
    scene.add(leftB, rightB, weight, botMesh.root, gate, worker);
    host.__finale = {
      renderer,
      scene,
      cam,
      leftB,
      rightB,
      weight,
      botMesh,
      gate,
      worker,
      hazard,
      safeMat,
    };
  }

  const {
    renderer,
    scene,
    cam,
    leftB,
    rightB,
    weight,
    botMesh,
    gate,
    worker,
    hazard,
    safeMat,
  } = host.__finale;

  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    cam.aspect = w / 3 / h;
    cam.updateProjectionMatrix();
  }

  const colW = Math.floor(w / 3);
  renderer.setScissorTest(true);
  for (let i = 0; i < 3; i++) {
    const fixed = i > 0;
    const safe = i === 2 && rescued;
    const p = pose(endTime, fixed);
    const rad = (p.angle * Math.PI) / 180;
    leftB.rotation.z = -rad;
    rightB.rotation.z = rad;
    weight.position.set(0, 3.6 - p.drop * 0.015, 0);
    botMesh.update(
      endTime * 4800,
      {
        x: (p.x - 720) / 115,
        y: 0.15,
        walking: p.x > 330 && p.x < 1050,
        facing: 1,
        reaction: fixed ? "relief" : "alarm",
      },
      true,
    );
    botMesh.root.position.z = 0.6;
    gate.position.set(
      4.55,
      safe ? 2.35 : 2.35 - 1.42 * Math.min(1, endTime * 2),
      0.25,
    );
    cam.position.z = Math.max(11.5, 16 / cam.aspect);
    cam.lookAt(0, 1.15, 0);
    gate.material = safe ? safeMat : hazard;
    worker.position.x = safe ? 3.9 + endTime * 1.45 : 3.9;
    scene.background = new THREE.Color(
      safe ? 0x1a2626 : fixed ? 0x221f19 : 0x16181a,
    );
    renderer.setViewport(i * colW, 0, colW, h);
    renderer.setScissor(i * colW, 0, colW, h);
    renderer.render(scene, cam);
  }
  renderer.setScissorTest(false);
}
