import { Matrix4, type Object3D, Quaternion, Vector3 } from 'three/webgpu';
import { arc, smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import type { BEDS } from './places.ts';
import { show } from './show.ts';

/** All in seconds. */
export const JUMPS = 0.8;
const SPRAYS = 1.7;
const TURNS = 0.3;
const CHEERS = 4;

const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
/** From his feet to the middle of the bed, and how high he lies. */
const FEET = 0.32;
const LIES_AT = 0.7;
const HIGH = { jump: 3, joy: 0.4 };
/** So far he turns his face to the camera in his sleep, and so much he rolls it. */
const FACE = { turn: 0.95, rolls: 0.1 };
/** How far his arms go up in front of him, in radians: with the hose, when he cheers, and later the one with the pipe. */
const ARMS = { spray: -1.25, cheer: -2.8, hold: -0.95 };
/** The pipe looks into the fire and a little up. Later he holds it upright. */
const PIPE = { spray: -1.95, upright: -Math.PI };
/** Here the hose comes out of the pipe, seen from his hand. */
const REAR = new Vector3(0, 0.1, 0);
/** The helmet hangs on this post of the bed, seen from its middle, near his head. */
const PEG = { x: 1.05, y: 1.17, z: 0.53, tilt: 0.3 };

/** Takes a point through the parts that carry each other, from the smallest one to the largest. */
function carry(point: Vector3, carriers: readonly Object3D[]): Vector3 {
  for (const one of carriers) {
    one.updateMatrix();
    point.applyMatrix4(one.matrix);
  }
  return point;
}

/** A fireman, everything he wears and his hose. He sleeps, and when it rings he jumps to the fire. */
export function createMan(
  model: Model,
  n: 1 | 2,
  { x, z, side }: (typeof BEDS)[number],
  hose: { readonly x: number; readonly z: number },
) {
  const parts = model.parts([
    ...([`man${n}`, `man${n}Head`, `man${n}ArmL`, `man${n}ArmR`] as const),
    ...([`man${n}Lids`, `man${n}Nightcap`, `man${n}Helmet`] as const),
    ...([`hose${n}`, `hose${n}End`, `hose${n}Tail`] as const),
  ]);
  const man = parts[`man${n}`];
  const head = parts[`man${n}Head`];
  const armL = parts[`man${n}ArmL`];
  const armR = parts[`man${n}ArmR`];
  const pipe = parts[`hose${n}`];
  const hoseEnd = parts[`hose${n}End`];
  const wholeHose = [pipe, hoseEnd, parts[`hose${n}Tail`]];
  const helmet = parts[`man${n}Helmet`];
  /** Whoever carries his helmet, and whoever carries the end of the hose. */
  const underHelmet = [head, man];
  const holdsHose = [pipe, armL, man];
  const feet = x - side * FEET;

  /** On his back, the head on the pillow. */
  const lying = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(0, 0, side), new Vector3(side, 0, 0), UP),
  );
  const standing = new Quaternion();
  const hangsAt = new Vector3(x + side * PEG.x, PEG.y, z + PEG.z);
  const hangs = new Quaternion().setFromAxisAngle(AHEAD, side * PEG.tilt);
  const onHead = helmet.position.clone().sub(head.position).sub(man.position);
  const wornAt = new Vector3();
  const worn = new Quaternion();

  /** From the post of the bed to his head. */
  function putOnHelmet(part: number) {
    carry(wornAt.copy(onHead), underHelmet);
    worn.multiplyQuaternions(man.quaternion, head.quaternion);
    helmet.position.lerpVectors(hangsAt, wornAt, part);
    helmet.position.y += arc(part) * HIGH.joy * 2;
    helmet.quaternion.slerpQuaternions(hangs, worn, part);
  }

  return {
    /**
     * `time` counts the seconds since he was woken. `shake` is how much the bell disturbs him in his sleep, and
     * `sleeps` how far he has closed his eyes again.
     */
    draw(now: number, time: number, shake: number, sleeps: number) {
      const part = smooth(time / JUMPS);
      const cheer = time - JUMPS - SPRAYS;
      const back = smooth(cheer / TURNS);
      const isCheering = cheer > 0 && cheer < CHEERS;
      const joy = isCheering ? smooth(cheer * 4) * smooth((CHEERS - cheer) * 4) : 0;

      const lies = (LIES_AT + shake * 0.3) * (1 - part) + HIGH.jump * arc(part);
      man.position.set(
        feet + (hose.x - feet) * part,
        isCheering ? HIGH.joy * arc((cheer * 2) % 1) : lies,
        z + (hose.z - z) * part,
      );
      standing.setFromAxisAngle(UP, Math.PI * (1 - back));
      man.quaternion.slerpQuaternions(lying, standing, part);

      const sprays = ARMS.spray * part * (1 - back);
      armR.rotation.x = sprays + ARMS.cheer * joy;
      armL.rotation.x = sprays + back * (ARMS.hold + (ARMS.cheer - ARMS.hold) * joy);
      const pipeTurn = part * (PIPE.spray + (PIPE.upright - PIPE.spray) * back);
      pipe.rotation.x = pipeTurn - armL.rotation.x;

      const rolls = Math.sin(now * 0.5 + n * 2) * FACE.rolls;
      head.rotation.y = (FACE.turn + rolls) * side * (1 - part);
      show(parts[`man${n}Lids`], (1 - part) * sleeps);
      show(parts[`man${n}Nightcap`], 1 - smooth(part * 2));
      putOnHelmet(part);

      // The hose comes out of nothing while he jumps.
      carry(hoseEnd.position.copy(REAR), holdsHose);
      for (const one of wholeHose) show(one, part);
    },
  };
}
