import { Group } from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { DARK_GREY, GREY, INK, LIGHT_GREY, WHITE, YELLOW } from '../../shared/colours.ts';
import { type Car, poseOf, ROAD } from './logic.ts';
import { createAxles } from './wheels.ts';

const createRoad = () =>
  buildBlocks([
    { size: [ROAD, 0.36, 2.3], at: [0, -0.3, 0], colour: DARK_GREY },
    ...[-4, -2, 0, 2, 4].map(
      (x): Block => ({ size: [0.9, 0.02, 0.12], at: [x, 0.06, 0], colour: WHITE }),
    ),
    { size: [0.2, 0.22, 2.3], at: [-ROAD / 2, 0, 0], colour: LIGHT_GREY },
    { size: [0.2, 0.22, 2.3], at: [ROAD / 2, 0, 0], colour: LIGHT_GREY },
  ]);

const createBody = () =>
  buildBlocks([
    { size: [2.6, 0.5, 1.1], at: [0, 0.42, 0], colour: LIGHT_GREY },
    { size: [1.3, 0.5, 1], at: [-0.2, 0.92, 0], colour: INK },
    { size: [1.4, 0.1, 1.1], at: [-0.2, 1.42, 0], colour: LIGHT_GREY },
    { size: [0.12, 0.5, 1.06], at: [-0.2, 0.92, 0], colour: LIGHT_GREY },
    { size: [0.1, 0.14, 1.16], at: [1.32, 0.42, 0], colour: GREY },
    { size: [0.1, 0.14, 1.16], at: [-1.32, 0.42, 0], colour: GREY },
    { size: [0.06, 0.18, 0.22], at: [1.31, 0.64, 0.36], colour: YELLOW },
    { size: [0.06, 0.18, 0.22], at: [1.31, 0.64, -0.36], colour: YELLOW },
  ]);

interface CarView {
  readonly view: Group;
  draw(car: Car, share: number): void;
}

/** A car on its short road. */
export function createCarView(): CarView {
  const axles = createAxles();
  const whole = new Group();
  whole.add(createBody(), ...axles.views);
  const view = new Group();
  view.add(createRoad(), whole);
  return {
    view,
    draw(car, share) {
      const { x, y, tilt, rolled } = poseOf(car, share);
      whole.position.set(x, y + 0.06, 0);
      whole.rotation.z = tilt;
      axles.show(car.grinds, rolled);
    },
  };
}
