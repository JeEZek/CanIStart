import { Group } from 'three/webgpu';
import { buildBlocks } from '../shared/blocks.ts';
import { createNote } from '../shared/board.ts';
import { DARK_GREY, INK, LIGHT_GREY, MINT, RED, WHITE } from '../shared/colours.ts';

/** Kirill has written it before the robot began. */
const NOTE = ['It will say', '“done”.', 'Please check.'];
const NOTE_SIZE = 0.5;

interface Robot {
  readonly view: Group;
  /** `seconds` moves him a little, `joy` from 0 to 1 lifts both arms. */
  draw(seconds: number, joy: number): void;
}

function arm(x: number): Group {
  const group = new Group();
  group.position.set(x, 0.5, 0);
  const blocks = buildBlocks([
    { size: [0.08, 0.3, 0.08], at: [0, -0.3, 0], colour: DARK_GREY },
    { size: [0.13, 0.13, 0.13], at: [0, -0.4, 0], colour: WHITE },
  ]);
  blocks.castShadow = false;
  group.add(blocks);
  return group;
}

/** The robot of the first draft made of boxes, about 1 high. He looks along Z and waits with one hand up. */
export function createRobot(): Robot {
  const body = buildBlocks([
    { size: [0.4, 0.34, 0.28], at: [0, 0.22, 0], colour: LIGHT_GREY },
    { size: [0.12, 0.12, 0.04], at: [0, 0.34, 0.14], colour: RED },
    { size: [0.09, 0.14, 0.09], at: [-0.1, 0.08, 0], colour: DARK_GREY },
    { size: [0.09, 0.14, 0.09], at: [0.1, 0.08, 0], colour: DARK_GREY },
    { size: [0.14, 0.1, 0.2], at: [-0.1, 0, 0.03], colour: RED },
    { size: [0.14, 0.1, 0.2], at: [0.1, 0, 0.03], colour: RED },
  ]);
  const head = new Group();
  head.position.y = 0.6;
  head.add(
    buildBlocks([
      { size: [0.56, 0.4, 0.38], at: [0, 0, 0], colour: LIGHT_GREY },
      { size: [0.46, 0.28, 0.04], at: [0, 0.06, 0.19], colour: INK },
      { size: [0.06, 0.12, 0.02], at: [-0.1, 0.16, 0.215], colour: MINT },
      { size: [0.06, 0.12, 0.02], at: [0.1, 0.16, 0.215], colour: MINT },
      { size: [0.1, 0.025, 0.02], at: [0, 0.095, 0.215], colour: MINT },
      { size: [0.06, 0.14, 0.14], at: [-0.3, 0.13, 0], colour: RED },
      { size: [0.06, 0.14, 0.14], at: [0.3, 0.13, 0], colour: RED },
      { size: [0.02, 0.16, 0.02], at: [0.1, 0.4, 0], colour: DARK_GREY },
      { size: [0.08, 0.08, 0.08], at: [0.1, 0.56, 0], colour: RED },
    ]),
  );
  const left = arm(-0.25);
  const right = arm(0.25);
  const view = new Group();
  const note = createNote(NOTE, NOTE_SIZE);
  note.view.position.set(0, 0.42, -0.26);
  note.view.rotation.set(0.05, Math.PI, 0.06);
  view.add(body, head, left, right, note.view);
  return {
    view,
    draw(seconds, joy) {
      note.draw(true, seconds);
      // While he looks at us nobody sees his back.
      note.view.visible &&= view.rotation.y !== 0;
      head.rotation.z = Math.sin(seconds * 0.9) * 0.05;
      head.rotation.y = Math.sin(seconds * 0.5) * 0.08;
      right.rotation.z = 2.35 + Math.sin(seconds * 3) * 0.12;
      left.rotation.z = -0.15 - joy * (2.2 + Math.sin(seconds * 9) * 0.2);
      body.position.y = joy * Math.abs(Math.sin(seconds * 7)) * 0.12;
      head.position.y = 0.6 + body.position.y;
    },
  };
}
