import { Group } from 'three/webgpu';
import { buildBlocks } from './blocks.ts';
import { createPlate, nail } from './board.ts';
import { INK, WHITE } from './colours.ts';
import { pop } from './pop.ts';

/** What somebody says: how wide a letter and how high a line is, and the room around the words. */
const BUBBLE = { letter: 0.19, line: 0.4, edge: 0.3, frame: 0.05, tail: 0.3, opensInSteps: 14 };

interface Bubble {
  readonly view: Group;
  /** One step of the game: opens while he talks and closes when he is silent. */
  step(isTalking: boolean): void;
  draw(): void;
}

/** What somebody says. The tip of the bubble is at its zero point, right above his head. */
export function createBubble(lines: readonly string[]): Bubble {
  const { letter, line, edge, frame, tail, opensInSteps } = BUBBLE;
  const width = Math.max(...lines.map(({ length }) => length)) * letter + edge;
  const height = lines.length * line + edge;
  const words = createPlate(width, height, lines, WHITE);
  words.position.y = tail + height / 2;
  const back = buildBlocks([
    {
      size: [width + frame * 2, height + frame * 2, 0.01],
      at: [0, tail - frame, -0.03],
      colour: INK,
    },
    {
      size: [0.24, 0.24, 0.01],
      at: [0, tail - 0.2, -0.03],
      colour: INK,
      turn: [0, 0, Math.PI / 4],
    },
  ]);
  const view = new Group();
  const bubble = nail(words, back);
  bubble.castShadow = false;
  view.add(bubble);
  view.visible = false;
  let open = 0;
  return {
    view,
    step(isTalking) {
      open = Math.min(1, Math.max(0, open + (isTalking ? 1 : -1) / opensInSteps));
    },
    draw() {
      view.visible = open > 0;
      view.scale.setScalar(pop(open));
    },
  };
}
