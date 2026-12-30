import { STEP_SECONDS } from '../../../core/steps.ts';
import { isOut } from '../fires.ts';
import { HYDRANT } from '../places.ts';
import { angleTo, type Way } from '../ways.ts';
import type { Rescue } from './rescue.ts';
import { isInWay, isThere, PACE, type Runner, run, stand } from './runner.ts';
import { alongHose, BEHIND, FIRE, STATIONS } from './stations.ts';

/** What a fireman can do. There is a pose for each of them, in `inBed.ts` and `atWork.ts`. */
export type Does =
  | 'sleeps'
  | 'sits up'
  | 'takes off'
  | 'hops out'
  | 'tumbles'
  | 'gets up'
  | 'runs'
  | 'rolls'
  | 'lifts'
  | 'looks'
  | 'gets wet'
  | 'sprays'
  | 'turns'
  | 'helps'
  | 'waves'
  | 'yawns'
  | 'walks'
  | 'lies down'
  | 'stands';

export interface Man extends Runner {
  readonly does: Does;
  /** So many steps he has been doing it, and so many of them somebody has stood in his way. */
  readonly for: number;
  readonly held: number;
}

export const steps = (seconds: number): number => Math.round(seconds / STEP_SECONDS);

/** They run around whoever stands in their way. But after so many seconds they do not care any more. */
const PATIENT = 1;
const NOBODY: Way = { x: 1000, z: 1000 };
const ON_THE_WAY: readonly Does[] = ['runs', 'rolls', 'walks'];
/** So far to the side they look when they look at you. */
const TO_YOU = 0.25;
/** So many seconds after the bell each of them wakes up. The second one hears nothing until the sock hits him. */
export const WAKES = { first: 0.7, second: 1.05 };
/** All of this in seconds. */
export const LASTS = {
  sitsUp: 1.15,
  /** The sock from his face. */
  takesOff: 1.6,
  hopsOut: 0.42,
  tumbles: 0.68,
  getsUp: 0.42,
  lifts: 0.3,
  getsWet: 0.75,
  turns: 0.6,
  waves: 2.6,
  yawns: 1.5,
  liesDown: 0.75,
};

/** He sleeps, and when he sits up he looks at his feet. `side` is where his pillow is. */
export const sleeper = ({ x, z }: Way, side: number): Man => ({
  x,
  z,
  turn: (side * -Math.PI) / 2,
  speed: 0,
  way: 0,
  does: 'sleeps',
  for: 0,
  held: 0,
});

const begin = (man: Man, does: Does): Man => ({ ...man, does, for: 0, held: 0 });
const after = (man: Man, seconds: number, does: Does): Man =>
  man.for < steps(seconds) ? man : begin(man, does);

/** One step later. Comes with whom he has to run around. */
function later(man: Man, visitor: Way): readonly [Man, Way] {
  const isHeld = ON_THE_WAY.includes(man.does) && isInWay(man, visitor);
  const next = { ...man, for: man.for + 1, held: man.held + Number(isHeld) };
  return [next, next.held > steps(PATIENT) ? NOBODY : visitor];
}

/** Goes there and then does the next thing. */
function goTo(man: Man, goal: Way, him: Way, next: Does, pace = PACE.runs): Man {
  const there = run(man, goal, him, pace);
  return isThere(there, goal, him) ? begin({ ...there, speed: 0 }, next) : there;
}

/** He sits up, puts on his helmet, rolls the hose to the house and holds its end into the fire. */
export function stepFirst(rescue: Rescue, visitor: Way): Man {
  const [man, him] = later(rescue.men[0], visitor);
  const toFire = angleTo(man, FIRE);
  switch (man.does) {
    case 'sleeps':
      return rescue.steps < steps(WAKES.first) ? man : begin(man, 'sits up');
    case 'sits up':
      return after(man, LASTS.sitsUp, 'hops out');
    case 'hops out':
      return after(man, LASTS.hopsOut, 'runs');
    case 'runs':
      if (man.z < STATIONS.aside.z - 0.05) return run(man, STATIONS.aside, him, PACE.runs, true);
      return goTo(man, STATIONS.pushes, him, 'rolls');
    case 'rolls': {
      const goal = alongHose(rescue.rolled);
      const behind = run(man, { x: goal.x - BEHIND, z: goal.z }, him, PACE.runs * 1.25, true);
      return rescue.rolled < 1 ? behind : begin({ ...behind, speed: 0 }, 'lifts');
    }
    case 'lifts':
      return after(stand(man, toFire, him), LASTS.lifts, 'looks');
    case 'looks':
      return rescue.bulge < 1 ? stand(man, toFire, him) : begin(man, 'gets wet');
    case 'gets wet':
      return after(stand(man, toFire, him), LASTS.getsWet, 'sprays');
    case 'sprays':
      return isOut(rescue.aimed) ? begin(man, 'waves') : stand(man, toFire, him);
    case 'waves':
      return after(stand(man, TO_YOU, him), LASTS.waves, 'stands');
    default:
      return stand(man, TO_YOU, him);
  }
}

/** The sock wakes him. He falls out of his bed, opens the water and comes back to help. Then he goes to bed again. */
export function stepSecond(rescue: Rescue, visitor: Way): Man {
  const [man, him] = later(rescue.men[1], visitor);
  switch (man.does) {
    case 'sleeps':
      // Afterwards nobody wakes him again.
      return rescue.steps < steps(WAKES.second) || isOut(rescue.aimed)
        ? man
        : begin(man, 'takes off');
    case 'takes off':
      return after(man, LASTS.takesOff, 'tumbles');
    case 'tumbles':
      return after(man, LASTS.tumbles, 'gets up');
    case 'gets up':
      return after(man, LASTS.getsUp, 'runs');
    case 'runs':
      if (rescue.bulge > 0)
        return man.x < STATIONS.back.x - 0.05
          ? run(man, STATIONS.back, him, PACE.runs, true)
          : goTo(man, STATIONS.helps, him, 'helps');
      if (man.x > STATIONS.middle.x + 0.05) return run(man, STATIONS.middle, him, PACE.runs, true);
      return goTo(man, STATIONS.opens, him, 'turns');
    case 'turns':
      return rescue.bulge > 0.12 ? begin(man, 'runs') : stand(man, angleTo(man, HYDRANT), him);
    case 'helps':
      return isOut(rescue.aimed) ? begin(man, 'waves') : stand(man, angleTo(man, FIRE), him);
    case 'waves':
      return after(stand(man, -TO_YOU, him), LASTS.waves - 0.4, 'yawns');
    case 'yawns':
      return after(stand(man, 0.2, him), LASTS.yawns, 'walks');
    case 'walks':
      if (man.x < STATIONS.beforeBed.x - 0.05)
        return run(man, STATIONS.beforeBed, him, PACE.walks, true);
      return goTo(man, STATIONS.bed, him, 'lies down', PACE.walks);
    case 'lies down':
      return after(man, LASTS.liesDown, 'sleeps');
    default:
      return stand(man, 0, him);
  }
}
