import { clock } from '../world/building/clock.ts';
import type { Daylight } from '../world/daylight.ts';
import type { Point } from '../world/map.ts';
import { isOpening, type Story, sinceYes } from './story.ts';

/** From above one sees the shadows of the whole land around this place, and on the way down fewer and fewer. */
const SHADOWS = { from: 70, perMeter: 1.7, z: 12 };

interface Beginning {
  /** Sets the clock that everything follows while it is built. Before anything else is drawn. */
  tell(story: Story, share: number): void;
  /** The shadows of the building. Returns false as soon as they only have to follow the visitor. */
  light(daylight: Daylight, story: Story, visitor: Point, high: number): boolean;
}

/** From the first screen until the visitor may run. */
export function createBeginning(): Beginning {
  return {
    tell(story, share) {
      // A later chapter does not build the world again.
      clock.value = story.chapter === 'asks' ? 0 : Math.max(clock.value, sinceYes(story, share));
    },
    light(daylight, story, { x, z }, high) {
      if (!isOpening(story)) return false;
      const { from, perMeter, z: middle } = SHADOWS;
      const above = story.chapter === 'shows' ? Math.min(from, high * perMeter) : from;
      const down = 1 - above / from;
      daylight.follow(x * down, middle + (z - middle) * down, above, false);
      return true;
    },
  };
}
