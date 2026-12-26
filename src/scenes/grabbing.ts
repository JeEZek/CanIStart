import { EMPTY_HANDS, type Grasp, type Grip, handle, type Point } from '../core/grab.ts';
import type { Wish } from '../core/input.ts';
import { type Land, type Walker, walk } from '../core/walk.ts';
import type { Thing } from '../things/contract.ts';
import { type Placed, toWorld } from './placing.ts';

type One = Placed<Thing>['all'][number];

interface Grabbing {
  readonly grasp: Grasp;
  /** What he holds. */
  readonly held: Thing | null;
  /** One step of the visitor: what his hands do, and where he runs with that. */
  step(walker: Walker, wish: Wish, land: Land): Walker;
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
    step(walker, wish, land) {
      const one = held ?? findNearest(walker);
      const handled = handle(grasp, walker, wish, one && gripOf(one));
      grasp = handled.grasp;
      held = grasp.isHolding ? one : null;
      const next = walk(handled.walker, handled.wish, land);
      // Whoever pulls runs backwards and keeps his eyes on it.
      return grasp.isHolding ? { ...next, turn: handled.walker.turn } : next;
    },
  };
}
