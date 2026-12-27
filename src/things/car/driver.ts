import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import type { Cabin } from './cabin.ts';

/** His cheek lies on his fist. So far his head leans to the side and to the front, in radians. */
const LEANS = { aside: 0.36, ahead: 0.02 };
/** In the file he looks half to the left, where the car would drive, and half out to the camera. */
const LOOKS = { left: 0.643, out: 0.766, turn: -0.698 };
/** His head sinks slowly, then he wakes up for a moment. */
const NODS = { seconds: 5.2, sinks: 0.9, deep: 0.09 };
/** His fingers knock on the steering wheel, a few times and then again after a while. */
const KNOCKS = { every: 3.4, long: 1, pace: 19, deep: 0.05 };
/** When he looks at somebody, his shoulders take this part of the turn, his neck the rest. */
const SHOULDERS = 0.4;
/** He begins and ends his cheering in so many steps, and the springs throw him so high out of his seat. */
const CHEERS_STEPS = 10;
const THROWN = 1.6;
/** When he is glad he jumps on his seat and waves. His arms are longer then, so that his hands are above his head. */
const GLAD = { hops: 0.05, pace: 7, waves: 0.2, sways: 0.12, arms: 1.4 };

function nodOf(now: number): number {
  const part = (now % NODS.seconds) / NODS.seconds;
  if (part < NODS.sinks) return smooth(part / NODS.sinks);
  return 1 - smooth((part - NODS.sinks) / (1 - NODS.sinks));
}

interface Driver {
  /** `isGlad` says that the car has round wheels. Before that he only cheers for a moment after a crash. */
  draw(now: number, cabin: Cabin, isGlad: boolean): void;
}

/** He has waited for a long time. The file has two faces and two pairs of arms for him, one for each mood. */
export function createDriver(model: Model): Driver {
  const { driver, driverHead: head } = model.parts(['driver', 'driverHead']);
  const { driverBored, driverArmL, driverArmR } = model.parts([
    'driverBored',
    'driverArmL',
    'driverArmR',
  ]);
  const { driverGlad, driverUpL, driverUpR } = model.parts([
    'driverGlad',
    'driverUpL',
    'driverUpR',
  ]);
  const sleepy = [driverArmL, driverArmR];
  const raised = [driverUpL, driverUpR];
  const seat = driver.position.y;
  // He leans his head, and then he turns it.
  head.rotation.order = 'YXZ';
  return {
    draw(now, { leans, cheers, awake, look }, isGlad) {
      const glad = isGlad ? 1 : smooth(cheers / CHEERS_STEPS);
      const laughs = glad > 0.5 ? 1 : 0;
      driverBored.scale.setScalar(1 - laughs);
      driverGlad.scale.setScalar(laughs);
      for (const arm of sleepy) arm.scale.setScalar(1 - laughs);
      for (const arm of raised) arm.scale.setScalar(glad * GLAD.arms);

      const beat = now * GLAD.pace;
      const turn = (look - LOOKS.turn) * awake;
      driver.rotation.y = turn * SHOULDERS;
      const hops = glad * GLAD.hops * Math.abs(Math.sin(beat));
      driver.position.y = seat + Math.max(0, leans.y) * THROWN + hops;
      driverUpL.rotation.x = Math.sin(beat * 1.3) * GLAD.waves;
      driverUpR.rotation.x = Math.sin(beat * 1.3 + 1) * GLAD.waves;

      const rest = 1 - awake;
      const ahead = (LEANS.ahead + nodOf(now) * NODS.deep) * rest;
      const aside = LEANS.aside * rest + Math.sin(beat) * GLAD.sways * glad;
      head.rotation.set(
        LOOKS.left * aside + LOOKS.out * ahead,
        turn * (1 - SHOULDERS),
        LOOKS.left * ahead - LOOKS.out * aside,
      );

      const isKnocking = now % KNOCKS.every < KNOCKS.long;
      const knock = Math.abs(Math.sin(now * KNOCKS.pace)) * KNOCKS.deep * rest;
      driverArmR.rotation.z = isKnocking ? knock : 0;
    },
  };
}
