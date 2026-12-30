import type { Scene } from 'three/webgpu';
import { clock } from '../world/building/clock.ts';
import { createDust } from '../world/building/dust.ts';
import { planDust } from '../world/building/puffs.ts';
import type { Daylight } from '../world/daylight.ts';
import type { Point } from '../world/map.ts';
import { isOpening, type Story, sinceYes } from './story.ts';

/** From above one sees the shadows of the whole land around this place, and on the way down fewer and fewer. */
const SHADOWS = { from: 70, perMeter: 1.7, z: 12 };

interface Beginning {
  /** Sets the clock that everything follows while it is built. Before anything else is drawn. */
  draw(story: Story, share: number): void;
  /** The shadows of the building. Returns false as soon as they only have to follow the visitor. */
  light(daylight: Daylight, story: Story, visitor: Point, high: number): boolean;
}

/** From the first screen until the visitor may run. `things` are the places of everything that the arrow stamps. */
export function createBeginning(scene: Scene, things: readonly Point[]): Beginning {
  const dust = createDust(planDust(things));
  scene.add(dust.view);
  return {
    draw(story, share) {
      // A later chapter does not build the world again.
      clock.value = story.chapter === 'asks' ? 0 : Math.max(clock.value, sinceYes(story, share));
      dust.draw();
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
