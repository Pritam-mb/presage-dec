import * as THREE from "three";

export type RobotPoseState = {
  x: number;
  y: number;
  jumpY?: number;
  walking: boolean;
  facing: number;
  reaction: string;
  nearEcho?: boolean;
  nearInteractable?: boolean;
  inspecting?: boolean;
};

export type RobotRig = {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  antennaTip: THREE.Mesh;
  satchel: THREE.Mesh;
  update: (ms: number, state: RobotPoseState, motion: boolean) => void;
};

export function createRobot3D(isEcho = false): RobotRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const ivoryMat = isEcho
    ? new THREE.MeshStandardMaterial({
        color: 0x45c4cf,
        emissive: 0x2aa8b5,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.48,
        roughness: 0.3,
        metalness: 0.2,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xf2f2ec,
        roughness: 0.42,
        metalness: 0.12,
      });

  const darkMat = isEcho
    ? ivoryMat
    : new THREE.MeshStandardMaterial({
        color: 0x1b1e20,
        roughness: 0.55,
        metalness: 0.45,
      });

  const brassMat = isEcho
    ? ivoryMat
    : new THREE.MeshStandardMaterial({
        color: 0xd49a45,
        roughness: 0.35,
        metalness: 0.72,
      });

  const eyeMat = new THREE.MeshBasicMaterial({
    color: isEcho ? 0xbef8ff : 0x5be3ee,
    transparent: isEcho,
    opacity: isEcho ? 0.85 : 1,
  });

  // Torso
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62, 0.44),
    ivoryMat,
  );
  torso.position.y = 0.64;
  torso.castShadow = !isEcho;
  body.add(torso);

  // Courier satchel / backpack
  const satchel = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.52, 0.38),
    isEcho ? ivoryMat : brassMat,
  );
  satchel.position.set(-0.38, 0.64, 0);
  body.add(satchel);

  // Head + visor
  const head = new THREE.Group();
  head.position.set(0.04, 1.16, 0);
  body.add(head);

  const headShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.54, 0.56),
    ivoryMat,
  );
  headShell.castShadow = !isEcho;
  head.add(headShell);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.32, 0.58),
    darkMat,
  );
  visor.position.set(0.12, 0, 0);
  head.add(visor);

  // Expressive eyes
  const eyeGeo = new THREE.BoxGeometry(0.06, 0.13, 0.08);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(0.42, 0.02, 0.13);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.42, 0.02, -0.13);
  head.add(leftEye, rightEye);

  // Antenna
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.32, 8),
    darkMat,
  );
  stem.position.set(-0.1, 0.41, 0);
  stem.rotation.z = 0.25;
  head.add(stem);

  const antennaTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    isEcho ? eyeMat : brassMat,
  );
  antennaTip.position.set(-0.15, 0.57, 0);
  head.add(antennaTip);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.16, 0.42, 0.14);
  const leftArm = new THREE.Mesh(armGeo, darkMat);
  leftArm.position.set(0.06, 0.6, 0.29);
  const rightArm = new THREE.Mesh(armGeo, darkMat);
  rightArm.position.set(0.06, 0.6, -0.29);
  body.add(leftArm, rightArm);

  // Legs / wheels
  const legGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.16, 12);
  legGeo.rotateX(Math.PI / 2);
  const leftLeg = new THREE.Mesh(legGeo, darkMat);
  leftLeg.position.set(0.14, 0.16, 0.16);
  const rightLeg = new THREE.Mesh(legGeo, darkMat);
  rightLeg.position.set(-0.14, 0.16, -0.16);
  body.add(leftLeg, rightLeg);

  function update(ms: number, state: RobotPoseState, motion: boolean) {
    root.position.set(state.x, state.y + (state.jumpY ?? 0), 0);
    root.rotation.y = state.facing >= 0 ? 0 : Math.PI;

    const t = ms / 1000;
    if (!motion) {
      body.position.y = 0;
      body.rotation.set(0, 0, 0);
      leftLeg.position.x = 0.14;
      rightLeg.position.x = -0.14;
      leftArm.rotation.z = 0;
      rightArm.rotation.z = 0;
    } else if (state.walking) {
      const stride = Math.sin(t * 14);
      body.position.y = Math.abs(stride) * 0.06;
      body.rotation.z = -0.06;
      leftLeg.position.x = stride * 0.18;
      rightLeg.position.x = -stride * 0.18;
      leftArm.rotation.z = -stride * 0.45;
      rightArm.rotation.z = stride * 0.45;
    } else {
      body.position.y = Math.sin(t * 2.6) * 0.025;
      body.rotation.z = state.inspecting ? -0.12 : 0;
      leftLeg.position.x = 0.14;
      rightLeg.position.x = -0.14;
      leftArm.rotation.z = state.inspecting ? 0.55 : 0.06 * Math.sin(t * 2);
      rightArm.rotation.z = state.inspecting ? 0.35 : -0.06 * Math.sin(t * 2);
    }

    // Expressive eyes & head gestures
    if (state.reaction === "alarm") {
      eyeMat.color.setHex(isEcho ? 0xbef8ff : 0xe86b4f);
      leftEye.scale.set(1, 1.45, 1.2);
      rightEye.scale.set(1, 1.45, 1.2);
      head.rotation.z = motion ? Math.sin(t * 22) * 0.07 : 0;
    } else if (state.nearEcho) {
      eyeMat.color.setHex(0x63f0fa);
      leftEye.scale.set(1, 1.3, 1.15);
      rightEye.scale.set(1, 0.75, 1.0);
      head.rotation.z = 0.14;
    } else if (state.reaction === "relief") {
      eyeMat.color.setHex(isEcho ? 0xbef8ff : 0xf2b557);
      leftEye.scale.set(1, 0.65, 1.25);
      rightEye.scale.set(1, 0.65, 1.25);
      head.rotation.z = motion ? Math.sin(t * 4) * 0.05 : 0;
    } else if (state.nearInteractable) {
      eyeMat.color.setHex(isEcho ? 0xbef8ff : 0x5be3ee);
      leftEye.scale.set(1, 1.15, 1.05);
      rightEye.scale.set(1, 0.8, 1.05);
      head.rotation.z = 0.1;
    } else {
      eyeMat.color.setHex(isEcho ? 0xbef8ff : 0x5be3ee);
      const blink = motion && t % 4.2 > 4.08 ? 0.15 : 1;
      leftEye.scale.set(1, blink, 1);
      rightEye.scale.set(1, blink, 1);
      head.rotation.z = 0;
    }
  }

  return {
    root,
    body,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    leftEye,
    rightEye,
    antennaTip,
    satchel,
    update,
  };
}
