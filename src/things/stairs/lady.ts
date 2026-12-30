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
/** How high his face is above his feet. */
const HIS_FACE = 0.85;
const WAVES = { pace: 7, wide: 0.3 };
/** When he comes, she lifts the other arm too and hops. She already begins with it while somebody pushes the stairs. */
const JOY = { from: 0.6, to: 1, lifts: 1.7, pace: 9, high: 0.12, hope: 0.7 };

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

interface Lady {
  /** `him` is where the man stands. `hope` from 0 to 1 says how much somebody works on the stairs. */
  draw(him: Vector3, since: number, now: number, hope: number): void;
}

/** She waits below the door with tea and a cake, waves to him and never looks away. */
export function createLady(model: Model): Lady {
  const {
    lady: body,
    ladyHead: head,
    ladyArmL: left,
    ladyArmR: right,
  } = model.parts(['lady', 'ladyHead', 'ladyArmL', 'ladyArmR']);
  const ground = body.position.y;
  const nod = new Quaternion();
  let aside = 0;
  let up = 0;
  return {
    draw(him, since, now, hope) {
      const x = him.x - HEAD.x;
      const z = him.z - HEAD.z;
      const high = Math.atan2(him.y + HIS_FACE - HEAD.y, Math.hypot(x, z));
      aside = closer(aside, within(Math.atan2(x, z) - LOOKS.turn, NECK.aside));
      up = closer(up, within(high - LOOKS.up, NECK.up));
      head.quaternion.setFromAxisAngle(UP, aside).multiply(nod.setFromAxisAngle(EARS, -up));
      const joy = Math.max(hope * JOY.hope, smooth((since - JOY.from) / (JOY.to - JOY.from)));
      const wave = Math.sin(now * WAVES.pace) * WAVES.wide;
      right.rotation.x = wave;
      left.rotation.z = joy * (wave - JOY.lifts);
      body.position.y = ground + joy * Math.abs(Math.sin(now * JOY.pace)) * JOY.high;
    },
  };
}
