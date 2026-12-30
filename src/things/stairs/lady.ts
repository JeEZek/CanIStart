import { Quaternion, Vector3 } from 'three/webgpu';
import { closer, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { bounceAfter } from './flight.ts';
import type { Ride } from './ride.ts';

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
/** To clap she takes one arm down, and both hands meet in front of her. */
const CLAPS = { pace: 21, inwards: 0.4, wide: 0.3, down: 1.25, forward: 0.25 };
/** Whoever lands on the blanket throws up everything on it, but not as high as himself. */
const HOPS = 0.6;

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

interface Lady {
  /**
   * `man` is where he stands. `hope` from 0 to 1 says how much somebody works on the stairs, and `guest` is somebody
   * who sits on her blanket.
   */
  draw(man: Vector3, since: number, now: number, hope: number, guest: Ride | null): void;
}

/** She waits below the door with tea and a cake, waves to him and never looks away. Only for a guest she claps. */
export function createLady(model: Model): Lady {
  const {
    lady: body,
    ladyHead: head,
    ladyArmL: left,
    ladyArmR: right,
    picnic,
  } = model.parts(['lady', 'ladyHead', 'ladyArmL', 'ladyArmR', 'picnic']);
  const ground = body.position.y;
  const nod = new Quaternion();
  let aside = 0;
  let up = 0;
  let claps = 0;
  return {
    draw(man, since, now, hope, guest) {
      const him = guest ? guest.him : man;
      const x = him.x - HEAD.x;
      const z = him.z - HEAD.z;
      const high = Math.atan2(him.y + HIS_FACE - HEAD.y, Math.hypot(x, z));
      aside = closer(aside, within(Math.atan2(x, z) - LOOKS.turn, NECK.aside));
      up = closer(up, within(high - LOOKS.up, NECK.up));
      head.quaternion.setFromAxisAngle(UP, aside).multiply(nod.setFromAxisAngle(EARS, -up));
      const joy = Math.max(hope * JOY.hope, smooth((since - JOY.from) / (JOY.to - JOY.from)));
      claps = closer(claps, guest ? 1 : 0);
      const wave = Math.sin(now * WAVES.pace) * WAVES.wide;
      const clap = (CLAPS.inwards - CLAPS.wide * Math.sin(now * CLAPS.pace)) * claps;
      right.rotation.set(wave * (1 - claps), clap, CLAPS.down * claps);
      left.rotation.y = -clap;
      left.rotation.z = joy * (wave - JOY.lifts) * (1 - claps) - CLAPS.forward * claps;
      picnic.position.y = guest ? bounceAfter(guest.steps) * HOPS : 0;
      const hop = joy * Math.abs(Math.sin(now * JOY.pace)) * JOY.high;
      body.position.y = ground + hop + picnic.position.y;
    },
  };
}
