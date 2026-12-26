import { type BufferGeometry, Group } from 'three/webgpu';
import { paint, show } from '../../shared/board.ts';
import { cutOut, layRod, roundOff } from '../../shared/cut.ts';
import { createLettered, LINE_HEIGHT, layLetters, leaveEmpty } from '../../shared/letters.ts';
import { type Models, withoutShadow } from '../../shared/model.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { glue, NO_WOOD, POLISHED, SAWN } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { NORTH, NORTH_PLATE } from './texts.ts';

const POST = { high: 2.5, wide: [0.105, 0.085], colour: 0x9a6a42 } as const;
/** An arrow to the right, its left end is broken off. */
const ARROW = [
  [-0.62, -0.245],
  [0.74, -0.245],
  [1.12, 0],
  [0.74, 0.245],
  [-0.62, 0.245],
  [-0.54, 0.08],
  [-0.6, -0.06],
] as const;
const THICK = 0.07;
/** So far in front of the post everything is nailed. */
const FRONT = 0.12;
/** How large the letters are. */
const LARGE = 0.36;
const SMALL = 0.195;
const LINES = [
  ...NORTH.flatMap((text) => [text, text]).map((text) => ({ text, letter: LARGE, isRed: true })),
  ...NORTH_PLATE.map((text) => ({ text, letter: SMALL, isRed: false })),
].map((line) => ({ ...line, row: line.letter * LINE_HEIGHT }));
/** All words share one picture, one line below the other, and every board shows one line of it. */
const PICTURE = { width: 1.42, height: LINES.reduce((sum, { row }) => sum + row, 0) };

/** Puts line number `i` of the picture on a board, its middle so far to the right. */
function write(board: BufferGeometry, i: number, right = 0): BufferGeometry {
  const above = LINES.slice(0, i).reduce((sum, { row }) => sum + row, 0);
  const middle = PICTURE.height / 2 - above - (LINES[i]?.row ?? 0) / 2;
  return layLetters(board.translate(-right, middle, 0), PICTURE).translate(right, -middle, 0);
}

const turnOver = (outline: typeof ARROW) => outline.map(([x, y]) => [-x, y] as const).reverse();

/** A signpost with two arrows in opposite directions. Both show north. */
export function createNorths({ norths }: Models): Extra {
  const words = createLettered(
    PICTURE,
    LINES.map(({ text, letter, isRed }) => paint(text, letter / PICTURE.height, isRed)),
  );
  const boards = [
    write(cutOut(ARROW, THICK, 0xf2cf98, SAWN), 0, 0.1)
      .rotateZ(0.045)
      .translate(0.04, 2.15, FRONT),
    write(cutOut(turnOver(ARROW), THICK, 0xe8bd84, SAWN), 1, -0.1)
      .rotateZ(-0.03)
      .translate(-0.04, 1.6, FRONT),
    write(cutOut(roundOff(1.08, 0.34, 0.05), 0.04, 0xfdf6e6, NO_WOOD), 2)
      .rotateZ(-0.025)
      .translate(0.02, 1.12, FRONT),
    leaveEmpty(layRod([0, -0.1, 0], [0, POST.high, 0], POST.wide, POST.colour, POLISHED, 12)),
  ];
  return {
    view: new Group().add(show(glue(boards), clearUp(words)), withoutShadow(norths)),
    obstacles: [{ x: 0, z: 0, radius: 0.2 }],
  };
}
