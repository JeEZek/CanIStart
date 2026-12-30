import type { Group, Object3D } from 'three/webgpu';
import type { Figure } from './models/figure.ts';
import { createGestures } from './robot/gestures.ts';

/** The top of the helmet, from the joint of his head. */
const HELMET_TOP = 0.565;

interface Robot {
  readonly view: Group;
  /** Puts something on his helmet. It moves along with his head. */
  wear(thing: Object3D): void;
  /** `seconds` moves him a little, `joy` from 0 to 1 lifts both arms and makes him hop. */
  draw(seconds: number, joy: number): void;
}

/** The robot who has built everything, 1.2 high with his helmet. He looks along Z and waits with one hand up. */
export function createRobot(figure: Figure): Robot {
  const { view } = figure;
  const { head } = figure.bones(['head']);
  const move = createGestures(figure);
  return {
    view,
    wear(thing) {
      thing.position.y = HELMET_TOP;
      head.add(thing);
    },
    draw: move,
  };
}
