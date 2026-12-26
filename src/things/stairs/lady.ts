import { Quaternion, Vector3 } from 'three/webgpu';
import { closer, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';

/** Where her head is, and where it looks in the model: to the left and a little up. */
const HEAD = new Vector3(4.45, 0.75, 1.12);
const LOOKS = { turn: -1.75, up: 0.35 };
/** So far her neck turns. */
const NECK = { aside: 0.7, up: 0.35 };
const UP = new Vector3(0, 1, 0);
/** The line through both ears. Around it her head goes up and down. */
const EARS = new Vector3(Math.cos(LOOKS.turn), 0, -Math.sin(LOOKS.turn));
const WAVES = { pace: 7, wide: 0.3 };
/** When he comes, she lifts the other arm too and hops. */
const JOY = { from: 0.6, to: 1, lifts: 1.5, pace: 9, high: 0.12 };

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** She waits below the door with tea and a cake, waves to him and never looks away from him. */
export function createLady(model: Model) {
  const {
    lady: body,
    ladyHead: head,
    ladyArmL: left,
    ladyArmR: right,
  } = model.parts(['lady', 'ladyHead', 'ladyArmL', 'ladyArmR']);
  const ground = body.position.y;
  const tilt = new Quaternion();
  const looks = { aside: 0, up: 0 };
  return {
    draw(him: Vector3, since: number, now: number) {
      const x = him.x - HEAD.x;
      const z = him.z - HEAD.z;
      const up = Math.atan2(him.y + 0.8 - HEAD.y, Math.hypot(x, z));
      looks.aside = closer(looks.aside, within(Math.atan2(x, z) - LOOKS.turn, NECK.aside));
      looks.up = closer(looks.up, within(up - LOOKS.up, NECK.up));
      head.quaternion
        .setFromAxisAngle(UP, looks.aside)
        .multiply(tilt.setFromAxisAngle(EARS, -looks.up));
      const joy = smooth((since - JOY.from) / (JOY.to - JOY.from));
      const wave = Math.sin(now * WAVES.pace) * WAVES.wide;
      right.rotation.x = wave;
      left.rotation.z = joy * (JOY.lifts + Math.sin(now * WAVES.pace + 1) * WAVES.wide);
      body.position.y = ground + joy * Math.abs(Math.sin(now * JOY.pace)) * JOY.high;
    },
  };
}
