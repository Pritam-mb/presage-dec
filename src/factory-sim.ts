export type Vec2 = { x: number; z: number };

export type Wall = {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
  glass?: boolean;
  label?: string;
};

export type EchoFrame = {
  t: number; // loop time in seconds (0..LOOP_SECONDS)
  x: number;
  z: number;
  yaw: number;
  walking: boolean;
  holding: boolean;
};

export type EchoTrack = {
  id: number;
  color: "cyan" | "amber";
  frames: EchoFrame[];
};

export type CrateState = {
  id: number;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
};

export type FactoryEvent =
  | "impact"
  | "doorOpen"
  | "doorClose"
  | "breaker"
  | "valve"
  | "plate"
  | "rescue"
  | "explode"
  | "crushed"
  | "echoStart"
  | "echoCommit"
  | "rewind"
  | "foot";

export const FACTORY_BOUNDS = { x: 18.8, z: 10.6 };
export let LOOP_SECONDS = 45;
export const PLAYER_RADIUS = 0.56;
export const CRATE_HALF = 0.56;

export type ScenarioId = "boiler" | "scramble" | "sabotage";
export type MapId = "foundry" | "vault" | "yard";
export type TaskId = "rescue" | "shutdown" | "echo";
export type KeySpotId = "conveyor" | "silo" | "bench" | "shelves";
export const KEY_SPOTS: Record<KeySpotId, { label: string; x: number; z: number; r: number }> = {
  conveyor: { label: "West Conveyor", x: -16.0, z: -3.8, r: 1.7 },
  silo: { label: "Furnace Silo", x: -16.2, z: -8.6, r: 1.7 },
  bench: { label: "Tool Bench", x: -13.6, z: -8.9, r: 1.7 },
  shelves: { label: "East Shelves", x: 16.0, z: -7.8, r: 1.7 },
};

export type FuseState = { id: number; x: number; z: number; collected: boolean };

export type SabotageConfig = {
  scenario: ScenarioId;
  mapId?: MapId;
  taskId?: TaskId;
  keySpot?: KeySpotId;
  customKeyPos?: Vec2 | null;
  customWalls?: Vec2[];
  customCrates?: Vec2[];
  durationSec?: number;
  clue?: string;
  crateLayout?: "standard" | "wide" | "blocked";
};

export function getMapWalls(mapId: MapId): Wall[] {
  if (mapId === "vault") {
    return [
      // Central fortified vault ring around Boiler!
      { x0: -5.4, x1: -4.7, z0: -4.4, z1: 3.4, h: 3.3, label: "wall" },
      { x0: 4.7, x1: 5.4, z0: -4.4, z1: 3.4, h: 3.3, label: "wall" },
      { x0: -5.4, x1: 5.4, z0: -5.0, z1: -4.3, h: 3.3, glass: true, label: "glass" },
      // East wing security baffle
      { x0: 10.2, x1: 10.9, z0: -1.8, z1: 7.4, h: 3.1, label: "wall" },
      // West tunnel baffle
      { x0: -11.4, x1: -10.7, z0: -9.0, z1: -0.6, h: 3.1, label: "wall" },
      // Central boiler pedestal
      { x0: -2.5, x1: 2.1, z0: -2.3, z1: 1.55, h: 3.2, label: "boiler" },
    ];
  }
  if (mapId === "yard") {
    return [
      // Staggered industrial shipping-container maze!
      { x0: -10.8, x1: -9.9, z0: -6.2, z1: 2.6, h: 3.1, label: "wall" },
      { x0: -5.2, x1: 1.2, z0: 4.2, z1: 5.0, h: 3.0, label: "wall" },
      { x0: 1.8, x1: 2.7, z0: -9.8, z1: -2.8, h: 3.2, glass: true, label: "glass" },
      { x0: 9.6, x1: 10.5, z0: -2.2, z1: 6.4, h: 3.1, label: "wall" },
      { x0: 5.2, x1: 14.0, z0: -6.6, z1: -5.9, h: 3.0, label: "wall" },
      // Boiler core pedestal
      { x0: -2.5, x1: 2.1, z0: -2.3, z1: 1.55, h: 3.2, label: "boiler" },
    ];
  }
  return WALLS;
}

export const TASK_SPOTS = {
  vaultFuses: [
    { x: -14.8, z: -7.2 },
    { x: 14.8, z: 6.6 },
    { x: 0.0, z: -8.0 },
  ],
  yardFuses: [
    { x: -13.2, z: -7.6 },
    { x: 4.8, z: 7.4 },
    { x: 14.8, z: -8.4 },
  ],
  foundryFuses: [
    { x: -14.6, z: -7.4 },
    { x: -2.0, z: 7.8 },
    { x: 15.2, z: 6.8 },
  ],
  switchA: { x: -11.4, z: 5.6, r: 1.55 },
  switchB: { x: 11.4, z: -5.8, r: 1.55 },
};

export const SPOTS = {
  spawn: { x: -15.2, z: 3.4 },
  valveA: { x: -11.8, z: 7.4, r: 1.55 },
  plateB: { x: -2.0, z: 7.6, r: 1.35 },
  breaker: { x: -12.6, z: -7.2, r: 1.55 },
  press: { x: 8.6, z: 2.8, halfX: 1.6, halfZ: 1.05 },
  press2: { x: 13.8, z: 2.8 },
  door: { x: 8.6, z: -2.6, halfX: 1.85, halfZ: 0.38 },
  gateSwitch: { x: 8.6, z: -7.0, r: 1.55 },
  worker: { x: 14.8, z: -7.2 },
  boiler: { x: -0.2, z: -0.4 },
  ladderW: { x: -5.8, z: -3.6, r: 1.3 },
  ladderE: { x: 3.8, z: -3.6, r: 1.3 },
  coolant: { x: -0.2, z: -4.8, r: 1.5 },
};

export const MEZZANINE = {
  x0: -7.2,
  x1: 5.2,
  z0: -6.0,
  z1: -3.4,
  y: 2.65,
};

export const WALLS: Wall[] = [
  // Boiler core pedestal
  { x0: -2.5, x1: 2.1, z0: -2.3, z1: 1.55, h: 3.2, label: "boiler" },
  // Divider between Turbine Hall (NW) and Gantry Bay (NE) — glass observation window!
  {
    x0: -2.3,
    x1: -1.7,
    z0: -11.2,
    z1: -2.3,
    h: 3.4,
    glass: true,
    label: "glass",
  },
  // North partition flanking the Blast Door (doorway x: 6.7 .. 10.5)
  { x0: 2.0, x1: 6.7, z0: -2.9, z1: -2.3, h: 3.3, label: "wall" },
  { x0: 10.5, x1: 19.6, z0: -2.9, z1: -2.3, h: 3.3, label: "wall" },
];

export type FactorySnapshot = {
  time: number;
  durationSec: number;
  scenario: ScenarioId;
  mapId: MapId;
  taskId: TaskId;
  mapVersion: number;
  walls: Wall[];
  customWalls: Vec2[];
  fuses: FuseState[];
  switchAActive: boolean;
  switchBActive: boolean;
  keyRequired: boolean;
  hasKey: boolean;
  keyPos: Vec2;
  clue: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walking: boolean;
  holding: boolean;
  onMezzanine: boolean;
  cooled: boolean;
  crushed: boolean;
  rescued: boolean;
  exploded: boolean;
  valveOpen: boolean;
  plateActive: boolean;
  doorOpen: number; // 0 closed .. 1 open
  pressHeight: number; // 0 slammed .. 1 retracted high
  breakerOn: boolean;
  gateOpen: boolean;
  boilerHeat: number; // 0..1 rises as countdown approaches 0
  workerProgress: number; // 0 in cage .. 1 running free
  recording: boolean;
  direction: number; // -1 rewind, 0 hold, +1 forward
  echoes: EchoTrack[];
  crates: CrateState[];
  shake: number;
  hint: string;
  zone: string;
  hintTarget: Vec2 | null;
  nearPrompt: string | null;
  steps: { label: string; done: boolean; bonus?: boolean }[];
};

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function dist(ax: number, az: number, bx: number, bz: number) {
  return Math.hypot(ax - bx, az - bz);
}

function pushOutRect(
  x: number,
  z: number,
  r: number,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
): Vec2 {
  const cx = clamp(x, x0, x1);
  const cz = clamp(z, z0, z1);
  const dx = x - cx;
  const dz = z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return { x, z };
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    const push = r - d;
    return { x: x + (dx / d) * push, z: z + (dz / d) * push };
  }
  // Inside rect: push out along nearest edge
  const left = Math.abs(x - x0);
  const right = Math.abs(x1 - x);
  const top = Math.abs(z - z0);
  const bottom = Math.abs(z1 - z);
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: x0 - r, z };
  if (m === right) return { x: x1 + r, z };
  if (m === top) return { x, z: z0 - r };
  return { x, z: z1 + r };
}

export function sampleEcho(track: EchoTrack, t: number): EchoFrame | null {
  const frames = track.frames;
  if (!frames.length) return null;
  if (t < frames[0].t || t > frames[frames.length - 1].t + 0.15) return null;
  if (t >= frames[frames.length - 1].t) {
    const last = frames[frames.length - 1];
    return { ...last, walking: false };
  }
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const u = clamp((t - a.t) / Math.max(1e-5, b.t - a.t), 0, 1);
  // Shortest-angle yaw lerp
  let dy = b.yaw - a.yaw;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  return {
    t,
    x: a.x + (b.x - a.x) * u,
    z: a.z + (b.z - a.z) * u,
    yaw: a.yaw + dy * u,
    walking: b.walking,
    holding: a.holding || b.holding,
  };
}

export class FactorySim {
  time = 0; // elapsed seconds inside loop (0 -> durationSec)
  scenario: ScenarioId = "boiler";
  mapId: MapId = "foundry";
  taskId: TaskId = "rescue";
  mapVersion = 1;
  activeWalls: Wall[] = WALLS;
  customWalls: Vec2[] = [];
  customCrates: Vec2[] = [];
  customKeyPos: Vec2 | null = null;
  fuses: FuseState[] = [];
  switchAActive = false;
  switchBActive = false;
  durationSec = 45;
  keySpot: KeySpotId = "bench";
  keyRequired = false;
  hasKey = true;
  clue = "";
  crateLayout: NonNullable<SabotageConfig["crateLayout"]> = "standard";
  x = SPOTS.spawn.x;
  y = 0;
  z = SPOTS.spawn.z;
  yaw = Math.PI / 2; // facing East toward the factory
  walking = false;
  holding = false;
  onMezzanine = false;
  cooled = false;
  crushed = false;
  rescued = false;
  exploded = false;
  breakerOn = false;
  gateOpen = false;
  doorOpen = 0;
  pressHeight = 1;
  valveOpen = false;
  plateActive = false;
  workerProgress = 0;
  recording = false;
  direction = 1; // +1 play, 0 hold, -1 rewind
  shake = 0;
  echoes: EchoTrack[] = [];
  crates: CrateState[] = [];
  private activeRec: EchoFrame[] = [];
  private recStart = 0;
  private recLastSample = -1;
  private wasPressLow = false;
  private wasDoorOpen = false;
  private wasValve = false;
  private wasPlate = false;
  private footDist = 0;
  private breakerTime = Infinity;
  private coolantTime = Infinity;
  events: FactoryEvent[] = [];

  constructor() {
    this.fullReset();
  }

  configure(cfg: Partial<SabotageConfig>) {
    if (cfg.scenario) this.scenario = cfg.scenario;
    if (cfg.mapId) this.mapId = cfg.mapId;
    if (cfg.taskId) this.taskId = cfg.taskId;
    if (cfg.keySpot) this.keySpot = cfg.keySpot;
    if (cfg.customKeyPos !== undefined) this.customKeyPos = cfg.customKeyPos;
    if (cfg.customWalls !== undefined) {
      this.customWalls = cfg.customWalls.map((p) => ({ x: p.x, z: p.z }));
    }
    if (cfg.customCrates !== undefined) {
      this.customCrates = cfg.customCrates.map((p) => ({ x: p.x, z: p.z }));
    }
    if (cfg.durationSec) {
      this.durationSec = clamp(cfg.durationSec, 30, 120);
      LOOP_SECONDS = this.durationSec;
    }
    if (cfg.clue !== undefined) this.clue = cfg.clue.trim().slice(0, 80);
    if (cfg.crateLayout) this.crateLayout = cfg.crateLayout;
    this.keyRequired = this.scenario !== "boiler";
    this.rebuildWalls();
    this.mapVersion++;
    this.fullReset();
  }

  private rebuildWalls() {
    const base = getMapWalls(this.mapId);
    const custom: Wall[] = this.customWalls.map((p) => ({
      x0: p.x - 0.85,
      x1: p.x + 0.85,
      z0: p.z - 0.85,
      z1: p.z + 0.85,
      h: 2.35,
      label: "custom",
    }));
    this.activeWalls = [...base, ...custom];
  }

  private getKeyPos(): Vec2 {
    if (this.customKeyPos) return this.customKeyPos;
    const kp = KEY_SPOTS[this.keySpot];
    return { x: kp.x, z: kp.z };
  }

  fullReset() {
    this.echoes = [];
    this.hasKey = !this.keyRequired;
    const layouts: Record<NonNullable<SabotageConfig["crateLayout"]>, [number, number][]> = {
      standard: [
        [-6.8, 6.2],
        [2.4, 6.8],
        [-9.8, -2.0],
        [-13.6, 0.4],
      ],
      wide: [
        [-9.6, 4.8],
        [5.8, 6.6],
        [-11.4, -3.4],
        [-4.2, 6.4],
      ],
      blocked: [
        [-11.6, -4.4],
        [-5.2, 5.2],
        [2.8, 4.8],
        [-8.0, 2.2],
      ],
    };
    const baseCrates = layouts[this.crateLayout].map(([cx, cz]) => ({ x: cx, z: cz }));
    const allCrates = [...baseCrates, ...this.customCrates];
    this.crates = allCrates.map((c, id) => ({
      id,
      x: c.x,
      z: c.z,
      homeX: c.x,
      homeZ: c.z,
    }));
    this.rebuildWalls();
    this.resetLoop(false);
  }

  resetLoop(keepEchoes = true) {
    this.time = 0;
    this.x = this.mapId === "vault" ? -0.2 : SPOTS.spawn.x;
    this.y = 0;
    this.z = this.mapId === "vault" ? 7.6 : SPOTS.spawn.z;
    this.yaw = this.mapId === "vault" ? Math.PI : Math.PI / 2;
    this.walking = false;
    this.holding = false;
    this.onMezzanine = false;
    this.cooled = false;
    this.hasKey = !this.keyRequired;
    this.switchAActive = false;
    this.switchBActive = false;
    const fuseSpots =
      this.mapId === "vault"
        ? TASK_SPOTS.vaultFuses
        : this.mapId === "yard"
          ? TASK_SPOTS.yardFuses
          : TASK_SPOTS.foundryFuses;
    this.fuses = fuseSpots.map((p, id) => ({
      id,
      x: p.x,
      z: p.z,
      collected: false,
    }));
    this.crushed = false;
    this.rescued = false;
    this.exploded = false;
    this.breakerOn = false;
    this.breakerTime = Infinity;
    this.coolantTime = Infinity;
    this.gateOpen = false;
    this.doorOpen = 0;
    this.pressHeight = 1;
    this.valveOpen = false;
    this.plateActive = false;
    this.workerProgress = 0;
    this.direction = 1;
    this.shake = 0;
    this.wasPressLow = false;
    this.wasDoorOpen = false;
    this.wasValve = false;
    this.wasPlate = false;
    this.footDist = 0;
    this.recording = false;
    this.activeRec = [];
    this.recLastSample = -1;
    if (!keepEchoes) this.echoes = [];
    for (const c of this.crates) {
      c.x = c.homeX;
      c.z = c.homeZ;
    }
  }

  clearEchoes() {
    this.echoes = [];
    this.recording = false;
    this.activeRec = [];
  }

  toggleRecording() {
    if (this.rescued) return false;
    if (!this.recording) {
      this.recording = true;
      this.direction = 1;
      this.recStart = this.time;
      this.recLastSample = -1;
      this.activeRec = [
        {
          t: this.time,
          x: this.x,
          z: this.z,
          yaw: this.yaw,
          walking: this.walking,
          holding: this.holding,
        },
      ];
      this.events.push("echoStart");
      return true;
    }
    this.commitRecordingAndRewind();
    return false;
  }

  commitRecordingAndRewind() {
    if (!this.recording) return;
    if (this.activeRec.length > 0) {
      const end: EchoFrame = {
        t: this.time,
        x: this.x,
        z: this.z,
        yaw: this.yaw,
        walking: false,
        holding: this.holding,
      };
      this.activeRec.push(end);
      const nextColor: "cyan" | "amber" =
        this.echoes.length % 2 === 0 ? "cyan" : "amber";
      const track: EchoTrack = {
        id: Date.now() + this.echoes.length,
        color: nextColor,
        frames: this.activeRec,
      };
      // Keep up to 2 most recent Echoes so players can layer Valve + Plate/Breaker!
      this.echoes = [...this.echoes.slice(-1), track];
    }
    this.recording = false;
    this.activeRec = [];
    this.events.push("echoCommit");
    this.rewindToStart();
  }

  rewindToStart() {
    this.events.push("rewind");
    // Rewind smoothly back to start of loop while preserving Echoes & Crate homes
    this.resetLoop(true);
    this.direction = 1;
  }

  interact() {
    if (this.crushed || this.exploded || this.rescued) return false;
    // Climb up/down West or East industrial ladders onto the Mezzanine Catwalk
    const nearLadderW =
      dist(this.x, this.z, SPOTS.ladderW.x, SPOTS.ladderW.z) <= SPOTS.ladderW.r;
    const nearLadderE =
      dist(this.x, this.z, SPOTS.ladderE.x, SPOTS.ladderE.z) <= SPOTS.ladderE.r;
    if (nearLadderW || nearLadderE) {
      this.onMezzanine = !this.onMezzanine;
      this.x = nearLadderW ? SPOTS.ladderW.x : SPOTS.ladderE.x;
      this.z = this.onMezzanine ? MEZZANINE.z1 - 0.85 : SPOTS.ladderW.z + 0.35;
      this.events.push("foot");
      return true;
    }
    // Pull Coolant Relief Valve on the Upper Mezzanine (cuts reactor heat & gives bonus time!)
    if (
      this.onMezzanine &&
      !this.cooled &&
      dist(this.x, this.z, SPOTS.coolant.x, SPOTS.coolant.z) <= SPOTS.coolant.r
    ) {
      this.cooled = true;
      this.coolantTime = this.time;
      this.shake = Math.max(this.shake, 0.25);
      this.events.push("valve");
      return true;
    }
    // Collect Power Fuse in Shutdown task!
    if (this.taskId === "shutdown" && !this.onMezzanine) {
      for (const f of this.fuses) {
        if (!f.collected && dist(this.x, this.z, f.x, f.z) <= 1.85) {
          f.collected = true;
          this.events.push("valve");
          if (this.fuses.every((ff) => ff.collected)) {
            this.gateOpen = true;
            this.rescued = true;
            this.events.push("rescue");
          }
          return true;
        }
      }
    }
    // Collect hidden Master Keycard (required in Scramble & 2v2 Sabotage rounds!)
    const kp = this.getKeyPos();
    if (
      this.keyRequired &&
      !this.hasKey &&
      !this.onMezzanine &&
      dist(this.x, this.z, kp.x, kp.z) <= 1.85
    ) {
      this.hasKey = true;
      this.shake = Math.max(this.shake, 0.18);
      this.events.push("breaker");
      return true;
    }
    // Pull Power Breaker in NW bay (main floor only)
    if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.breaker.x, SPOTS.breaker.z) <= SPOTS.breaker.r
    ) {
      if (this.taskId === "shutdown") {
      const left = this.fuses.filter((f) => !f.collected);
      return {
        text:
          left.length > 0
            ? `Pull ${left.length} remaining power fuse${left.length === 1 ? "" : "s"}.`
            : "Shutdown complete.",
        target: left[0] ? { x: left[0].x, z: left[0].z } : null,
        prompt,
      };
    }
    if (this.taskId === "echo") {
      const needA = !this.switchAActive;
      const needB = !this.switchBActive;
      return {
        text:
          this.keyRequired && !this.hasKey
            ? this.clue
              ? `Find the keycard — “${this.clue}”`
              : "Find the hidden keycard first."
            : needA || needB
              ? "Hold Switch A and Switch B together (Echo or Crate)."
              : "Containment open.",
        target: needA
          ? { x: TASK_SPOTS.switchA.x, z: TASK_SPOTS.switchA.z }
          : { x: TASK_SPOTS.switchB.x, z: TASK_SPOTS.switchB.z },
        prompt,
      };
    }
    if (this.keyRequired && !this.hasKey) {
        return false;
      }
      if (!this.breakerOn) {
        this.breakerOn = true;
        this.breakerTime = this.time;
        this.shake = Math.max(this.shake, 0.35);
        this.events.push("breaker");
        return true;
      }
    }
    // Pull Gantry Gate Release Switch in NE bay
    if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.gateSwitch.x, SPOTS.gateSwitch.z) <=
        SPOTS.gateSwitch.r
    ) {
      if (this.breakerOn && !this.gateOpen) {
        this.gateOpen = true;
        this.rescued = true;
        this.shake = Math.max(this.shake, 0.4);
        this.events.push("rescue");
        return true;
      }
    }
    // Valve A quick-turn (also auto-holds while standing in ring!)
    if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.valveA.x, SPOTS.valveA.z) <= SPOTS.valveA.r
    ) {
      this.holding = !this.holding;
      return true;
    }
    return false;
  }

  private resolveCollisions(
    x: number,
    z: number,
    radius: number,
    includeCrates = false,
    skipCrateId = -1,
  ): Vec2 {
    let nx = clamp(x, -FACTORY_BOUNDS.x, FACTORY_BOUNDS.x);
    let nz = clamp(z, -FACTORY_BOUNDS.z, FACTORY_BOUNDS.z);
    for (const w of this.activeWalls) {
      const p = pushOutRect(nx, nz, radius, w.x0, w.x1, w.z0, w.z1);
      nx = p.x;
      nz = p.z;
    }
    // Closed Blast Door blocks corridor (Foundry map rescue mode only!)
    if (this.mapId === "foundry" && this.taskId === "rescue" && this.doorOpen < 0.72) {
      const d = SPOTS.door;
      const p = pushOutRect(
        nx,
        nz,
        radius,
        d.x - d.halfX,
        d.x + d.halfX,
        d.z - d.halfZ,
        d.z + d.halfZ,
      );
      nx = p.x;
      nz = p.z;
    }
    if (includeCrates) {
      for (const c of this.crates) {
        if (c.id === skipCrateId) continue;
        const p = pushOutRect(
          nx,
          nz,
          radius,
          c.x - CRATE_HALF,
          c.x + CRATE_HALF,
          c.z - CRATE_HALF,
          c.z + CRATE_HALF,
        );
        nx = p.x;
        nz = p.z;
      }
    }
    return { x: nx, z: nz };
  }

  step(
    dtSec: number,
    inputX: number, // -1..+1 (world X: A/D)
    inputZ: number, // -1..+1 (world Z: W=-1 north, S=+1 south)
    timeDir: number, // -1 rewind, 0 hold, +1 forward
  ) {
    const dt = Math.min(0.05, Math.max(0, dtSec));
    this.events = [];
    this.shake = Math.max(0, this.shake - dt * 1.9);

    if (this.rescued) {
      this.workerProgress = clamp(this.workerProgress + dt * 0.6, 0, 1);
      this.doorOpen = clamp(this.doorOpen + dt * 2.5, 0, 1);
      this.pressHeight = clamp(this.pressHeight + dt * 2, 0, 1);
      this.walking = false;
      return;
    }

    // Rewind clock smoothly when player holds Q or inhales in live breath mode
    if (timeDir < 0) {
      this.direction = -1;
      this.time = Math.max(0, this.time - dt * 2.6);
      this.crushed = false;
      this.exploded = false;
      if (this.time < this.breakerTime) this.breakerOn = false;
      if (this.time < this.coolantTime) this.cooled = false;
      // Restore crates smoothly toward home when rewinding near start
      if (this.time < 0.2) {
        for (const c of this.crates) {
          c.x = c.homeX;
          c.z = c.homeZ;
        }
      }
      this.updateWorldMechanics(dt, true);
      this.walking = false;
      return;
    }

    if (timeDir === 0) {
      this.direction = 0;
      this.walking = false;
      return;
    }

    if (this.crushed || this.exploded) {
      this.walking = false;
      return;
    }

    // Smooth vertical height tween when climbing ladders to Mezzanine
    const targetY = this.onMezzanine ? MEZZANINE.y : 0;
    this.y += (targetY - this.y) * Math.min(1, dt * 10);
    if (Math.abs(targetY - this.y) < 0.02) this.y = targetY;

    this.direction = 1;
    // Cooling the Boiler on the Mezzanine slows countdown buildup by 40%!
    const clockRate = this.cooled ? 0.6 : 1.0;
    this.time = Math.min(this.durationSec, this.time + dt * clockRate);
    if (this.time >= this.durationSec) {
      this.exploded = true;
      this.shake = 1.0;
      this.events.push("explode");
      return;
    }

    // Move player in full 3D (X/Z) with smooth sliding collision + crate pushing
    const len = Math.hypot(inputX, inputZ);
    this.walking = len > 0.05;
    if (this.walking) {
      const speed = 5.6;
      const vx = (inputX / len) * speed;
      const vz = (inputZ / len) * speed;
      const prevX = this.x;
      const prevZ = this.z;
      this.x += vx * dt;
      this.z += vz * dt;
      this.yaw = Math.atan2(vx, vz);

      // Push any crate we touch (ground floor only)
      if (!this.onMezzanine) {
        for (const c of this.crates) {
          const dx = this.x - c.x;
          const dz = this.z - c.z;
          const minD = PLAYER_RADIUS + CRATE_HALF;
          if (Math.abs(dx) < minD && Math.abs(dz) < minD) {
            const pushX = Math.abs(dx) > Math.abs(dz) ? -Math.sign(dx || 1) : 0;
            const pushZ = Math.abs(dz) >= Math.abs(dx) ? -Math.sign(dz || 1) : 0;
            const next = this.resolveCollisions(
              c.x + pushX * speed * 0.65 * dt,
              c.z + pushZ * speed * 0.65 * dt,
              CRATE_HALF,
              true,
              c.id,
            );
            c.x = next.x;
            c.z = next.z;
            const pushedOut = pushOutRect(
              this.x,
              this.z,
              PLAYER_RADIUS,
              c.x - CRATE_HALF,
              c.x + CRATE_HALF,
              c.z - CRATE_HALF,
              c.z + CRATE_HALF,
            );
            this.x = pushedOut.x;
            this.z = pushedOut.z;
          }
        }
      }

      if (this.onMezzanine) {
        this.x = clamp(this.x, MEZZANINE.x0 + 0.55, MEZZANINE.x1 - 0.55);
        this.z = clamp(this.z, MEZZANINE.z0 + 0.5, MEZZANINE.z1 - 0.45);
      } else {
        const resolved = this.resolveCollisions(this.x, this.z, PLAYER_RADIUS);
        this.x = resolved.x;
        this.z = resolved.z;
      }

      this.footDist += Math.hypot(this.x - prevX, this.z - prevZ);
      if (this.footDist > 1.35) {
        this.footDist = 0;
        this.events.push("foot");
      }
    }

    // Auto-hold Steam Valve A while standing on its glowing wheel ring (ground floor only)
    this.holding =
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.valveA.x, SPOTS.valveA.z) <= SPOTS.valveA.r;

    // Record player path into active Echo tape
    if (this.recording && this.time - this.recLastSample >= 0.05) {
      this.recLastSample = this.time;
      this.activeRec.push({
        t: this.time,
        x: this.x,
        z: this.z,
        yaw: this.yaw,
        walking: this.walking,
        holding: this.holding,
      });
      if (this.time - this.recStart >= 22) {
        this.commitRecordingAndRewind();
        return;
      }
    }

    this.updateWorldMechanics(dt, false);
  }

  private updateWorldMechanics(dt: number, rewinding: boolean) {
    // Check Echoes for presence on Valve A & Plate B
    const activeEchoFrames = this.echoes
      .map((e) => sampleEcho(e, this.time))
      .filter((f): f is EchoFrame => !!f);

    const playerOnValve =
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.valveA.x, SPOTS.valveA.z) <= SPOTS.valveA.r;
    const echoOnValve = activeEchoFrames.some(
      (f) => dist(f.x, f.z, SPOTS.valveA.x, SPOTS.valveA.z) <= SPOTS.valveA.r,
    );
    this.valveOpen = playerOnValve || echoOnValve;
    if (this.valveOpen !== this.wasValve) {
      this.wasValve = this.valveOpen;
      if (this.valveOpen && !rewinding) this.events.push("valve");
    }

    const playerOnPlate =
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.plateB.x, SPOTS.plateB.z) <= SPOTS.plateB.r;
    const echoOnPlate = activeEchoFrames.some(
      (f) => dist(f.x, f.z, SPOTS.plateB.x, SPOTS.plateB.z) <= SPOTS.plateB.r,
    );
    const crateOnPlate = this.crates.some(
      (c) => dist(c.x, c.z, SPOTS.plateB.x, SPOTS.plateB.z) <= SPOTS.plateB.r,
    );
    this.plateActive = playerOnPlate || echoOnPlate || crateOnPlate;
    if (this.plateActive !== this.wasPlate) {
      this.wasPlate = this.plateActive;
      if (this.plateActive && !rewinding) this.events.push("plate");
    }

    // Check Twin Switch Lock (Task: "echo") — BOTH pads held simultaneously wins!
    if (this.taskId === "echo") {
      const sA = TASK_SPOTS.switchA;
      const sB = TASK_SPOTS.switchB;
      const playerA = !this.onMezzanine && dist(this.x, this.z, sA.x, sA.z) <= sA.r;
      const playerB = !this.onMezzanine && dist(this.x, this.z, sB.x, sB.z) <= sB.r;
      const echoA = activeEchoFrames.some((f) => dist(f.x, f.z, sA.x, sA.z) <= sA.r);
      const echoB = activeEchoFrames.some((f) => dist(f.x, f.z, sB.x, sB.z) <= sB.r);
      const crateA = this.crates.some((c) => dist(c.x, c.z, sA.x, sA.z) <= sA.r);
      const crateB = this.crates.some((c) => dist(c.x, c.z, sB.x, sB.z) <= sB.r);
      this.switchAActive = playerA || echoA || crateA;
      this.switchBActive = playerB || echoB || crateB;
      if (this.switchAActive && this.switchBActive && !rewinding && !this.rescued) {
        if (!this.keyRequired || this.hasKey) {
          this.gateOpen = true;
          this.rescued = true;
          this.events.push("rescue");
        }
      }
    } else {
      this.switchAActive = this.switchBActive = false;
    }

    // Blast door slides open smoothly when Plate B is depressed
    const doorTarget = this.plateActive || this.taskId !== "rescue" ? 1 : 0;
    this.doorOpen = clamp(
      this.doorOpen + Math.sign(doorTarget - this.doorOpen) * dt * 2.8,
      0,
      1,
    );
    if (Math.abs(doorTarget - this.doorOpen) < 0.04) this.doorOpen = doorTarget;
    if (this.doorOpen > 0.72 && !this.wasDoorOpen) {
      this.wasDoorOpen = true;
      if (!rewinding) this.events.push("doorOpen");
    } else if (this.doorOpen < 0.3 && this.wasDoorOpen) {
      this.wasDoorOpen = false;
      if (!rewinding) this.events.push("doorClose");
    }

    // Hydraulic Press: when Valve A is vented, safely retracts high & stays open!
    // When Valve A is pressurized, slams down every 3.2s with screen shake!
    if (this.valveOpen) {
      this.pressHeight = clamp(this.pressHeight + dt * 2.4, 0, 1);
      this.wasPressLow = false;
    } else {
      const cycle = (this.time % 3.2) / 3.2;
      let targetH = 1;
      if (cycle < 0.18) targetH = 1 - cycle / 0.18; // fast slam down
      else if (cycle < 0.34) targetH = 0; // held down
      else if (cycle < 0.65) targetH = (cycle - 0.34) / 0.31; // hydraulic lift
      else targetH = 1; // top hold
      this.pressHeight = targetH;
      const isLow = targetH < 0.14;
      if (isLow && !this.wasPressLow && !rewinding) {
        this.wasPressLow = true;
        this.shake = Math.max(this.shake, 0.28);
        this.events.push("impact");
      } else if (!isLow) {
        this.wasPressLow = false;
      }
      // Check if player got crushed underneath the press! (ground floor only)
      if (
        !rewinding &&
        !this.onMezzanine &&
        targetH < 0.38 &&
        Math.abs(this.x - SPOTS.press.x) < SPOTS.press.halfX &&
        Math.abs(this.z - SPOTS.press.z) < SPOTS.press.halfZ
      ) {
        this.crushed = true;
        this.shake = 0.85;
        this.events.push("crushed");
      }
    }
  }

  getHint(): { text: string; target: Vec2 | null; prompt: string | null } {
    if (this.rescued) {
      return {
        text: "Worker rescued! Replay the loop or try with live breath.",
        target: SPOTS.worker,
        prompt: null,
      };
    }
    if (this.crushed) {
      return {
        text: "Crushed by the Press! Hold Q (or Inhale) to rewind.",
        target: SPOTS.valveA,
        prompt: "Hold Q to rewind",
      };
    }
    if (this.exploded) {
      return {
        text: `Reactor overloaded at ${this.durationSec}.0 s! Hold Q (or Inhale) to rewind.`,
        target: SPOTS.boiler,
        prompt: "Hold Q to rewind",
      };
    }

    let prompt: string | null = null;
    const kp = this.getKeyPos();
    if (this.taskId === "shutdown" && !this.onMezzanine) {
      const nearFuse = this.fuses.find(
        (f) => !f.collected && dist(this.x, this.z, f.x, f.z) <= 1.85,
      );
      if (nearFuse) prompt = "E · Pull Power Fuse!";
    }
    if (
      !prompt &&
      this.keyRequired &&
      !this.hasKey &&
      !this.onMezzanine &&
      dist(this.x, this.z, kp.x, kp.z) <= 1.85
    ) {
      prompt = "E · Collect Hidden Keycard!";
    } else if (
      dist(this.x, this.z, SPOTS.ladderW.x, SPOTS.ladderW.z) <=
        SPOTS.ladderW.r ||
      dist(this.x, this.z, SPOTS.ladderE.x, SPOTS.ladderE.z) <= SPOTS.ladderE.r
    ) {
      prompt = this.onMezzanine
        ? "E · Climb down to Factory Floor"
        : "E · Climb Ladder to Catwalk";
    } else if (
      this.onMezzanine &&
      !this.cooled &&
      dist(this.x, this.z, SPOTS.coolant.x, SPOTS.coolant.z) <= SPOTS.coolant.r
    ) {
      prompt = "E · Vent Coolant (Slows Reactor 40%!)";
    } else if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.breaker.x, SPOTS.breaker.z) <=
        SPOTS.breaker.r &&
      !this.breakerOn
    ) {
      prompt =
        this.keyRequired && !this.hasKey
          ? "Locked — find the hidden Keycard first!"
          : "E · Flip Power Breaker";
    } else if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.gateSwitch.x, SPOTS.gateSwitch.z) <=
        SPOTS.gateSwitch.r
    ) {
      prompt = this.breakerOn
        ? "E · Open Worker Cage!"
        : "Power off — flip NW Breaker first";
    } else if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.valveA.x, SPOTS.valveA.z) <= SPOTS.valveA.r
    ) {
      prompt = this.recording
        ? "R · Commit Echo holding Valve!"
        : "Steam venting! Press R to leave an Echo here";
    } else if (
      !this.onMezzanine &&
      dist(this.x, this.z, SPOTS.plateB.x, SPOTS.plateB.z) <= SPOTS.plateB.r
    ) {
      prompt = this.plateActive
        ? "Door open! Push a crate here or leave an Echo"
        : "Step on plate to open Blast Door";
    }

    if (this.recording) {
      return {
        text: this.valveOpen ? "Commit your Echo." : "Stand at the valve, then press R.",
        target: this.valveOpen ? SPOTS.plateB : SPOTS.valveA,
        prompt,
      };
    }
    if (this.taskId === "shutdown") {
      const left = this.fuses.filter((f) => !f.collected);
      return {
        text:
          left.length > 0
            ? `Pull ${left.length} remaining power fuse${left.length === 1 ? "" : "s"}.`
            : "Shutdown complete.",
        target: left[0] ? { x: left[0].x, z: left[0].z } : null,
        prompt,
      };
    }
    if (this.taskId === "echo") {
      const needA = !this.switchAActive;
      const needB = !this.switchBActive;
      return {
        text:
          this.keyRequired && !this.hasKey
            ? this.clue
              ? `Find the keycard — “${this.clue}”`
              : "Find the hidden keycard first."
            : needA || needB
              ? "Hold Switch A and Switch B together (Echo or Crate)."
              : "Containment open.",
        target: needA
          ? { x: TASK_SPOTS.switchA.x, z: TASK_SPOTS.switchA.z }
          : { x: TASK_SPOTS.switchB.x, z: TASK_SPOTS.switchB.z },
        prompt,
      };
    }
    if (this.keyRequired && !this.hasKey) {
      return {
        text: this.clue
          ? `Find the hidden keycard — “${this.clue}”`
          : "Search the factory for the hidden keycard.",
        target: null,
        prompt,
      };
    }
    if (!this.breakerOn) {
      return {
        text: "Wake the breaker.",
        target: SPOTS.breaker,
        prompt,
      };
    }
    if (!this.plateActive) {
      return {
        text: "Weigh down the plate.",
        target: SPOTS.plateB,
        prompt,
      };
    }
    if (!this.valveOpen) {
      return {
        text: "Hold the valve with an Echo.",
        target: SPOTS.valveA,
        prompt,
      };
    }
    return {
      text: "Release the worker.",
      target: SPOTS.gateSwitch,
      prompt,
    };
  }

  snapshot(): FactorySnapshot {
    const h = this.getHint();
    const zone = this.onMezzanine
      ? "UPPER MEZZANINE"
      : this.z < -2.6
        ? this.x < -2.0
          ? "TURBINE HALL"
          : "GANTRY BAY"
        : this.x > 4.6
          ? "STAMPING ALLEY"
          : this.x < -7.5
            ? this.z > 3.5
              ? "VALVE COURT"
              : "RECEIVING DOCK"
            : "BOILER CORE";
    const kp = this.getKeyPos();
    const steps =
      this.taskId === "shutdown"
        ? this.fuses.map((f, i) => ({
            label: `Fuse ${i + 1}`,
            done: f.collected,
          }))
        : this.taskId === "echo"
          ? [
              { label: "Switch A", done: this.switchAActive },
              { label: "Switch B", done: this.switchBActive },
              { label: "Keycard", done: !this.keyRequired || this.hasKey },
            ]
          : [
              { label: "Power Breaker (NW)", done: this.breakerOn },
              { label: "Open Door (Plate B)", done: this.plateActive },
              { label: "Vent Press (Echo/Valve)", done: this.valveOpen },
              { label: "Rescue Worker (NE)", done: this.rescued },
              { label: "Cool Boiler (Ladder)", done: this.cooled, bonus: true },
            ];
    return {
      time: this.time,
      durationSec: this.durationSec,
      scenario: this.scenario,
      mapId: this.mapId,
      taskId: this.taskId,
      mapVersion: this.mapVersion,
      walls: this.activeWalls,
      customWalls: this.customWalls,
      fuses: this.fuses.map((f) => ({ ...f })),
      switchAActive: this.switchAActive,
      switchBActive: this.switchBActive,
      keyRequired: this.keyRequired,
      hasKey: this.hasKey,
      keyPos: { x: kp.x, z: kp.z },
      clue: this.clue,
      x: this.x,
      y: this.y,
      z: this.z,
      yaw: this.yaw,
      walking: this.walking,
      holding: this.holding,
      onMezzanine: this.onMezzanine,
      cooled: this.cooled,
      crushed: this.crushed,
      rescued: this.rescued,
      exploded: this.exploded,
      valveOpen: this.valveOpen,
      plateActive: this.plateActive,
      doorOpen: this.doorOpen,
      pressHeight: this.pressHeight,
      breakerOn: this.breakerOn,
      gateOpen: this.gateOpen,
      boilerHeat: clamp((this.time / this.durationSec) * (this.cooled ? 0.6 : 1), 0, 1),
      workerProgress: this.workerProgress,
      recording: this.recording,
      direction: this.direction,
      echoes: this.echoes,
      crates: this.crates.map((c) => ({ ...c })),
      shake: this.shake,
      hint: h.text,
      zone,
      hintTarget: h.target,
      nearPrompt: h.prompt,
      steps,
    };
  }
}
