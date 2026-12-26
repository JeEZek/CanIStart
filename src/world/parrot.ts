import { Group, type Mesh } from 'three/webgpu';
import { STEP_SECONDS } from '../core/steps.ts';
import { buildBlocks } from '../shared/blocks.ts';
import { createBubble } from '../shared/bubble.ts';
import { BLUE, DARK_GREY, INK, RED, WHITE, YELLOW } from '../shared/colours.ts';
import { DOUBT } from './texts.ts';

const SMALL = 0.55;
/** First the robot boasts, then the parrot doubts. */
const THINKS_SECONDS = 1.1;

interface Parrot {
  readonly view: Group;
  /** One step of the game. `isHere` says that the robot is back and boasts. */
  step(isHere: boolean): void;
  draw(share: number): void;
}

/** He looks along Z, his feet are the zero point. */
const buildBody = (): Mesh =>
  buildBlocks([
    { size: [0.36, 0.5, 0.4], at: [0, 0.06, 0], colour: RED, turn: [0.25, 0, 0] },
    { size: [0.2, 0.7, 0.08], at: [0, -0.42, -0.36], colour: BLUE, turn: [0.45, 0, 0] },
    { size: [0.08, 0.72, 0.1], at: [0, -0.46, -0.37], colour: YELLOW, turn: [0.45, 0, 0] },
    { size: [0.36, 0.34, 0.36], at: [0, 0.52, 0.1], colour: RED },
    { size: [0.14, 0.18, 0.18], at: [0, 0.54, 0.34], colour: WHITE },
    { size: [0.1, 0.1, 0.1], at: [0, 0.48, 0.36], colour: INK },
    { size: [0.06, 0.24, 0.1], at: [0, 0.84, 0.14], colour: YELLOW, turn: [-0.3, 0, 0] },
    { size: [0.06, 0.2, 0.1], at: [0, 0.82, 0.02], colour: BLUE, turn: [-0.6, 0, 0] },
    ...[-1, 1].flatMap((side) => [
      { size: [0.03, 0.16, 0.16], at: [side * 0.19, 0.64, 0.16], colour: WHITE } as const,
      { size: [0.03, 0.08, 0.08], at: [side * 0.2, 0.68, 0.18], colour: INK } as const,
      { size: [0.1, 0.08, 0.14], at: [side * 0.1, -0.02, 0.06], colour: DARK_GREY } as const,
    ]),
  ]);

/** At the end he sits on the head of the robot. */
export function createParrot(): Parrot {
  const body = buildBody();
  body.scale.setScalar(SMALL);
  // It would only fall on the robot.
  body.castShadow = false;
  const bubble = createBubble(DOUBT);
  const words = new Group().add(bubble.view);
  words.position.y = 0.55;
  words.scale.setScalar(SMALL);
  const view = new Group().add(body, words);
  let steps = 0;
  return {
    view,
    step(isHere) {
      steps = isHere ? steps + 1 : 0;
      bubble.step(steps * STEP_SECONDS > THINKS_SECONDS);
    },
    draw(share) {
      const now = (steps + share) * STEP_SECONDS;
      view.visible = steps > 0;
      body.rotation.set(0, Math.sin(now * 2.2) * 0.7, Math.sin(now * 3.1) * 0.08);
      bubble.draw();
    },
  };
}
