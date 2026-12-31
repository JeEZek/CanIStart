import { move } from '../core/climb.ts';
import { EMPTY_HANDS, type Grasp, type Grip, handle, isNear, type Point } from '../core/grab.ts';
import type { Wish } from '../core/input.ts';
import { type Land, type Walker, walk } from '../core/walk.ts';
import type { Thing } from '../things/contract.ts';
import type { Placed } from './placing.ts';
import { toWorld } from './spot.ts';

type One = Placed<Thing>['all'][number];

export interface Grabbing {
  readonly grasp: Grasp;
  /** What he holds. */
  readonly held: Thing | null;
  /** The nearest orange part that can be grabbed, in the large world. */
  readonly grip: Grip | null;
  /** One step of the visitor: what his hands do, and where he runs with that. */
  step(walker: Walker, wish: Wish, land: Land): Walker;
  /** Something takes him along, so he has nothing in his hands any more. */
  letGo(): void;
}

function lift({ spot, height }: One, point: Point): Point {
  return { ...toWorld(spot, point), y: height + point.y };
}

function gripOf(one: One): Grip | null {
  const { grip } = one.thing;
  return grip ? { ...grip, at: lift(one, grip.at), root: lift(one, grip.root) } : null;
}

/** Everything that is orange is grabbed and pulled in the same way. The things only say where they can be held. */
export function createGrabbing(all: readonly One[]): Grabbing {
  let grasp = EMPTY_HANDS;
  let held: One | null = null;
  let grip: Grip | null = null;
  /** What somebody has pressed on with the mouse or a finger. */
  let pressed: One | null = null;

  function findNearest({ x, z }: Walker): One | null {
    let best: One | null = null;
    let least = Number.POSITIVE_INFINITY;
    for (const one of all) {
      const away = one.thing.grip ? Math.hypot(one.spot.x - x, one.spot.z - z) : least;
      if (away >= least) continue;
      best = one;
      least = away;
    }
    return best;
  }

  return {
    get grasp() {
      return grasp;
    },
    get held() {
      return held?.thing ?? null;
    },
    get grip() {
      return grip;
    },
    letGo() {
      grasp = EMPTY_HANDS;
      // Whoever still presses afterwards does not run on to the next thing, so `pressed` stays.
      held = grip = null;
    },
    step(walker, wish, land) {
      const nearest = findNearest(walker);
      // As long as he presses he wants this thing and no other. When it is repaired, he does not run on to the next one.
      pressed = wish.grabs === 'far' ? (pressed ?? nearest) : null;
      const one = held ?? pressed ?? nearest;
      grip = one && gripOf(one);
      const handled = handle(grasp, walker, wish, grip);
      grasp = handled.grasp;
      held = grasp.isHolding ? one : null;
      // With something in his hands he cannot pull himself up over an edge.
      const go = grasp.isHolding ? walk : move;
      const next = go(handled.walker, handled.wish, land);
      // Whoever pulls runs backwards and keeps his eyes on it.
      return grasp.isHolding ? { ...next, turn: handled.walker.turn } : next;
    },
  };
}

/** Is he so near that space goes there and takes it instead of jumping? */
export const canGrab = ({ grip, grasp }: Grabbing, walker: Walker): boolean =>
  grip !== null && grasp.fallen === 0 && isNear(grip, walker);
