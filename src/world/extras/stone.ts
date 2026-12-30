import { Group, IcosahedronGeometry } from 'three/webgpu';
import { paint, show } from '../../shared/board.ts';
import { cutOut, layRod, roundOff } from '../../shared/cut.ts';
import { createLettered, layLetters, leaveEmpty } from '../../shared/letters.ts';
import type { Models } from '../../shared/model.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, glue, NO_WOOD, SAWN } from '../../shared/wood.ts';
import type { Extra } from './contract.ts';
import { STONE_ANSWER, STONE_TITLE } from './texts.ts';

const BOARD = 0.65;
/** One long sheet of paper on two posts: the question, some praise for it and the answer. */
const SHEET = { width: 2.8, height: 2.38 };
const MIDDLE = 1.57;
const PAPER = 0xfffaee;
const TITLES = [0.155, 0.11];
const GAP = 0.04;
const ANSWER = 0.046;
const POST = { aside: 1.05, high: 2.95, wide: [0.06, 0.05], colour: 0xe3b985 } as const;
const STONE = { x: -1.75, z: 0.5 };
/** A ball inside of the stone throws its shadow, that costs no draw call. */
const SHADOW = { size: 0.27, high: 0.12 };

const LINES = [
  ...STONE_TITLE.map((text, i) => paint(text, TITLES[i] ?? 0, i === 0)),
  paint('', GAP),
  ...STONE_ANSWER.map((text) => paint(text, ANSWER)),
];

/** A small stone and an answer that is much longer than the question. */
export function createStone({ stone: model }: Models): Extra {
  const sheet = cutOut(roundOff(SHEET.width, SHEET.height, 0.05), 0.04, PAPER);
  const posts = [-POST.aside, POST.aside].map((x) =>
    layRod([BOARD + x, -0.2, -0.06], [BOARD + x, POST.high, -0.06], POST.wide, POST.colour, SAWN),
  );
  const inside = carve(new IcosahedronGeometry(SHADOW.size), 0, NO_WOOD);
  const parts = [...posts, inside.translate(STONE.x, SHADOW.high, STONE.z)].map(leaveEmpty);
  const board = show(
    glue([layLetters(sheet, SHEET).translate(BOARD, MIDDLE, 0.02), ...parts]),
    clearUp(createLettered(SHEET, LINES)),
  );
  const stone = model.mesh('stone');
  stone.receiveShadow = true;
  stone.position.set(STONE.x, 0, STONE.z);
  return {
    view: new Group().add(board, stone),
    obstacles: [
      { ...STONE, radius: 0.3, top: 0.45, isFlat: true },
      ...[-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map((x) => ({ x: BOARD + x, z: 0, radius: 0.27 })),
    ],
  };
}
