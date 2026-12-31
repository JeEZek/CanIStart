import type { Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import type { Wish } from '../core/input.ts';
import type { Stage } from '../core/stage.ts';
import { coverWithClay } from '../world/building/clay.ts';
import { clock, partOf } from '../world/building/clock.ts';
import { createDust } from '../world/building/dust.ts';
import { planDust } from '../world/building/puffs.ts';
import type { Daylight } from '../world/daylight.ts';
import type { Point } from '../world/map.ts';
import { createProgram } from './arrow.ts';
import { createChecks } from './checks.ts';
import { isFilm, isOpening, type Story, sinceYes } from './story.ts';

/** So many times faster it goes as long as somebody holds a key to run. */
const HURRIES = 3;
/** From above one sees the shadows of the whole land around this place, and on the way down fewer and fewer. */
const SHADOWS = { from: 70, perMeter: 1.7, z: 12 };

/** Whoever already wants to run does not have to wait so long. So many steps the story goes now. */
export const hurry = (story: Story, { right, ahead }: Wish): number =>
  isFilm(story) && (right !== 0 || ahead !== 0) ? HURRIES : 1;

/**
 * What the clock of the building shows now, `before` is what it has shown until now. In the opening it follows the
 * story, whatever has been rehearsed. Later it never goes back, so no other chapter builds the world again.
 */
export function clockAt(story: Story, share: number, before: number): number {
  const seconds = sinceYes(story, share);
  return isOpening(story) ? seconds : Math.max(before, seconds);
}

interface Beginning {
  /** Sets the clock that everything follows while it is built. Before anything else is drawn. */
  draw(story: Story, share: number): void;
  /** Everything over the picture, when the camera is at its place. `visitor` is where one sees him. */
  write(visitor: Vector3): void;
  /** The light of the grey world. Returns false as soon as the shadows only have to follow the visitor. */
  light(daylight: Daylight, story: Story, visitor: Point, high: number): boolean;
}

/** From the first screen until the visitor may run. `things` are the places of everything that the arrow stamps. */
export function createBeginning(
  { scene, camera, renderer }: Stage,
  trees: readonly Point[],
  things: readonly Point[],
): Beginning {
  const dust = createDust(planDust(things));
  scene.add(dust.view);
  coverWithClay(scene);
  const program = createProgram(camera, renderer.domElement, trees, things);
  const checks = createChecks();
  return {
    draw(story, share) {
      clock.value = clockAt(story, share, clock.value);
      dust.draw();
    },
    write(visitor) {
      program.draw(visitor);
      checks.draw();
    },
    light(daylight, story, { x, z }, high) {
      daylight.cool(1 - smooth(partOf('colour')));
      if (!isOpening(story)) return false;
      const { from, perMeter, z: middle } = SHADOWS;
      const above = story.chapter === 'shows' ? Math.min(from, high * perMeter) : from;
      const down = 1 - above / from;
      daylight.follow(x * down, middle + (z - middle) * down, above, false);
      return true;
    },
  };
}
