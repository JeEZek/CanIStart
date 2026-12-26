import { Group, type Object3D } from 'three/webgpu';
import { buildBlocks } from '../../shared/blocks.ts';
import { createPlate } from '../../shared/board.ts';
import { DARK_GREY, LIGHT_GREY } from '../../shared/colours.ts';
import { HALF, heightAt, SIGN_EDGE, SIGN_SKY } from '../map.ts';
import { SUN } from './cloth.ts';
import { FINISHED, REST, TESTED } from './texts.ts';

/** A white board of the robot on two posts, with its middle `high` above the ground. */
function createBoard(lines: readonly string[], wide: number, tall: number, high: number): Group {
  const words = createPlate(wide, tall, lines);
  words.position.set(0, high, 0.06);
  const low = high - tall / 2;
  return new Group().add(
    words,
    buildBlocks([
      { size: [wide + 0.12, tall + 0.12, 0.08], at: [0, low - 0.06, -0.02], colour: LIGHT_GREY },
      ...[-1, 1].map((side) => ({
        size: [0.12, low + 0.2, 0.08] as const,
        at: [side * wide * 0.36, -0.1, -0.02] as const,
        colour: DARK_GREY,
      })),
    ]),
  );
}

/** The small signs of the robot: at the front edge of the world, at the end of the trail and on the sun. */
export function createSigns(): Object3D[] {
  const edge = createBoard(REST, 3.4, 1, 1.25);
  edge.position.set(SIGN_EDGE.x, heightAt(SIGN_EDGE.x, SIGN_EDGE.z), SIGN_EDGE.z);
  const sky = createBoard(FINISHED, 2.3, 0.6, 1.2);
  sky.position.set(SIGN_SKY.x, heightAt(SIGN_SKY.x, SIGN_SKY.z), SIGN_SKY.z);
  const label = createPlate(2, 0.85, TESTED);
  label.position.set(SUN.x + 0.8, SUN.y - 1.4, 0.12 - HALF);
  label.rotation.z = -0.07;
  return [edge, sky, label];
}
