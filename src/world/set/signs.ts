import type { Object3D } from 'three/webgpu';
import { createLargeSign, createPlate } from '../../shared/board.ts';
import { YELLOW } from '../../shared/colours.ts';
import { FLOOR, HALF, heightAt, SIGN_EDGE, SIGN_SKY } from '../map.ts';
import { SUN } from './cloth.ts';
import { FINISHED, REST, TESTED, TROUBLE } from './texts.ts';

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

/** The last sign is like all others, only so many times larger, and painted yellow. */
const LARGE = 14.5;
const AT = { x: 86, z: 30, turn: -0.3 };

/** Only from high above one sees who helps when a robot has made 99 more of them. */
export function createBillboard(): Object3D {
  const board = { width: 3.7, height: 1.6, middle: 1.5, colour: YELLOW };
  const billboard = createLargeSign(board, TROUBLE);
  billboard.castShadow = false;
  billboard.position.set(AT.x, FLOOR, AT.z);
  billboard.rotation.y = AT.turn;
  billboard.scale.setScalar(LARGE);
  return billboard;
}
