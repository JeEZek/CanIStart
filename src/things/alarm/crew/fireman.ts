import { Matrix4, Vector3 } from 'three/webgpu';
import { smooth } from '../../../core/curves.ts';
import { STEP_SECONDS } from '../../../core/steps.ts';
import type { Land } from '../../../core/walk.ts';
import type { Model } from '../../../shared/model.ts';
import { BEDS } from '../places.ts';
import { show } from '../show.ts';
import { shortWay } from '../ways.ts';
import { createWorkPoses } from './atWork.ts';
import type { Does, Man } from './firemen.ts';
import { createHelmet } from './helmet.ts';
import { createBedPoses } from './inBed.ts';
import { createPose, LEG, mixPose, rest, type Show, type Side } from './pose.ts';
import { createQuilt } from './quilt.ts';
import { PACE } from './runner.ts';

/** So long it takes until he has changed from one thing to the next, in seconds. */
const FADES = 0.13;
/** His boots stand beside his bed until he is in them. */
const BAREFOOT: readonly Does[] = ['sleeps', 'sits up', 'takes off', 'tumbles', 'lies down'];
const GETS_IN = { from: 0.1, seconds: 0.2 };
/** The middle of his left hand, seen from his shoulder. */
const HAND = new Vector3(0.028, -0.339, 0.078);

const mix = (from: number, to: number, part: number) => from + (to - from) * part;

/** A fireman and everything that belongs to him: his quilt, his boots, his nightcap and his helmet. */
export function createFireman(model: Model, n: 1 | 2, heightAt: Land['heightAt']) {
  const bed = BEDS[n - 1] ?? BEDS[0];
  const part = <Name extends string>(name: Name) => model.parts([name])[name];
  const [man, head, armL] = [part(`man${n}`), part(`man${n}Head`), part(`man${n}ArmL`)];
  const [lids, nightcap, boots] = [part(`man${n}Lids`), part(`man${n}Nightcap`), part(`boots${n}`)];
  const poses: Readonly<Record<Does, Show>> = {
    ...createBedPoses(bed),
    ...createWorkPoses(bed.side),
  };
  const helmet = createHelmet(part(`man${n}Helmet`), man, head, bed);
  const moveQuilt = createQuilt(part(`quilt${n}`), bed.side);
  const pose = createPose();
  const was = createPose();
  const down = new Vector3();
  const headAt = new Matrix4();
  let last: Does = 'sleeps';
  let fades = 1;

  function createLimbs(name: 'L' | 'R', of: 1 | -1) {
    const [arm, thigh] = [part(`man${n}Arm${name}`), part(`man${n}Thigh${name}`)];
    const [shin, foot] = [part(`man${n}Shin${name}`), part(`man${n}Foot${name}`)];
    return (side: Side) => {
      arm.rotation.set(-side.arm, 0, side.out * of);
      thigh.rotation.x = -side.thigh;
      shin.rotation.x = side.knee;
      foot.rotation.x = side.foot;
    };
  }
  const bendLeft = createLimbs('L', 1);
  const bendRight = createLimbs('R', -1);

  function bend(): void {
    const { hips, turned } = pose;
    const { nod, look, tilt } = pose.head;
    man.quaternion.copy(turned);
    man.position.copy(hips).sub(down.set(0, LEG.hip, 0).applyQuaternion(turned));
    head.rotation.set(nod, look, tilt);
    bendLeft(pose.left);
    bendRight(pose.right);
    for (const one of [man, head, armL]) one.updateMatrix();
    headAt.multiplyMatrices(man.matrix, head.matrix);
  }

  return {
    pose,
    /** Where the joint of his head is, and how it is turned. */
    head: headAt,
    /** The middle of his left hand. */
    hand: (out: Vector3): Vector3 =>
      out.copy(HAND).applyMatrix4(armL.matrix).applyMatrix4(man.matrix),
    /** `passed` counts the seconds since the last picture. */
    draw(before: Man, to: Man, share: number, now: number, passed: number) {
      const { does } = to;
      if (does !== last) {
        mixPose(was, pose, 1);
        last = does;
        fades = 0;
      }
      fades = Math.min(1, fades + passed / FADES);
      const age = Math.max(0, to.for - 1 + share) * STEP_SECONDS;
      const x = mix(before.x, to.x, share);
      const z = mix(before.z, to.z, share);
      rest(pose, Math.sin(now * 2.1 + bed.side));
      poses[does](pose, {
        x,
        y: heightAt(x, z),
        z,
        turn: before.turn + shortWay(before.turn, to.turn) * share,
        way: mix(before.way, to.way, share),
        speed: mix(before.speed, to.speed, share) / PACE.runs,
        age,
        now,
      });
      mixPose(pose, was, 1 - smooth(fades));
      bend();
      helmet.draw({ does, age, passed, now });
      moveQuilt(does, passed, now);
      show(lids, does === 'sleeps' || (does === 'lies down' && age > 0.4) ? 1 : 0);
      show(nightcap, 1 - smooth(helmet.worn * 2));
      const isIn = does === 'hops out' ? smooth((age - GETS_IN.from) / GETS_IN.seconds) : 1;
      show(boots, BAREFOOT.includes(does) ? 1 : 1 - isIn);
    },
  };
}
