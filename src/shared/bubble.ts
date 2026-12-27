import { float } from 'three/tsl';
import { type BufferGeometry, CylinderGeometry, Group, Mesh } from 'three/webgpu';
import { paint } from './board.ts';
import { createLettered, layLetters, leaveEmpty, letteredColour } from './letters.ts';
import { pop } from './pop.ts';
import { createPuff } from './puff.ts';
import { clearUp } from './seeThrough.ts';
import { carve, glue, NO_WOOD, SAWN } from './wood.ts';

/** What somebody says: how wide a letter and how high a line is, the room around the words, and how high it hangs. */
const BUBBLE = { letter: 0.19, line: 0.4, edge: 0.3, tail: 0.3, opensInSteps: 14 };
/** `more` is a rim around the words. In the evening its front is in the shade, `glow` keeps it white. */
const PORCELAIN = { colour: 0xfffdf8, rough: 0.4, round: 0.28, thick: 0.08, more: 0.07, glow: 0.3 };
/** The tail is a soft triangle from inside the bubble to his head. It lies a little further back. */
const TAIL = { wide: 0.26, aside: 0.16, inside: 0.1, round: 0.035, thick: 0.05 };
const TAIL_PARTS = { around: 14, over: 3 };
/**
 * A thin stick holds the bubble. It leans back, so it goes down behind the one who talks.
 * It is always too long, the ground hides the rest.
 */
const STICK = { long: 5, thick: 0.024, aside: 0.25, leans: 0.22, colour: 0xc49a62 };

interface Bubble {
  readonly view: Group;
  /** One step of the game: opens while he talks and closes when he is silent. */
  step(isTalking: boolean): void;
  draw(): void;
}

/** The sheet with the words is so large, its middle is the zero point. */
function buildShape(width: number, height: number): BufferGeometry {
  const { colour, round, thick, more } = PORCELAIN;
  const x = width / 2 + more - round;
  const y = height / 2 + more - round;
  const body = createPuff({
    corners: [
      [x, y],
      [-x, y],
      [-x, -y],
      [x, -y],
    ],
    round,
    edge: thick,
  });
  const top = TAIL.inside - height / 2;
  const tip = TAIL.round - height / 2 - BUBBLE.tail;
  const tail = createPuff({
    corners: [
      [TAIL.aside + TAIL.wide / 2, top],
      [TAIL.aside - TAIL.wide / 2, top],
      [0, tip],
    ],
    round: TAIL.round,
    edge: TAIL.thick,
    parts: TAIL_PARTS,
  });
  const stick = new CylinderGeometry(STICK.thick, STICK.thick, STICK.long, 6);
  return glue([
    layLetters(carve(body, colour, NO_WOOD), { width, height }),
    leaveEmpty(carve(tail, colour, NO_WOOD)),
    leaveEmpty(
      carve(stick, STICK.colour, SAWN)
        .translate(0, -STICK.long / 2, 0)
        .rotateX(STICK.leans)
        .translate(width * STICK.aside, 0, -STICK.thick),
    ),
  ]);
}

/** What somebody says. The tip of the bubble is at its zero point, right above his head. */
export function createBubble(lines: readonly string[]): Bubble {
  const { letter, line, edge, tail, opensInSteps } = BUBBLE;
  const width = Math.max(...lines.map(({ length }) => length)) * letter + edge;
  const height = lines.length * line + edge;
  const words = createLettered(
    { width, height },
    lines.map((text) => paint(text, 0.8 / lines.length)),
  );
  words.roughnessNode = float(PORCELAIN.rough);
  words.emissiveNode = letteredColour.mul(PORCELAIN.glow);
  const bubble = new Mesh(buildShape(width, height), clearUp(words));
  bubble.position.y = tail + height / 2;
  bubble.receiveShadow = true;
  const view = new Group().add(bubble);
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
