import type { Group, Object3D } from 'three/webgpu';
import { createNote, createPlate } from '../shared/board.ts';
import type { Figure } from './models/figure.ts';
import { createGestures } from './robot/gestures.ts';

/** Kirill has written it before the robot began. */
const NOTE = ['It will say', '“done”.', 'Please check.'];
const NOTE_SIZE = 0.3;
/** It sticks on the back of his head, where he cannot see it. These are the ways from the joint of his head. */
const NOTE_AT = { y: 0.175, z: -0.262 };
/** Its top lies on the head, and it hangs a little crooked. */
const NOTE_LEANS = { back: 0.13, aside: 0.07 };
/** The strip of paper tape that holds it. */
const TAPE = { width: 0.13, height: 0.045, colour: 0xe8d9b0, y: 0.147, z: 0.004 };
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
  const note = createNote(NOTE, NOTE_SIZE);
  const tape = createPlate(TAPE.width, TAPE.height, [], TAPE.colour);
  tape.position.set(0, TAPE.y / NOTE_SIZE, TAPE.z / NOTE_SIZE);
  tape.rotation.z = -NOTE_LEANS.aside * 2;
  tape.scale.setScalar(1 / NOTE_SIZE);
  note.view.add(tape);
  note.view.position.set(0, NOTE_AT.y, NOTE_AT.z);
  note.view.rotation.set(NOTE_LEANS.back, Math.PI, NOTE_LEANS.aside);
  head.add(note.view);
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
