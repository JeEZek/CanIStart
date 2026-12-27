import { smooth } from '../../core/curves.ts';
import type { Model } from '../../shared/model.ts';

/** L is on the left side of the picture. The three legs of a side are counted from the front. */
const LEGS = ['legL0', 'legL1', 'legL2', 'legR0', 'legR1', 'legR2'] as const;
const PARTS = ['crab', 'eyeL', 'eyeR', 'armL', 'armR', 'nipL', 'nipR', ...LEGS] as const;

/** Crabs go sideways: so far, and so often per second, with a rest at both ends. */
const WALK = { far: 0.2, pace: 1.1, rests: 1.6 };
const STEPS = { pace: 11, high: 0.3 };
const ARMS = { wave: 0.09, pace: 2.2, up: 0.22 };
/** The movable finger of a claw closes by this angle. In a quiet moment it snaps twice and then waits. */
const SNAP = { angle: 0.5, pace: 9, every: 3.4, twice: (2 * Math.PI * 2) / 9 };
const LOOK = { aside: 0.55, up: 0.2 };

/** Goes to and fro between -1 and 1 and stays a while at both ends. */
const toAndFro = (angle: number, rests: number) =>
  Math.max(-1, Math.min(1, Math.sin(angle) * rests));

/** A crab that is never quite still. `home` is where it stands, `loud` from 0 to 1 says how much it shouts. */
export function createCrab(model: Model, home: number) {
  const parts = model.parts(PARTS);
  const { crab, eyeL, eyeR, armL, armR, nipL, nipR } = parts;
  const legs = LEGS.map((name) => parts[name]);
  return {
    body: crab,
    draw(now: number, loud: number) {
      const way = now * WALK.pace;
      const aside = toAndFro(way, WALK.rests) * WALK.far;
      const isWalking = Math.abs(Math.sin(way) * WALK.rests) < 1;
      crab.position.x = home + Math.cos(crab.rotation.y) * aside;
      crab.position.z = -Math.sin(crab.rotation.y) * aside;
      legs.forEach((leg, i) => {
        const step = isWalking ? Math.sin(now * STEPS.pace + i * 2.1) * STEPS.high : 0;
        leg.rotation.z = step * (1 - loud);
      });

      const quiet = now % SNAP.every < SNAP.twice ? 1 : 0;
      const shut = (1 - Math.cos(now * SNAP.pace)) / 2;
      nipR.rotation.z = shut * SNAP.angle * Math.max(quiet, loud);
      nipL.rotation.z = -shut * SNAP.angle * Math.max(1 - quiet, loud);
      const wave = Math.sin(now * ARMS.pace) * ARMS.wave;
      armR.rotation.z = wave + loud * ARMS.up;
      armL.rotation.z = wave - loud * ARMS.up;

      // It looks somewhere, stays there, and suddenly looks somewhere else.
      const aim = toAndFro(now * 0.9 + 2 * Math.sin(now * 0.37), 3) * (1 - loud);
      eyeL.rotation.y = eyeR.rotation.y = aim * LOOK.aside;
      eyeL.rotation.x = eyeR.rotation.x = -smooth(Math.sin(now * 0.7)) * LOOK.up;
    },
  };
}
