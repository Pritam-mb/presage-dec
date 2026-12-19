import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export class Inspector3D {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(40, 550 / 240, 0.1, 40);
  private readonly root = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private interactiveMeshes: THREE.Mesh[] = [];
  private builtKey = "";

  constructor(
    canvas: HTMLCanvasElement,
    onHoverLabel: (label: string) => void,
    onPartClick: (role: string) => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene.background = new THREE.Color(0x1b1e21);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    this.scene.environmentIntensity = 0.9;
    pmrem.dispose();
    this.scene.add(new THREE.HemisphereLight(0xf6f6f2, 0x262a2e, 1.1));
    const key = new THREE.DirectionalLight(0xfffcf5, 1.6);
    key.position.set(4, 7, 6);
    const rim = new THREE.DirectionalLight(0x45c4cf, 0.7);
    rim.position.set(-5, -2, -6);
    this.scene.add(key, rim, this.root);

    canvas.addEventListener("pointermove", (e) => {
      const hit = this.pick(canvas, e);
      onHoverLabel(hit ? String(hit.userData.label || "") : "");
      canvas.style.cursor = hit ? "pointer" : "grab";
    });
    const start = new THREE.Vector2();
    canvas.addEventListener("pointerdown", (e) =>
      start.set(e.clientX, e.clientY),
    );
    canvas.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return;
      const hit = this.pick(canvas, e);
      if (hit && hit.userData.role) onPartClick(String(hit.userData.role));
    });
  }

  private pick(canvas: HTMLCanvasElement, e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    return hits[0]?.object ?? null;
  }

  render(
    part: number,
    time: number,
    angle: number,
    tilt: number,
    zoom: number,
    opened: boolean,
    crossedWiring: boolean,
  ) {
    const stateBucket =
      part === 0
        ? time < 0.12
          ? "0a"
          : "0b"
        : part === 1
          ? time >= 0.5
            ? "1b"
            : "1a"
          : part === 2
            ? time >= 0.66
              ? "2b"
              : "2a"
            : `6-${crossedWiring}`;

    const key = `${part}-${opened}-${stateBucket}`;
    if (this.builtKey !== key) {
      this.builtKey = key;
      this.rebuild(part, time, opened, crossedWiring);
    }

    const shaft = this.root.getObjectByName("shaft");
    if (shaft) shaft.position.x = -Math.min(1, time / 0.12) * 0.38;
    for (const name of ["primary", "secondary"]) {
      const gear = this.root.getObjectByName(name);
      if (gear)
        gear.rotation.y = Math.min(time, 0.5) * (name === "primary" ? 4 : -6.4);
    }
    this.root.rotation.set(tilt, angle, 0);
    this.camera.position.set(0, 0.2, 6.2 / zoom);
    this.camera.lookAt(0, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }

  private rebuild(
    part: number,
    time: number,
    opened: boolean,
    crossedWiring: boolean,
  ) {
    this.clearModel();
    this.interactiveMeshes = [];

    const steel = new THREE.MeshStandardMaterial({
      color: 0x52585c,
      roughness: 0.48,
      metalness: 0.78,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x2a2f33,
      roughness: 0.65,
      metalness: 0.65,
    });
    const brass = new THREE.MeshStandardMaterial({
      color: 0xd49a45,
      roughness: 0.32,
      metalness: 0.82,
    });
    const cyan = new THREE.MeshStandardMaterial({
      color: 0x45c4cf,
      emissive: 0x1b6d75,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.5,
    });
    const hazard = new THREE.MeshStandardMaterial({
      color: 0xc96249,
      emissive: 0x6b2416,
      emissiveIntensity: 0.45,
      roughness: 0.45,
      metalness: 0.6,
    });

    const addPart = (mesh: THREE.Mesh, role?: string, label?: string) => {
      if (role) {
        mesh.userData.role = role;
        mesh.userData.label = label ?? role;
        this.interactiveMeshes.push(mesh);
      }
      this.root.add(mesh);
      return mesh;
    };

    // Base plate
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.8), dark);
    base.position.y = -1.05;
    this.root.add(base);

    if (part === 0) {
      // Counterweight lock / Pin assembly
      for (const x of [-0.95, 0.95]) {
        const bracket = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 1.3, 0.7),
          steel,
        );
        bracket.position.set(x, -0.25, 0);
        this.root.add(bracket);
      }
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 3.1, 16),
        brass,
      );
      shaft.name = "shaft";
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(-time * 0.38, 0.15, 0);
      addPart(shaft, "clue", "Retaining pin shaft");

      const keeper = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.72, 0.52),
        time < 0.12 ? cyan : hazard,
      );
      keeper.position.set(1.12, time < 0.12 ? 0.18 : -0.62, -0.32);
      keeper.rotation.z = time < 0.12 ? 0 : 0.45;
      addPart(
        keeper,
        "clue",
        time < 0.12 ? "Safety keeper (seated)" : "Safety keeper (slipped!)",
      );
    } else if (part === 1) {
      // Gear housing
      const mainGear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 0.36, 18),
        brass,
      );
      mainGear.rotation.x = Math.PI / 2;
      mainGear.position.set(-0.55, 0, 0);
      addPart(mainGear, "clue", "Drive gear");

      const secGear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.56, 0.36, 14),
        time >= 0.5 ? hazard : steel,
      );
      secGear.rotation.x = Math.PI / 2;
      secGear.position.set(0.82, time >= 0.5 ? -0.22 : -0.1, 0);
      secGear.rotation.z = time >= 0.5 ? 0.32 : 0;
      for (const [gear, r, n, name] of [
        [mainGear, 0.92, 16, "primary"],
        [secGear, 0.56, 10, "secondary"],
      ] as const) {
        gear.name = name;
        for (let i = 0; i < n; i++) {
          const a = (2 * Math.PI * i) / n;
          const broken = gear === secGear && time >= 0.5 && i < 3;
          const tooth = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.32, 0.16),
            broken ? hazard : steel,
          );
          tooth.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
          tooth.rotation.y = -a;
          tooth.rotation.z = broken ? 0.74 : 0;
          gear.add(tooth);
        }
        const axle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.23, 0.23, 0.54, 12),
          dark,
        );
        gear.add(axle);
      }
      addPart(
        secGear,
        "clue",
        time >= 0.5 ? "Buckled gear teeth (2.40 s)" : "Secondary gear",
      );
    } else if (part === 2) {
      // Cable anchor
      const anchor = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.55, 0.7),
        steel,
      );
      anchor.position.set(0, -0.6, 0);
      this.root.add(anchor);

      for (let i = 0; i < 6; i++) {
        const frayed = time >= 0.66 && i % 2 === 1;
        const strand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, frayed ? 0.95 : 1.9, 8),
          frayed ? hazard : brass,
        );
        strand.position.set(-0.5 + i * 0.2, frayed ? -0.1 : 0.35, 0);
        if (frayed) strand.rotation.z = 0.25 * (i % 3 ? 1 : -1);
        addPart(
          strand,
          "clue",
          frayed ? "Frayed strand (3.17 s)" : "Tension cable",
        );
      }
    } else {
      // Distributor
      for (const x of [-0.85, 0.85]) {
        const bus = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 1.85, 0.45),
          brass,
        );
        bus.position.set(x, -0.05, 0);
        addPart(bus, "clue", x < 0 ? "Relief bus" : "Main bus");
      }
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 0.3), cyan);
      strap.position.set(crossedWiring ? 0.82 : -0.82, -0.1, -0.55);
      addPart(strap, "clue", "Rear vent copper strap");

      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.22, 0.28),
        steel,
      );
      bridge.position.set(0, 0.2, 0.25);
      this.root.add(bridge);
    }

    // Removable outer housing cover
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 2.05, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x3b4145,
        roughness: 0.55,
        metalness: 0.72,
        transparent: opened,
        opacity: opened ? 0.3 : 1,
      }),
    );
    cover.position.set(0, opened ? 1.55 : -0.02, opened ? 0.3 : 0.65);
    for (const x of [-1.32, 1.32])
      for (const y of [-0.79, 0.79]) {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.083, 0.083, 0.065, 6),
          brass,
        );
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(x, y, 0.09);
        cover.add(bolt);
      }
    for (let i = -3; i <= 3; i++) {
      const vent = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.56, 0.045),
        dark,
      );
      vent.position.set(i * 0.25, 0.19, 0.076);
      vent.rotation.z = -0.26;
      cover.add(vent);
    }
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.09, 0.03),
      brass,
    );
    stripe.position.set(0, -0.56, 0.08);
    cover.add(stripe);
    addPart(cover, "cover", opened ? "Replace cover" : "Remove cover");
  }

  private clearModel() {
    const mats = new Set<THREE.Material>();
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        for (const mat of [obj.material].flat()) mats.add(mat);
      }
    });
    mats.forEach((m) => m.dispose());
    this.root.clear();
  }

  dispose() {
    this.clearModel();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
