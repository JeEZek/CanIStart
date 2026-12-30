import type { Object3D } from 'three/webgpu';
import { createLargeSign, createPlate } from '../../shared/board.ts';
import { HALF, heightAt, SIGN_EDGE, SIGN_SKY } from '../map.ts';
import { SUN } from './cloth.ts';
import { FINISHED, REST, TESTED } from './texts.ts';

/** The small signs of the robot: at the front edge of the world, at the end of the last road and on the sun. */
export function createSigns(): Object3D[] {
  const edge = createLargeSign({ width: SIGN_EDGE.width, height: 1.05, middle: 1.25 }, REST);
  edge.position.set(SIGN_EDGE.x, heightAt(SIGN_EDGE.x, SIGN_EDGE.z), SIGN_EDGE.z);
  const sky = createLargeSign({ width: SIGN_SKY.width, height: 0.7, middle: 1.2 }, FINISHED);
  sky.position.set(SIGN_SKY.x, heightAt(SIGN_SKY.x, SIGN_SKY.z), SIGN_SKY.z);
  const label = createPlate(2, 0.85, TESTED);
  label.position.set(SUN.x + 0.8, SUN.y - 1.4, 0.12 - HALF);
  label.rotation.z = -0.07;
  return [edge, sky, label];
}
