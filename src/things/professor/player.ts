import { EMPTY_HANDS, handle, isNear } from '../../core/grab.ts';
import { NO_WISH, type Wish } from '../../core/input.ts';
import { type Land, standAt, type Walker, walk } from '../../core/walk.ts';
import { obstaclesAt } from './crowd.ts';
import { finish, gripOf, start, step } from './logic.ts';
import { floorOn } from './lying.ts';
import { awayFrom } from './reach.ts';
import { SLAM } from './wayDown.ts';

const LONGEST = 30 * 60;

/** The way to the free place before the board. From behind he goes around the end of the pedestal where no books are. */
function toTheFront({ x, z }: Walker): Wish {
  if (z < -1 && x < 3) return { ...NO_WISH, right: 1 };
  const far = Math.hypot(x, 3.2 - z) || 1;
  return { ...NO_WISH, right: -x / far, ahead: (z - 3.2) / far };
}

/** Somebody who plays with the real rules of his hands and his feet, also while the board moves him. Only the tests need him. */
export function enter(x: number, z: number) {
  let card = start;
  const land: Land = {
    heightAt: (right, near) =>
      card.fallen < SLAM ? 0 : Math.max(0, floorOn({ x: right, z: near }, card.burst > 0)),
    get obstacles() {
      return obstaclesAt(card.fallen);
    },
  };
  let him = standAt(x, z, land);
  let grasp = EMPTY_HANDS;
  /** The largest way that he has made in one step. */
  let farthest = 0;

  function play(wish: Wish): void {
    const before = him;
    const act = card.guest?.act ?? card.haul.tug?.act;
    if (act) {
      him = act.walker;
      grasp = EMPTY_HANDS;
    } else {
      const handled = handle(grasp, him, wish, gripOf(card));
      grasp = handled.grasp;
      const next = walk(handled.walker, handled.wish, land);
      him = grasp.isHolding ? { ...next, turn: handled.walker.turn } : next;
    }
    farthest = Math.max(farthest, Math.hypot(him.x - before.x, him.z - before.z));
    card = step(card, him, grasp.isHolding, wish);
  }

  return {
    get card() {
      return card;
    },
    get him() {
      return him;
    },
    get farthest() {
      return farthest;
    },
    play,
    wait(steps: number, wish = NO_WISH): void {
      for (let i = 0; i < steps; i++) play(wish);
    },
    /** Goes to the end of the rope, holds it and walks this way, or straight away from the board. Until this is true. */
    pull(isEnough = () => card.fallen > 0, way?: Wish): void {
      for (let i = 0; i < LONGEST && !isEnough(); i++) {
        const { awayX, awayZ } = awayFrom(him);
        const away = way ?? { ...NO_WISH, right: awayX, ahead: -awayZ };
        const grip = gripOf(card);
        if (card.haul.isHeld) play({ ...away, grabs: 'near' });
        else play(grip && isNear(grip, him) ? { ...NO_WISH, grabs: 'near' } : toTheFront(him));
      }
    },
    /** Until the board has been falling for so many steps. */
    fall(until: number, wish = NO_WISH): void {
      while (card.fallen > 0 && card.fallen < until) play(wish);
    },
    finish(): void {
      card = finish(card);
    },
  };
}
