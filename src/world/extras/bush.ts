import { CylinderGeometry, Group, TorusGeometry } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import { paint, show } from '../../shared/board.ts';
import { cutOut, layRod } from '../../shared/cut.ts';
import { createLettered, layLetters, leaveEmpty } from '../../shared/letters.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, glue, NO_WOOD } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { createFoliage, createInside } from './foliage.ts';
import { BUSH } from './texts.ts';

const TAG = { x: 0.95, y: 0.64, z: 1.05, width: 1.9, height: 0.92, tilt: 0.1, lean: -0.08 };
const CARD = 0xfffaee;
/** Its left end is cut to a tip, there is the hole for the string. */
const TIP = 0.27;
const HOLE = { right: 0.2, radius: 0.052, ring: 0.02, brass: 0xc8902e, dark: 0x2b2119 };
const SIZES = [0.42, 0.21];
/** The string runs from the hole into the bush, seen from the middle of the tag. */
const STRING = {
  colour: 0xc8372a,
  thick: 0.018,
  way: [
    [-0.75, 0, 0.03],
    [-0.85, 0.09, 0.07],
    [-0.89, 0.23, 0.05],
    [-0.86, 0.38, 0],
    [-0.77, 0.51, -0.1],
    [-0.62, 0.6, -0.3],
  ],
} as const;

/** The price tag, with its hole in brass and its string. */
function buildTag() {
  const { width, height } = TAG;
  const [right, up] = [width / 2, height / 2];
  const outline = [
    [-right, 0],
    [TIP - right, -up],
    [right, -up],
    [right, up],
    [TIP - right, up],
  ] as const;
  const hole = [HOLE.right - right, 0] as const;
  const string = STRING.way
    .slice(1)
    .map((to, i) =>
      layRod(STRING.way[i] ?? to, to, [STRING.thick, STRING.thick], STRING.colour, NO_WOOD, 5),
    );
  // The words stand right of the hole.
  const card = cutOut(outline, 0.035, CARD).translate(-TIP / 2, 0, 0);
  const parts = [
    carve(new TorusGeometry(HOLE.radius, HOLE.ring, 5, 12), HOLE.brass, NO_WOOD).translate(
      ...hole,
      0.018,
    ),
    carve(new CylinderGeometry(HOLE.radius, HOLE.radius, 0.01, 10), HOLE.dark, NO_WOOD)
      .rotateX(Math.PI / 2)
      .translate(...hole, 0.018),
    ...string,
  ].map(leaveEmpty);
  return glue([layLetters(card, TAG).translate(TIP / 2, 0, 0), ...parts])
    .rotateX(TAG.lean)
    .rotateZ(TAG.tilt)
    .translate(TAG.x, TAG.y, TAG.z);
}

/** The same bush as before, but now it glitters and has a price tag. */
export function createBush(): Extra {
  const words = createLettered(
    TAG,
    BUSH.map((text, i) => paint(text, SIZES[i] ?? 0, i === 0)),
  );
  const solid = show(glue([buildTag(), ...createInside().map(leaveEmpty)]), clearUp(words));
  const foliage = createFoliage();
  let steps = 0;
  return {
    view: new Group().add(solid, foliage.view),
    obstacles: [
      { x: -0.75, z: 0, radius: 0.75 },
      { x: 0, z: 0, radius: 0.8 },
      { x: 0.7, z: 0, radius: 0.7 },
      { x: 0.2, z: TAG.z, radius: 0.25 },
      { x: 0.8, z: TAG.z, radius: 0.35 },
      { x: 1.5, z: TAG.z, radius: 0.35 },
    ],
    step() {
      steps++;
    },
    draw(share) {
      foliage.draw((steps + share) * STEP_SECONDS);
    },
  };
}
