import { Group } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createBubble } from '../../shared/bubble.ts';
import { buildParrot } from './parrot.ts';
import { DOUBT } from './texts.ts';

const SMALL = 0.55;
/** First the robot boasts, then the parrot doubts. */
const THINKS_SECONDS = 1.1;

interface Doubter {
  readonly view: Group;
  /** One step of the game. `isHere` says that the robot is back and boasts. */
  step(isHere: boolean): void;
  draw(share: number): void;
}

/** The parrot of the forest comes along on the head of the robot. His feet are the zero point. */
export function createDoubter(): Doubter {
  const parrot = buildParrot();
  parrot.scale.setScalar(SMALL);
  // It would only fall on the robot.
  parrot.castShadow = false;
  const bubble = createBubble(DOUBT);
  const words = new Group().add(bubble.view);
  words.position.y = 0.55;
  words.scale.setScalar(SMALL);
  const view = new Group().add(parrot, words);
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
      parrot.rotation.set(0, Math.sin(now * 2.2) * 0.7, Math.sin(now * 3.1) * 0.08);
      bubble.draw();
    },
  };
}
