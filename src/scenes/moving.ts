import type { Act } from '../core/act.ts';
import { deedOf } from '../core/climb.ts';
import type { Wish } from '../core/input.ts';
import { type Land, standAt, type Walker } from '../core/walk.ts';
import { LAST_PLACE, START } from '../world/map.ts';
import { flyHome, isAstray, wayOutside } from './astray.ts';
import type { Grabbing } from './grabbing.ts';
import { partOf, type Story } from './story.ts';

interface Moving {
  readonly now: Walker;
  /** Where he was one step ago. */
  readonly before: Walker;
  /** What a thing does with him right now, or what he does himself when he does not simply run. */
  readonly act: Act | null;
  /** He has run so far away from the world that the robot has to ask him. */
  readonly isAstray: boolean;
  /** One step of the game. */
  step(story: Story, wish: Wish): void;
}

/** Things that can take the visitor along. */
interface Movers {
  readonly act: Act | null;
}

/**
 * Who moves the visitor? Mostly he himself. Sometimes a thing takes him along, and sometimes the story puts him
 * somewhere else. Whoever `isCalm` wants less motion and does not fly.
 */
export function createMoving(
  things: Movers,
  grabbing: Grabbing,
  land: Land,
  isCalm: boolean,
): Moving {
  let now = standAt(START.x, START.z, land);
  let before = now;
  let thrownFrom = now;
  let act: Act | null = null;
  let chapter: Story['chapter'] | null = null;
  let outside = 0;

  /** The story puts him somewhere else, and nobody sees him on the way. */
  function stand({ x, z }: { x: number; z: number }, turn: number): void {
    now = { ...standAt(x, z, land), way: now.way, turn };
    before = now;
  }

  return {
    get now() {
      return now;
    },
    get before() {
      return before;
    },
    get act() {
      return act;
    },
    get isAstray() {
      return isAstray(outside, now);
    },
    step(story, wish) {
      const isNew = story.chapter !== chapter;
      chapter = story.chapter;
      before = now;
      act = null;
      if (isNew) thrownFrom = now;
      // Whoever wants less motion is back at once.
      if (chapter === 'throws back') now = flyHome(thrownFrom, isCalm ? 1 : partOf(story), land);
      else if (isNew && chapter === 'returns') stand(LAST_PLACE, 0);
      else if (isNew && chapter === 'is over') stand(START, Math.PI);
      else {
        act = things.act;
        if (act) grabbing.letGo();
        now = act ? act.walker : grabbing.step(now, wish, land);
        act ??= deedOf(now);
      }
      outside = wayOutside(outside, before, now);
    },
  };
}
