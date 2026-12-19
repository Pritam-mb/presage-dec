import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { createRobot3D, type RobotPoseState } from "./robot3d.ts";
let template: Promise<T.Group> | undefined;
export function courier(echo: boolean) {
  const root = new T.Group();
  const ready = (template ??= new GLTFLoader()
    .loadAsync("./assets/courier.glb")
    .then((g) => g.scene));
  let animate:
    ((ms: number, state: RobotPoseState, motion: boolean) => void) | undefined;
  ready
    .then((scene) => {
      const rig = clone(scene);
      rig.traverse((node) => {
        if (!(node instanceof T.Mesh)) return;
        const mat = (node.material = node.material.clone());
        if (echo) {
          const dark = mat.name === "Visor" || mat.name === "Gunmetal";
          mat.color.setHex(dark ? 0x072530 : 0x26d7f8);
          mat.emissive.setHex(dark ? 0x02151b : 0x056b85);
          mat.transparent = true;
          mat.opacity = dark ? 0.89 : 0.68;
          mat.side = T.FrontSide;
        }
        if (mat.name === "Light") mat.emissive.setHex(0x6cfbff);
      });
      root.add(rig);
      const mixer = new T.AnimationMixer(rig);
      const swing = (name: string, a: number) =>
        new T.NumberKeyframeTrack(
          name + ".rotation[x]",
          [0, 0.15, 0.3, 0.45, 0.6],
          [0, a, 0, -a, 0],
        );
      const walk = mixer.clipAction(
        new T.AnimationClip("Stride", 0.6, [
          swing("ArmL", 0.64),
          swing("ArmR", -0.64),
          swing("BootL", -0.73),
          swing("BootR", 0.73),
        ]),
      );
      walk.play();
      const eyes = rig.getObjectByName("Eyes")!,
        head = rig.getObjectByName("Dome")!;
      animate = (ms, state, motion) => {
        root.rotation.y =
          echo && state.inspecting
            ? -1.18
            : state.facing * (state.walking ? 0.95 : 0.41);
        walk.weight = motion && state.walking ? 1 : 0;
        mixer.setTime(ms / 1000);
        if (!state.walking) {
          const reach = state.inspecting || state.nearInteractable;
          rig.getObjectByName("ArmL")!.rotation.x = state.jumpY
            ? -1.6
            : reach
              ? -0.96
              : 0;
          rig.getObjectByName("ArmR")!.rotation.x = state.jumpY ? -1.6 : 0;
        }
        head.rotation.z = state.nearEcho
          ? 0.22
          : state.nearInteractable
            ? -0.12
            : 0;
        eyes.scale.y =
          motion && ms % 3900 < 110
            ? 0.13
            : state.reaction === "alarm"
              ? 1.4
              : 1;
        rig.position.y = motion
          ? state.walking
            ? Math.abs(Math.sin((ms * Math.PI) / 300)) * 0.07
            : 0.013 * Math.sin(ms * 0.003)
          : 0;
      };
    })
    .catch(() => {
      root.userData.failed = true;
      const fallback = createRobot3D(echo);
      root.add(fallback.root);
      animate = (_ms, state) => { root.rotation.y = state.facing * 0.41; };
    });
  return {
    root,
    update(ms: number, state: RobotPoseState, motion: boolean) {
      root.position.set(
        state.x + (echo && state.inspecting ? 0.78 : 0),
        state.y + (state.jumpY ?? 0),
        echo ? (state.inspecting ? 0.18 : 1.45) : 2.25,
      );
      animate?.(ms, state, motion);
    },
  };
}
