import { EMPTY_HANDS, type Grasp } from '../core/grab.ts';
import type { Wish } from '../core/input.ts';
import type { Walker } from '../core/walk.ts';
import { carriedAt } from '../world/building/arrival.ts';
import { heightAt, START } from '../world/map.ts';

/** So many steps he sits on the road after his fall. After the first number he gets up as soon as he wants to run. */
const SITS = { least: 24, most: 62 };
/** In this step of every other fall he already lies on his back. */
const LIES = 9;
/** In the air his legs kick up and down. */
const KICKS = { quick: 26, high: 0.6 };

interface Arriving {
  /** Can he run around already? */
  readonly isOver: boolean;
  /** While he sits on the road he has nothing in his hands. */
  readonly grasp: Grasp | null;
  /** One step. `since` counts the seconds from the moment when he may run, `walker` falls if nobody holds him. */
  step(since: number, walker: Walker, wish: Wish): Walker;
}

/** How the visitor comes into the new world: the arrow holds him, lets him fall on the road, and he sits there for a moment. */
export function createArriving(): Arriving {
  let isOver = false;
  /** So many steps ago he has touched the road. */
  let sits = 0;
  return {
    get isOver() {
      return isOver;
    },
    get grasp() {
      return sits > 0 && !isOver ? { ...EMPTY_HANDS, fallen: LIES + sits - 1 } : null;
    },
    step(since, walker, { right, ahead }) {
      const held = carriedAt(since);
      if (held) {
        const kicks = Math.sin(since * KICKS.quick) * KICKS.high;
        const y = heightAt(START.x, START.z) + held.high;
        // Only somebody who stands does not rise at all.
        return { ...walker, x: START.x + held.x, y, z: START.z, rise: kicks || KICKS.high };
      }
      // He falls straight down on his place.
      if (walker.rise !== 0) return { ...walker, x: START.x };
      sits++;
      const isAsked = right !== 0 || ahead !== 0;
      isOver = sits > SITS.most || (sits > SITS.least && isAsked);
      return walker;
    },
  };
}
