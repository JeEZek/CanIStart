import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';
import { pop } from '../../shared/pop.ts';

/** His cheek lies on his fist. So far his head leans to the side and to the front, in radians. */
const LEANS = { aside: 0.36, ahead: 0.02 };
/** In the file he looks half to the left, where the car would drive, and half out to the camera. */
const LOOKS = { left: 0.643, out: 0.766 };
/** His head sinks slowly, then he wakes up for a moment. */
const NODS = { seconds: 5.2, sinks: 0.9, deep: 0.09 };
/** His fingers knock on the steering wheel, a few times and then again after a while. */
const KNOCKS = { every: 3.4, long: 1, pace: 19, deep: 0.05 };
const WAKES_SECONDS = 0.35;
/** When he is glad he turns to the visitor, jumps on his seat and waves. His arms are longer then, so that his hands are above his head. */
const GLAD = { turn: 0.72, hops: 0.05, pace: 7, waves: 0.2, sways: 0.12, arms: 1.4 };

function nodOf(now: number): number {
  const part = (now % NODS.seconds) / NODS.seconds;
  if (part < NODS.sinks) return smooth(part / NODS.sinks);
  return 1 - smooth((part - NODS.sinks) / (1 - NODS.sinks));
}

interface Driver {
  /** `gladFor` says for how many seconds the car has had round wheels, less than 0 before. */
  draw(now: number, gladFor: number): void;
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
  return {
    draw(now, gladFor) {
      const wakes = pop(gladFor / WAKES_SECONDS);
      const bored = gladFor < 0 ? 1 : 0;
      driverBored.scale.setScalar(bored);
      driverArmL.scale.setScalar(bored);
      driverArmR.scale.setScalar(bored);
      driverGlad.scale.setScalar(1 - bored);
      driverUpL.scale.setScalar(wakes * GLAD.arms);
      driverUpR.scale.setScalar(wakes * GLAD.arms);

      const beat = now * GLAD.pace;
      driver.rotation.y = GLAD.turn * wakes;
      driver.position.y = seat + wakes * GLAD.hops * Math.abs(Math.sin(beat));
      driverUpL.rotation.x = Math.sin(beat * 1.3) * GLAD.waves;
      driverUpR.rotation.x = Math.sin(beat * 1.3 + 1) * GLAD.waves;

      const rest = 1 - wakes;
      const ahead = (LEANS.ahead + nodOf(now) * NODS.deep) * rest;
      const aside = LEANS.aside * rest + Math.sin(beat) * GLAD.sways * wakes;
      head.rotation.set(
        LOOKS.left * aside + LOOKS.out * ahead,
        0,
        LOOKS.left * ahead - LOOKS.out * aside,
      );

      const isKnocking = now % KNOCKS.every < KNOCKS.long;
      const knock = Math.abs(Math.sin(now * KNOCKS.pace)) * KNOCKS.deep;
      driverArmR.rotation.z = isKnocking ? knock : 0;
    },
  };
}
