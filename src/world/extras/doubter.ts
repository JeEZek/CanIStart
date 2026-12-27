import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Group, Mesh } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { createBubble } from '../../shared/bubble.ts';
import { createModel, type Models } from '../../shared/model.ts';
import { createBird } from './bird.ts';
import { DOUBT } from './texts.ts';

/** Next to the robot he is a small bird, but his words are for everybody. */
const SMALL = 0.42;
/** The helmet is round, so he stands a little above its top. */
const LEGS = 0.03;
const WORDS = { size: 0.55, high: 0.5 };
/** First the robot boasts, then the parrot doubts. */
const THINKS_SECONDS = 1.1;
/** He looks around, and he holds his head aslant while he does not believe it. */
const LOOKS = { around: 0.5, pace: 2.2, aslant: 0.3 };

interface Doubter {
  readonly view: Group;
  /** One step of the game. `isHere` says that the robot is back and boasts. */
  step(isHere: boolean): void;
  draw(share: number): void;
}

/** The parrot of the forest comes along on the head of the robot. His feet are the zero point. */
export function createDoubter({ parrot: model }: Models): Doubter {
  const twin = createModel(new Group().add(clone(model.view)));
  // He has left his tree in the forest.
  twin.parts(['tree']).tree.scale.setScalar(0);
  twin.view.scale.setScalar(SMALL);
  twin.view.traverse((part) => {
    // His shadow would only fall on the robot.
    if (part instanceof Mesh) part.castShadow = false;
  });
  const parrot = createBird(twin);
  const { feet, head } = parrot;
  feet.position.y = LEGS;
  const bubble = createBubble(DOUBT);
  const words = new Group().add(bubble.view);
  words.position.y = WORDS.high;
  words.scale.setScalar(WORDS.size);
  const view = new Group().add(twin.view, words);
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
      const around = Math.sin(now * LOOKS.pace) * LOOKS.around;
      feet.rotation.y = around * 0.5;
      const doubt = Math.min(1, now / THINKS_SECONDS);
      head.rotation.y = around;
      head.rotation.z = -doubt * LOOKS.aslant;
      parrot.draw(now, 0, doubt);
      bubble.draw();
    },
  };
}
