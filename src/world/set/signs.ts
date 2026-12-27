import { Group, type Object3D } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { createLargeSign, createPlate } from '../../shared/board.ts';
import { DARK_GREY, RED, YELLOW } from '../../shared/colours.ts';
import { FLOOR, HALF, heightAt, SIGN_EDGE, SIGN_SKY } from '../map.ts';
import { SUN } from './cloth.ts';
import { FINISHED, REST, TESTED, TROUBLE } from './texts.ts';

/** The small signs of the robot: at the front edge of the world, at the end of the trail and on the sun. */
export function createSigns(): Object3D[] {
  const edge = createLargeSign({ width: 3.4, height: 1.05, middle: 1.25 }, REST);
  edge.position.set(SIGN_EDGE.x, heightAt(SIGN_EDGE.x, SIGN_EDGE.z), SIGN_EDGE.z);
  const sky = createLargeSign({ width: 2.3, height: 0.7, middle: 1.2 }, FINISHED);
  sky.position.set(SIGN_SKY.x, heightAt(SIGN_SKY.x, SIGN_SKY.z), SIGN_SKY.z);
  const label = createPlate(2, 0.85, TESTED);
  label.position.set(SUN.x + 0.8, SUN.y - 1.4, 0.12 - HALF);
  label.rotation.z = -0.07;
  return [edge, sky, label];
}

/** The billboard is built in small and then so many times larger. */
const LARGE = 8;
const AT = { x: 84, z: 30, turn: -0.3 };
const LOW = 1.5;
const WORDS = { wide: 5.6, tall: 2.5, frame: 0.18 };

/** Only from high above one sees who helps when a robot has made 99 more of them. */
export function createBillboard(): Group {
  const { wide, tall, frame } = WORDS;
  const words = createPlate(wide, tall, TROUBLE, YELLOW);
  words.position.set(0, LOW + tall / 2, 0.12);
  const post = (side: number): Block => ({
    size: [0.24, LOW, 0.2],
    at: [side * wide * 0.32, 0, -0.02],
    colour: DARK_GREY,
  });
  const board = buildBlocks([
    { size: [wide + frame * 2, tall + frame * 2, 0.16], at: [0, LOW - frame, 0], colour: RED },
    post(-1),
    post(1),
  ]);
  board.castShadow = false;
  const billboard = new Group().add(words, board);
  billboard.position.set(AT.x, FLOOR, AT.z);
  billboard.rotation.y = AT.turn;
  billboard.scale.setScalar(LARGE);
  return billboard;
}
