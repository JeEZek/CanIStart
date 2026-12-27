import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';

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
/** When he is glad he jumps on his seat and waves. His arms are longer then, so that his hands are above his head. */
const GLAD = { hops: 0.05, pace: 7, waves: 0.2, sways: 0.12, arms: 1.4 };

function nodOf(now: number): number {
  const part = (now % NODS.seconds) / NODS.seconds;
  if (part < NODS.sinks) return smooth(part / NODS.sinks);
  return 1 - smooth((part - NODS.sinks) / (1 - NODS.sinks));
}

/** What he does, everything from 0 to 1: how much he looks at somebody, how glad he is, how far he is thrown out of his seat. */
interface Mood {
  readonly awake: number;
  readonly glad: number;
  readonly thrown: number;
  /** Where that somebody is, in radians. 0 is the camera. */
  readonly look: number;
}

interface Driver {
  draw(now: number, mood: Mood): void;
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
  const seat = driver.position.y;
  // He leans his head, and then he turns it.
  head.rotation.order = 'YXZ';
  return {
    draw(now, { awake, glad, thrown, look }) {
      const isGlad = glad > 0.5 ? 1 : 0;
      driverBored.scale.setScalar(1 - isGlad);
      driverGlad.scale.setScalar(isGlad);
      for (const arm of [driverArmL, driverArmR]) arm.scale.setScalar(1 - isGlad);
      for (const arm of [driverUpL, driverUpR]) arm.scale.setScalar(glad * GLAD.arms);

      const beat = now * GLAD.pace;
      const turn = (look - LOOKS.turn) * awake;
      driver.rotation.y = turn * SHOULDERS;
      driver.position.y = seat + thrown + glad * GLAD.hops * Math.abs(Math.sin(beat));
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
