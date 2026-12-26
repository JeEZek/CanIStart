import type { Group, Object3D } from 'three/webgpu';
import { createNote } from '../shared/board.ts';
import type { Figure } from './models/figure.ts';
import { createGestures } from './robot/gestures.ts';

/** Kirill has written it before the robot began. */
const NOTE = ['It will say', '“done”.', 'Please check.'];
const NOTE_SIZE = 0.46;
/** It sticks on his back, right behind the belt. These are the ways from the joint of his body. */
const NOTE_AT = { y: 0.165, z: -0.225 };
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
  const { body, head } = figure.bones(['body', 'head']);
  const move = createGestures(figure);
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(0, NOTE_AT.y, NOTE_AT.z);
  note.view.rotation.set(0.05, Math.PI, 0.06);
  body.add(note.view);
  return {
    view,
    wear(thing) {
      thing.position.y = HELMET_TOP;
      head.add(thing);
    },
    draw(seconds, joy) {
      note.draw(true, seconds);
      // While he looks at us nobody sees his back.
      note.view.visible &&= view.rotation.y !== 0;
      move(seconds, joy);
    },
  };
}
